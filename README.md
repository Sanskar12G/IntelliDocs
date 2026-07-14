# 📄 IntelliDocs

Chat with your PDFs — upload a document, let it index in the background, then ask natural-language questions about it.

Two-part system: a **Next.js client** for uploading/chatting, and an **Express + BullMQ backend** that parses PDFs, generates embeddings, stores them in Qdrant, and answers questions via an LLM.

## ✨ Features

- Upload a PDF and chat with it in natural language
- Background processing via BullMQ + Valkey (upload returns instantly, indexing happens async)
- Chunking + embeddings stored in Qdrant for retrieval
- Markdown-rendered chat replies with code highlighting
- PDF preview alongside the chat
- Clerk authentication

## 🏗️ Architecture
 
```text
Upload PDF → Express API → BullMQ Job (Valkey) → Worker
                                                     │
                          Parse → Chunk → Embed (FastEmbed)
                                                     │
                                        Qdrant Vector Store
                                                     │
Question → Similarity Search → Retrieved Context → OpenRouter LLM → Answer
```

## 🧱 Tech Stack

**Client:** Next.js 16, React 19, TypeScript, Clerk, `react-markdown`, `lucide-react`
**Server:** Node/Express, BullMQ + Valkey, Qdrant, FastEmbed, LangChain, OpenRouter (via OpenAI SDK), Multer

## 🔍 How It Works

1. Client uploads a PDF → `POST /upload/pdf`
2. Server saves the file and queues a BullMQ job
3. Worker parses the PDF, chunks it, generates embeddings, stores them in Qdrant
4. User asks a question → server retrieves relevant chunks (scoped to that PDF) → sends context + query to the LLM
5. Answer is returned and rendered in the chat UI

BullMQ + Valkey keep heavy processing (parsing/chunking/embedding) off the request path, so uploads stay fast and multiple PDFs can be processed concurrently without blocking the server.

## ✅ Prerequisites

- Node.js 20+, `pnpm`
- Docker (for Qdrant + Valkey)
- An `OPENROUTER_API_KEY`

## 🚀 Getting Started

```bash
# 1. Install dependencies
cd client && pnpm install
cd ../server && pnpm install

# 2. Start local infra (Qdrant + Valkey)
docker compose up -d

# 3. Add server/.env
echo "OPENROUTER_API_KEY=your_key_here" > .env

# 4. Start backend + worker (separate terminals)
pnpm dev
pnpm dev:worker

# 5. Start client
cd ../client && pnpm dev
```

Open `http://localhost:3000` and upload a PDF to get started.

## 📡 API

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Health check |
| `POST` | `/upload/pdf` | Upload a PDF (field: `pdf`) |
| `GET` | `/chat?message=...` | Ask a question about the selected PDF |
| `DELETE` | `/pdf/:storedFilename` | Delete a PDF and its vectors |

## 🛠️ Notes

- Chunk size `500`, overlap `100` · Embedding model `BGESmallENV15` · Chat model `openai/gpt-oss-20b:free`
- Qdrant collection: `langchainjs-testing`
- Qdrant → `localhost:6333`, Valkey → `localhost:6379`
