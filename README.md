# Verity — Support that actually knows.

## Overview
Verity is a production-grade AI customer support platform designed to autonomously resolve frequent IT and billing queries by using an advanced Retrieval-Augmented Generation (RAG) system. It directly taps into a custom knowledge base allowing customers to receive factual, instant assistance continuously.

When issues are unresolvable or require human escalation, the platform intelligently converts the dialogue into a streamlined support ticket populated with full contextual details.

## Tech Stack
| Layer | Technology | Purpose |
| --- | --- | --- |
| **Frontend** | React, TypeScript, Tailwind | Modern, cinematic user interface |
| **Backend** | FastAPI, Python | High-performance API orchestration |
| **Database** | Supabase, PostgreSQL | Persistent data plane (tickets, logs) |
| **Vector Engine** | Chroma DB, LangChain | Local, persisted hybrid semantic and lexical retrieval |
| **LLM Provider**| Mistral AI | Intelligent contextual responses |

## Architecture
Verity embraces a 3-tier structure enhanced by a unified AI intelligence plane:
1. The **React SPA** dictates the visual flow of the chat application and analytical dashboard.
2. The **FastAPI Backend** brokers connections between our structured data (`tickets`, `knowledge_articles`) via **Supabase**.
3. **LangChain** indexes structure-aware chunks into the V2 Chroma collection. Chat retrieval combines Mistral semantic search with an in-memory BM25 index using rank-only reciprocal rank fusion, then re-ranks candidates with a reused CrossEncoder.

## Getting Started

### Prerequisites
- Node.js 20+
- Python 3.11+
- Supabase account
- Mistral AI API key

### Local Development

1. **Start the backend:**
   ```bash
   cd backend
   python -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   uvicorn main:app --reload --port 8000
   ```

2. **Start the frontend:**
   ```bash
   cd ..
   npm install
   npm run dev
   ```

### Docker Deployment
1. Ensure Docker and Docker Compose are installed.
2. Create and populate `.env.docker` if necessary with real keys.
3. Bring everything up seamlessly:
   ```bash
   docker-compose up --build -d
   ```
4. Access the web interface at `http://localhost:80`.

## Environment Variables
| Key | Context | Description |
| --- | --- | --- |
| `SUPABASE_URL` | Backend | Project URL for DB persistence |
| `SUPABASE_SERVICE_ROLE_KEY` | Backend | Service key for total DB access |
| `VITE_SUPABASE_URL` | Frontend | Public Supabase endpoint |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Frontend | Public anonymous Supabase key |
| `MISTRAL_API_KEY` | Backend | Mistral API platform key |
| `FRONTEND_URL` | Config | Target for CORS allow-listing |
| `CHROMA_PERSIST_DIR` | Config | Target store directory (`./chroma_store`) |
| `CHROMA_COLLECTION` | Config | Active collection (`verity_knowledge_v2`); the legacy `verity_knowledge` collection remains available for rollback |
| `RERANKER_MODEL` | Config | Sentence-Transformers CrossEncoder model used after RRF |
| `RAG_CHUNK_SIZE` / `RAG_CHUNK_OVERLAP` | Config | Structure-aware chunk sizing (700 / 100 characters by default) |

## API Reference
- `POST /api/chat`: Returns streamed AI conversational feedback.
- `GET /api/tickets`: Returns array of unresponded technical inquiries.
- `GET /api/tickets/{ticket_id}`: Look up granular ticket histories.
- `POST /api/tickets`: Manual submission endpoint for ticket objects.
- `GET /api/knowledge`: Exposes array of platform SOP articles.
- `POST /api/knowledge`: Ingests JSON/Text into vector store.
- `DELETE /api/knowledge/{article_id}`: Drops vectors securely.
- `PUT /api/knowledge/{article_id}`: Updates an article and replaces its indexed chunks.
- `GET /api/analytics`: Accumulates and normalizes ticket volume statistics.

## Project Structure
```tree
/
├── backend/
│   ├── api/          # Route handlers mapping requests to Service Layer
│   ├── services/     # RAG, LLM generation, Ticket instantiation Logic
│   ├── config.py     # Central Pydantic Config Management
│   ├── database.py   # Connection Pooling mechanisms
│   ├── models.py     # Validation Pydantic Models for Schema
│   └── main.py       # FastAPI Bootstrapper
├── src/
│   ├── components/   # Pure Tailwind layout items
│   ├── lib/          # API Hooks & Utility scripts
│   ├── routes/       # Auth-guarded component pages
│   └── index.css     # CSS Styling Config
├── docker-compose.yml
└── Dockerfile
```

## Screenshots
Screenshots coming soon!
