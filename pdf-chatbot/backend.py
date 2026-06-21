"""
backend.py — Production-ready FastAPI server for PDF-powered chatbot.

Stateless design: the frontend sends chat history with each request,
so the backend can scale horizontally (no shared memory between users).

Endpoints:
  POST /chat          — Ask a question, get an answer from your PDFs
  POST /upload-pdf    — Upload a PDF (re-ingests in background)
  GET  /health        — Health check

Run:  uvicorn backend:app --host 0.0.0.0 --port 8000 --workers 4
"""

import os
import glob
import logging
import asyncio
import threading
import time
import urllib.request
import json
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from langchain_community.vectorstores import FAISS
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_openai import OpenAIEmbeddings, ChatOpenAI
from langchain.chains import RetrievalQA
from langchain.prompts import PromptTemplate
from langchain_community.llms import Ollama
from langchain_huggingface import HuggingFacePipeline
from langchain_google_genai import ChatGoogleGenerativeAI
from transformers import pipeline as hf_pipeline, AutoModelForSeq2SeqLM, AutoTokenizer
from langchain.schema import Document

load_dotenv()

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Config
# ---------------------------------------------------------------------------
PDF_DIR = os.getenv("PDF_DIR", "./pdfs")
FAISS_INDEX_DIR = os.getenv("FAISS_INDEX_DIR", "./faiss_index")
USE_HUGGINGFACE = os.getenv("USE_HUGGINGFACE", "true").lower() == "true"
LLM_BACKEND = os.getenv("LLM_BACKEND", "openai")
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
LOCAL_MODEL = os.getenv("LOCAL_MODEL", "mistral:7b")
SUPPORT_EMAIL = os.getenv("SUPPORT_EMAIL", "support@example.com")
SUPPORT_URL = os.getenv("SUPPORT_URL", "https://example.com/contact")
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "*")
RATE_LIMIT_PER_MINUTE = int(os.getenv("RATE_LIMIT_PER_MINUTE", "30"))

ADMIN_API_URL = os.getenv("ADMIN_API_URL", "http://localhost:3000")

def fetch_admin_config():
    """Fetch API key from the Express admin backend."""
    try:
        url = f"{ADMIN_API_URL}/api/settings/docbot-config"
        req = urllib.request.Request(url, method="GET")
        with urllib.request.urlopen(req, timeout=5) as resp:
            data = json.loads(resp.read().decode())
            logger.info(f"Admin config OK (key set={bool(data.get('docbotApiKey'))})")
            return data
    except Exception as e:
        logger.warning(f"Admin config fetch failed: {e}")
        return None

FALLBACK_MESSAGE = (
    "I couldn't find that information in our documents. "
    f"Please contact our support team at {SUPPORT_EMAIL} "
    f"or visit {SUPPORT_URL} for assistance."
)

# ---------------------------------------------------------------------------
# Globals
# ---------------------------------------------------------------------------
vectorstore = None
llm = None
embeddings = None
admin_config = None
_current_api_key = None  # tracks the active key so LLM is recreated on change
rate_limit_store = {}  # simple in-memory rate limiting


# ---------------------------------------------------------------------------
# Embeddings & LLM
# ---------------------------------------------------------------------------
def get_embeddings():
    if USE_HUGGINGFACE:
        logger.info("Using HuggingFace embeddings (free)")
        return HuggingFaceEmbeddings(
            model_name="all-MiniLM-L6-v2",
            model_kwargs={"device": "cpu"},
        )
    logger.info("Using OpenAI embeddings")
    return OpenAIEmbeddings()


def get_admin_api_key(fresh: bool = False) -> str | None:
    """Get the API key from admin config (set via admin panel), falling back to env vars."""
    global admin_config
    if fresh or admin_config is None:
        admin_config = fetch_admin_config()
    if admin_config and admin_config.get("docbotApiKey"):
        return admin_config["docbotApiKey"]
    return None


