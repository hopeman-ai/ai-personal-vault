# AI Personal Vault

AI-powered personal knowledge management app. Paste content from iPhone Notes, KakaoTalk, or any source — the app automatically structures, tags, summarizes, and stores it with semantic search.

## Architecture

```
┌─────────────────┐     ┌──────────────┐     ┌─────────────┐
│  Next.js 14     │────▶│  FastAPI      │────▶│ PostgreSQL  │
│  (Mobile PWA)   │     │  Backend     │     │ + pgvector  │
└─────────────────┘     └──────┬───────┘     └─────────────┘
                               │
                    ┌──────────┴──────────┐
                    │                     │
              ┌─────▼─────┐        ┌─────▼─────┐
              │ Claude API│        │ OpenAI    │
              │ Structure │        │ Embedding │
              └───────────┘        └───────────┘
```

## Quick Start

### 1. Database

```bash
docker compose up -d
```

This starts PostgreSQL with pgvector and runs the schema automatically.

### 2. Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Create .env from example
cp ../.env.example .env
# Edit .env with your API keys

uvicorn app.main:app --reload --port 8000
```

### 3. Frontend

```bash
cd frontend
npm install

# Create .env.local
cp .env.local.example .env.local

npm run dev
```

Open http://localhost:3000 on your phone or browser.

### 4. PWA Install

On iPhone Safari: Share → Add to Home Screen.
Replace `public/icons/icon-192.png` and `icon-512.png` with actual icons.

## Environment Variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string (asyncpg) |
| `ANTHROPIC_API_KEY` | Claude API key for content structuring |
| `OPENAI_API_KEY` | OpenAI API key for embeddings |
| `CLAUDE_MODEL` | Claude model to use (default: claude-sonnet-4-20250514) |
| `EMBEDDING_MODEL` | Embedding model (default: text-embedding-3-small) |
| `NEXT_PUBLIC_API_URL` | Backend URL for frontend |

## Features

- **Paste & Structure** — Paste any content, AI creates title, summary, tags, category
- **Smart Dashboard** — Filter by platform, category, source group; sort by importance
- **Semantic Search** — Natural language search using vector similarity (pgvector)
- **Dark Mode** — System-aware with manual toggle
- **PWA** — Install on iPhone home screen for app-like experience
- **Korean Support** — Full Korean content and UI support

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/items` | Create item (auto-structures with Claude) |
| `GET` | `/api/items` | List items with filters & pagination |
| `GET` | `/api/items/filters` | Get available filter values |
| `GET` | `/api/items/{id}` | Get single item |
| `DELETE` | `/api/items/{id}` | Delete item |
| `POST` | `/api/items/search` | Semantic vector search |
| `GET` | `/health` | Health check |

## Database Schema

See `schema.sql` for the full schema. Key table: `knowledge_items` with `vector(1536)` column for embeddings, GIN indexes for text search, and HNSW index for vector similarity.
