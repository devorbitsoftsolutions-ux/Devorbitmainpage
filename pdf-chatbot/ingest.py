"""
ingest.py — PDF ingestion script.

Usage:
    python ingest.py                          # ingest all PDFs from PDF_DIR
    python ingest.py path/to/document.pdf     # ingest a single PDF

Creates a FAISS vector store at FAISS_INDEX_DIR.
"""

import os
import sys
import glob
import logging
from pathlib import Path

from dotenv import load_dotenv
from langchain_community.document_loaders import PyPDFLoader
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import FAISS
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_openai import OpenAIEmbeddings

load_dotenv()

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

PDF_DIR = os.getenv("PDF_DIR", "./pdfs")
FAISS_INDEX_DIR = os.getenv("FAISS_INDEX_DIR", "./faiss_index")
USE_HUGGINGFACE = os.getenv("USE_HUGGINGFACE", "true").lower() == "true"
CHUNK_SIZE = 1000
CHUNK_OVERLAP = 200


def get_embeddings():
    if USE_HUGGINGFACE:
        logger.info("Using HuggingFace embeddings (free)")
        return HuggingFaceEmbeddings(
            model_name="all-MiniLM-L6-v2",
            model_kwargs={"device": "cpu"},
        )
    else:
        logger.info("Using OpenAI embeddings")
        return OpenAIEmbeddings()


def load_pdfs(pdf_paths):
    docs = []
    for path in pdf_paths:
        logger.info(f"Loading: {path}")
        loader = PyPDFLoader(str(path))
        pages = loader.load()
        logger.info(f"  -> {len(pages)} pages loaded")
        docs.extend(pages)
    return docs


def split_documents(docs):
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=CHUNK_SIZE,
        chunk_overlap=CHUNK_OVERLAP,
        separators=["\n\n", "\n", ".", " ", ""],
    )
    chunks = splitter.split_documents(docs)
    logger.info(f"Split into {len(chunks)} chunks")
    return chunks


def build_vectorstore(chunks, embeddings):
    logger.info("Building FAISS index...")
    vectorstore = FAISS.from_documents(chunks, embeddings)
    os.makedirs(FAISS_INDEX_DIR, exist_ok=True)
    vectorstore.save_local(FAISS_INDEX_DIR)
    logger.info(f"FAISS index saved to {FAISS_INDEX_DIR}/")
    return vectorstore


def main():
    if len(sys.argv) > 1:
        pdf_paths = [sys.argv[1]]
    else:
        os.makedirs(PDF_DIR, exist_ok=True)
        pdf_paths = glob.glob(os.path.join(PDF_DIR, "*.pdf"))
        if not pdf_paths:
            logger.warning(f"No PDFs found in {PDF_DIR}/")
            logger.info("Place your PDF files in the 'pdfs' directory and run again.")
            logger.info("Or run: python ingest.py path/to/your-file.pdf")
            return

    logger.info(f"Found {len(pdf_paths)} PDF file(s)")
    docs = load_pdfs(pdf_paths)
    chunks = split_documents(docs)
    embeddings = get_embeddings()
    build_vectorstore(chunks, embeddings)
    logger.info("Ingestion complete!")


if __name__ == "__main__":
    main()