def get_llm():
    # Check admin-panel config first (allows runtime key changes)
    admin_key = get_admin_api_key()

    if LLM_BACKEND == "gemini":
        api_key = admin_key or os.environ.get("GEMINI_API_KEY")
        if not api_key:
            logger.error(
                "GEMINI_API_KEY not set. "
                "Get a free key at https://aistudio.google.com/app/apikey "
                "(no credit card required, 60 requests/min free)"
            )
            raise RuntimeError("GEMINI_API_KEY not configured")
        logger.info("Using Google Gemini 2.0 Flash (free tier)")
        return ChatGoogleGenerativeAI(
            model="gemini-2.0-flash",
            google_api_key=api_key,
            temperature=0.1,
            convert_system_message_to_human=True,
        )

    if LLM_BACKEND == "deepseek":
        api_key = admin_key or os.environ.get("DEEPSEEK_API_KEY")
        if not api_key:
            raise RuntimeError("DEEPSEEK_API_KEY is required for LLM_BACKEND=deepseek")
        logger.info("Using DeepSeek Chat API")
        return ChatOpenAI(
            model="deepseek-chat",
            api_key=api_key,
            base_url="https://api.deepseek.com/v1",
            temperature=0.1,
        )

    if LLM_BACKEND == "openrouter":
        api_key = admin_key or os.environ.get("OPENROUTER_API_KEY")
        if not api_key:
            raise RuntimeError("OPENROUTER_API_KEY is required for LLM_BACKEND=openrouter")
        logger.info("Using OpenRouter (deepseek-chat)")
        return ChatOpenAI(
            model="deepseek/deepseek-chat",
            openai_api_key=api_key,
            openai_api_base="https://openrouter.ai/api/v1",
            temperature=0.1,
        )

    if LLM_BACKEND == "openai":
        api_key = admin_key or os.environ.get("OPENAI_API_KEY")
        if not api_key:
            raise RuntimeError("OPENAI_API_KEY is required for LLM_BACKEND=openai")
        logger.info("Using OpenAI GPT-3.5-turbo")
        return ChatOpenAI(
            model="gpt-3.5-turbo",
            temperature=0.1,
        )

    if LLM_BACKEND == "local":
        logger.info(f"Using local LLM: {LOCAL_MODEL} via Ollama")
        return Ollama(
            base_url=OLLAMA_BASE_URL,
            model=LOCAL_MODEL,
            temperature=0.1,
        )

    logger.warning(f"Unknown LLM_BACKEND='{LLM_BACKEND}', defaulting to OpenAI")
    return ChatOpenAI(
        model="gpt-3.5-turbo",
        temperature=0.1,
    )


def build_qa_chain(vs, lm):
    retriever = vs.as_retriever(
        search_type="similarity",
        search_kwargs={"k": 4},
    )

    prompt_template = """You are a helpful assistant for a website. 
Answer the question based ONLY on the context provided below. 
If the context does not contain enough information to answer the question, 
say EXACTLY: "I couldn't find that information in our documents. Please contact our support team for assistance."

Do NOT make up or infer information that is not in the context.

Context:
{context}

Question: {question}
Helpful answer:"""

    PROMPT = PromptTemplate(
        template=prompt_template,
        input_variables=["context", "question"],
    )

    chain = RetrievalQA.from_chain_type(
        llm=lm,
        retriever=retriever,
        chain_type="stuff",
        chain_type_kwargs={"prompt": PROMPT},
    )
    return chain


def load_or_build_index():
    global vectorstore, llm, embeddings, admin_config, _current_api_key
    embeddings = get_embeddings()

    if os.path.exists(os.path.join(FAISS_INDEX_DIR, "index.faiss")):
        logger.info("Loading existing FAISS index...")
        vectorstore = FAISS.load_local(
            FAISS_INDEX_DIR,
            embeddings,
            allow_dangerous_deserialization=True,
        )
    else:
        logger.warning("No FAISS index found. Run ingest.py first.")
        vectorstore = FAISS.from_documents(
            [Document(page_content="No documents loaded yet.", metadata={})],
            embeddings,
        )

    # Fetch admin config on startup so _current_api_key is tracked from the beginning
    admin_config = fetch_admin_config()
    _current_api_key = (admin_config or {}).get("docbotApiKey") or None
    llm = get_llm()


def reingest_all_pdfs():
    """Rebuild FAISS index from all PDFs in PDF_DIR."""
    global vectorstore
    pdf_paths = glob.glob(os.path.join(PDF_DIR, "*.pdf"))
    if not pdf_paths:
        logger.warning("No PDFs to re-ingest.")
        return

    from langchain_community.document_loaders import PyPDFLoader
    from langchain.text_splitter import RecursiveCharacterTextSplitter

    docs = []
    for path in pdf_paths:
        logger.info(f"Re-ingesting: {path}")
        loader = PyPDFLoader(str(path))
        docs.extend(loader.load())

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200,
    )
    chunks = splitter.split_documents(docs)
    logger.info(f"Rebuilding FAISS with {len(chunks)} chunks...")

    emb = get_embeddings()
    vs = FAISS.from_documents(chunks, emb)
    os.makedirs(FAISS_INDEX_DIR, exist_ok=True)
    vs.save_local(FAISS_INDEX_DIR)
    vectorstore = vs
    logger.info("Re-ingestion complete.")


