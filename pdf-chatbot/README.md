# DocBot — PDF-Powered Q&A Chatbot

A production-ready chatbot that reads your PDF files and answers visitor questions **only from their content**. Built with FastAPI, LangChain, FAISS, and a lightweight frontend widget.

## Architecture

```
User's Browser                    FastAPI Server (port 8000)
┌─────────────────┐              ┌──────────────────────────┐
│  widget.html     │  POST /chat  │  backend.py              │
│  (floating icon  │ ──────────►  │  ├─ LangChain RAG        │
│   + chat panel)  │ ◄──────────  │  ├─ FAISS vector store   │
│                  │  JSON answer │  ├─ OpenAI / HF Embeddings│
└─────────────────┘              │  └─ GPT-3.5 / Local LLM  │
                                  └──────────────────────────┘
                                           │
                                    ┌──────┴──────┐
                                    │   pdfs/      │
                                    │   *.pdf      │
                                    └─────────────┘
```

## Quick Start

### 1. Setup

```bash
cd pdf-chatbot
cp .env.example .env
# Edit .env — set your OpenAI key or leave USE_HUGGINGFACE=true for free
pip install -r requirements.txt
```

### 2. Add your PDFs

Place your PDF files in the `pdfs/` directory:

```bash
mkdir -p pdfs
cp /path/to/your/document.pdf pdfs/
```

### 3. Ingest the PDFs

```bash
python ingest.py
```

Or ingest a single file from anywhere:

```bash
python ingest.py /path/to/some-file.pdf
```

This creates a FAISS vector index in `faiss_index/`.

### 4. Start the backend

```bash
python backend.py
# Server starts at http://localhost:8000
```

### 5. Open the demo page

Open `index.html` in a browser, or serve it:

```bash
python3 -m http.server 3000
# Visit http://localhost:3000
```

Click the chat icon (bottom-right) and ask a question!

## Embedding on Your Website

Add these two tags to any HTML page:

```html
<!-- 1. The widget script -->
<script
  src="widget.js"
  data-api="http://your-server:8000"
  data-name="DocBot"
  data-icon="robo.png"
  data-color="#2563eb"
></script>
```

Or use JavaScript configuration:

```html
<script>
  window.PDFBotConfig = {
    apiUrl: 'http://localhost:8000',
    botName: 'My Bot',
    iconUrl: '/assets/robo.png',
    primaryColor: '#2563eb',
  };
</script>
<script src="widget.js"></script>
```

### Configuration Options

| data-* attribute | JS config key  | Default                 | Description                  |
|------------------|----------------|-------------------------|------------------------------|
| `data-api`       | `apiUrl`       | `http://localhost:8000` | Backend API URL              |
| `data-name`      | `botName`      | `DocBot`                | Bot name in header           |
| `data-icon`      | `iconUrl`      | `robo.png`              | Path to chat icon image      |
| `data-color`     | `primaryColor` | `#2563eb`               | Primary brand color          |

## API Endpoints

### POST /chat

```json
// Request
{ "message": "What is the return policy?" }

// Response
{
  "answer": "Our return policy allows returns within 30 days...",
  "source": "pdf"
}
```

### POST /upload-pdf

Upload a PDF file (multipart/form-data). Automatically re-ingests all PDFs.

```bash
curl -X POST http://localhost:8000/upload-pdf \
  -F "file=@document.pdf"
```

### GET /health

```json
{ "status": "ok", "docs_loaded": true }
```

## Configuration (.env)

| Variable         | Default                  | Description                           |
|------------------|--------------------------|---------------------------------------|
| `OPENAI_API_KEY` | —                        | Your OpenAI API key                   |
| `USE_HUGGINGFACE`| `true`                   | Use free HF embeddings (no API key)   |
| `LLM_BACKEND`    | `openai`                 | `openai` or `local` (Ollama)          |
| `OLLAMA_BASE_URL`| `http://localhost:11434` | Ollama server URL                     |
| `LOCAL_MODEL`    | `mistral:7b`             | Local model name                      |
| `PDF_DIR`        | `./pdfs`                 | PDF storage directory                 |
| `FAISS_INDEX_DIR`| `./faiss_index`          | Vector index directory                |
| `PORT`           | `8000`                   | Server port                           |
| `SUPPORT_EMAIL`  | `support@example.com`    | Shown in fallback message             |
| `SUPPORT_URL`    | `https://example.com`    | Support link in fallback              |

## How the RAG Pipeline Works

1. **Ingestion**: PDFs are loaded page-by-page, split into overlapping chunks (1000 chars, 200 overlap), and embedded into a FAISS vector index.
2. **Query**: When a user asks a question, it's embedded with the same model. FAISS finds the 4 most similar chunks.
3. **Generation**: The LLM receives a prompt with the retrieved chunks as context. It is instructed to **only answer from the context**. If the context is insufficient, it returns the fallback message.
4. **No hallucination**: The prompt strictly prohibits making up information not in the context.

## Free vs OpenAI

| Feature            | Free (USE_HUGGINGFACE=true) | OpenAI (USE_HUGGINGFACE=false) |
|--------------------|-----------------------------|--------------------------------|
| Embeddings         | all-MiniLM-L6-v2 (CPU)      | text-embedding-ada-002         |
| LLM                | GPT-3.5-turbo (requires key)| GPT-3.5-turbo (requires key)  |
| API Key Needed?    | No                          | Yes                           |
| Quality            | Good                        | Best                           |
| Speed              | Slower (CPU)                | Fast (API)                    |

## Docker Deployment

```bash
# Build
docker build -t pdf-chatbot .

# Run
docker run -d \
  --name pdf-chatbot \
  -p 8000:8000 \
  -v $(pwd)/pdfs:/app/pdfs \
  -v $(pwd)/faiss_index:/app/faiss_index \
  -v $(pwd)/.env:/app/.env \
  pdf-chatbot

# Ingest PDFs first
docker exec pdf-chatbot python ingest.py
```

## Project Structure

```
pdf-chatbot/
├── backend.py          # FastAPI server
├── ingest.py           # PDF ingestion script
├── widget.js           # Embeddable frontend widget
├── index.html          # Demo page
├── requirements.txt    # Python dependencies
├── Dockerfile          # Container build
├── .env.example        # Environment template
├── README.md           # This file
├── pdfs/               # Put your PDFs here
│   └── sample.pdf
├── faiss_index/        # Generated vector index
│   ├── index.faiss
│   └── index.pkl
└── robo.png            # Chat icon
```