# ---------------------------------------------------------------------------
# Rate limiter
# ---------------------------------------------------------------------------
def check_rate_limit(client_ip: str) -> bool:
    now = time.time()
    window = 60  # 1 minute
    if client_ip not in rate_limit_store:
        rate_limit_store[client_ip] = []
    rate_limit_store[client_ip] = [
        t for t in rate_limit_store[client_ip] if now - t < window
    ]
    if len(rate_limit_store[client_ip]) >= RATE_LIMIT_PER_MINUTE:
        return False
    rate_limit_store[client_ip].append(now)
    return True


# ---------------------------------------------------------------------------
# FastAPI app
# ---------------------------------------------------------------------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    load_or_build_index()
    yield


app = FastAPI(title="PDF Chatbot API", version="2.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS.split(",") if CORS_ORIGINS != "*" else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Request / Response models
# ---------------------------------------------------------------------------
class ChatRequest(BaseModel):
    message: str
    history: list = []  # [{"role": "user", "content": "..."}, {"role": "assistant", "content": "..."}]


class ChatResponse(BaseModel):
    answer: str


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------
@app.get("/health")
def health():
    return {
        "status": "ok",
        "docs_loaded": vectorstore is not None and len(vectorstore.index_to_docstore_id) > 0,
        "llm_backend": LLM_BACKEND,
        "embeddings": "huggingface" if USE_HUGGINGFACE else "openai",
    }


@app.post("/chat", response_model=ChatResponse)
def chat(req: ChatRequest, request: Request):
    if not req.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty.")

    # Rate limiting
    client_ip = request.client.host if request.client else "unknown"
    if not check_rate_limit(client_ip):
        raise HTTPException(status_code=429, detail="Too many requests. Please slow down.")

    if vectorstore is None:
        return ChatResponse(answer=FALLBACK_MESSAGE)

    # Refresh admin config on each request so API key changes take effect immediately
    global admin_config, llm, _current_api_key
    fetched = fetch_admin_config()
    if fetched:
        admin_config = fetched
        new_key = fetched.get("docbotApiKey") or ""
        if new_key != (_current_api_key or ""):
            logger.info("API key changed via admin panel, recreating LLM")
            _current_api_key = new_key or None
            llm = get_llm()

        # If admin config is available but key is empty, block chat (no env var fallback)
        if not fetched.get("docbotApiKey"):
            return ChatResponse(
                answer="I'm not configured yet. Please ask the site admin to set the API key in the admin panel (Settings → AI Chatbot Configuration)."
            )

    try:
        chain = build_qa_chain(vectorstore, llm)

        # Build chat history context from the history array
        history_lines = []
        for msg in req.history[-6:]:  # last 6 messages
            role = msg.get("role", "user")
            content = msg.get("content", "")
            history_lines.append(f"{role.capitalize()}: {content}")

        # Prepend history to the question so the LLM has conversational context
        question = req.message.strip()
        if history_lines:
            history_str = "\n".join(history_lines)
            question = f"Previous conversation:\n{history_str}\n\nCurrent question: {question}"

        result = chain.invoke({
            "query": question,
        })
        answer = result.get("result", "")

        if not answer or "couldn't find that information" in answer.lower():
            return ChatResponse(answer=FALLBACK_MESSAGE)

        return ChatResponse(answer=answer)

    except Exception as e:
        logger.error(f"Chat error: {e}")
        return ChatResponse(answer=FALLBACK_MESSAGE)


@app.post("/upload-pdf")
async def upload_pdf(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted.")

    os.makedirs(PDF_DIR, exist_ok=True)
    filepath = os.path.join(PDF_DIR, file.filename)

    contents = await file.read()
    with open(filepath, "wb") as f:
        f.write(contents)

    logger.info(f"Uploaded: {file.filename} ({len(contents)} bytes)")

    # Re-ingest in background so the upload returns immediately
    thread = threading.Thread(target=reingest_all_pdfs, daemon=True)
    thread.start()

    return {
        "message": f"PDF '{file.filename}' uploaded. Re-ingestion started in background.",
        "filename": file.filename,
    }


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    import uvicorn
    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "8000"))
    uvicorn.run("backend:app", host=host, port=port, reload=False, workers=4)
