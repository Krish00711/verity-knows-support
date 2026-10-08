<div align="center">

# VERITY

### **Support that actually knows.**

AI-powered customer support grounded in your company's own knowledge.

<br/>

[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Docker](https://img.shields.io/badge/Docker-Containerized-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)
[![Mistral AI](https://img.shields.io/badge/Mistral%20AI-RAG%20%2B%20LLM-000000?style=for-the-badge)](https://mistral.ai/)

<br/>

**AI Customer Support · RAG · Human Escalation · Multi-Tenant Knowledge · Agent Workspace**

</div>

---

# ✦ What is Verity?

**Verity** is an AI-powered customer support and ticketing platform built around a simple principle:

> **AI should answer from what your company actually knows — and know when it doesn't know.**

Traditional AI support systems often rely primarily on the language model's internal knowledge.

Verity takes a different approach.

Customer questions are connected to a company's internal knowledge base through a **Retrieval-Augmented Generation (RAG)** pipeline. Relevant company documentation is retrieved, ranked, and provided to the language model as grounding context before an answer is generated.

If the available knowledge is insufficient, Verity can escalate the conversation into a human support ticket instead of fabricating an answer.

The result is a hybrid support architecture combining:

**AI automation + company knowledge + retrieval + human escalation.**

---

# 🚀 Why Verity?

```text
Traditional AI Support

Customer
   │
   ▼
  LLM
   │
   ▼
Generated Answer
```

The problem:

An LLM may know a lot about the world, but it does not automatically know the latest policies, pricing, SOPs, workflows, or internal documentation of a particular company.

Verity changes the architecture:

```text
                         ┌─────────────────────┐
                         │     Company KB      │
                         │  SOPs / Documents   │
                         │  FAQs / Policies    │
                         └──────────┬──────────┘
                                    │
                                    ▼
Customer ──► Company Context ──► Retrieval
                                    │
                                    ▼
                              Relevant Evidence
                                    │
                                    ▼
                               Mistral LLM
                                    │
                         ┌──────────┴──────────┐
                         ▼                     ▼
                  Grounded Answer        Escalation
                         │                     │
                         ▼                     ▼
                    Customer             Human Agent
```

---

# ✨ Core Features

## 🤖 AI Customer Support

Customers can interact with Verity without creating an account.

The system:

- understands the customer's question
- identifies the selected company
- retrieves relevant company knowledge
- generates a grounded response
- evaluates retrieval confidence
- determines whether human escalation is required

---

## 🧠 Retrieval-Augmented Generation

Verity does not rely only on model memory.

The retrieval system combines multiple signals:

- Semantic retrieval
- BM25 lexical retrieval
- Reciprocal Rank Fusion
- CrossEncoder reranking
- Company-scoped filtering
- Structure-aware document chunking
- Deterministic chunk identifiers
- Metadata-aware retrieval

This allows both semantic similarity and exact terminology to influence retrieval.

---

## 🏢 Multi-Tenant Company Architecture

Verity is designed to support multiple companies from the same platform.

Current tenants include:

### Viscova

AI-native application security infrastructure for building, securing, deploying, and continuously monitoring software.

### DomeLink

A home-design platform connecting families with verified architects and transparent architecture packages.

Each company has isolated:

- Knowledge
- Tickets
- Support context
- Agent membership
- Analytics
- Retrieval scope

A customer's question for one company should never retrieve another company's private knowledge.

---

# 🎫 Intelligent Human Escalation

Verity is intentionally designed **not to answer everything**.

When the system cannot confidently ground an answer in the company's knowledge, the conversation can be escalated to a human agent.

```mermaid
flowchart TD

    A[Customer Question] --> B[Identify Company]
    B --> C[Retrieve Company Knowledge]
    C --> D{Sufficient Evidence?}

    D -->|Yes| E[Generate Grounded Answer]
    E --> F[Customer]

    D -->|No| G[Escalation Required]
    G --> H[Create Support Ticket]
    H --> I[Agent Dashboard]
    I --> J[Human Response]
    J --> F
```

This creates a controlled boundary between:

**what AI knows** and **what requires human support.**

---

# 🧠 System Architecture

```mermaid
flowchart TB

    CUSTOMER["👤 Customer"]

    FRONTEND["🌐 Verity Frontend<br/>React + TanStack Start + Tailwind"]

    SELECT["🏢 Company Selection"]

    API["⚡ FastAPI Backend"]

    CHAT["💬 Chat Service"]

    RAG["🧠 RAG Engine"]

    RETRIEVAL["🔎 Hybrid Retrieval<br/>Semantic + BM25"]

    RRF["📊 Reciprocal Rank Fusion"]

    RERANK["🎯 CrossEncoder Reranking"]

    CHROMA["🔮 ChromaDB<br/>Vector Store"]

    LLM["🤖 Mistral LLM"]

    DB["🗄️ Supabase PostgreSQL"]

    TICKETS["🎫 Ticket System"]

    AGENT["👨‍💻 Agent Dashboard"]

    KB["📚 Knowledge Base"]

    AUTH["🔐 Supabase Auth"]

    CUSTOMER --> FRONTEND
    FRONTEND --> SELECT
    SELECT --> API

    API --> CHAT
    CHAT --> RAG

    RAG --> RETRIEVAL
    RETRIEVAL --> CHROMA
    RETRIEVAL --> RRF
    RRF --> RERANK
    RERANK --> LLM

    API --> DB
    API --> TICKETS

    TICKETS --> AGENT
    AGENT --> KB
    AGENT --> AUTH

    KB --> DB
    KB --> CHROMA
```

---

# 🔥 RAG Pipeline

The RAG pipeline is the core intelligence layer of Verity.

## Retrieval Flow

```mermaid
flowchart LR

    Q["Customer Query"]

    E["Query Embedding"]

    S["Semantic Search"]

    B["BM25 Search"]

    R["Reciprocal Rank Fusion"]

    C["CrossEncoder Reranking"]

    K["Top Relevant Knowledge"]

    P["Grounding Context"]

    L["Mistral LLM"]

    A["Final Answer"]

    Q --> E
    E --> S
    Q --> B

    S --> R
    B --> R

    R --> C
    C --> K
    K --> P
    P --> L
    L --> A
```

---

# 📚 Knowledge Ingestion Pipeline

Agents can upload:

- PDF
- TXT
- Markdown

The system transforms the document into searchable knowledge.

```mermaid
flowchart TD

    A["📄 Upload Document"]

    B["Text Extraction"]

    C["Structure-Aware Chunking"]

    D["Metadata Generation"]

    E["Embedding Generation"]

    F["🔮 ChromaDB"]

    G["🗄️ Supabase Knowledge Article"]

    A --> B
    B --> C
    C --> D

    D --> E
    E --> F

    D --> G

    F --> H["Hybrid Retrieval"]
    G --> H
```

Each chunk can contain metadata such as:

```text
article_id
title
source_type
section_headers
created_at
updated_at
chunk_id
content_hash
company_id
```

Deterministic chunk identifiers and content hashes help the system identify stale or changed knowledge during updates and reindexing.

---

# 🏢 Company Isolation

Multi-tenancy is not treated as a UI feature.

Company context flows through the backend architecture.

```text
Customer
   │
   ▼
Selected Company
   │
   ▼
Chat Request
   │
   ▼
FastAPI
   │
   ├──────────────► Ticket Scope
   │
   ├──────────────► Knowledge Scope
   │
   ├──────────────► RAG Scope
   │
   └──────────────► Analytics Scope
```

Conceptually:

```text
                    ┌──────────────────────┐
                    │      Verity          │
                    └──────────┬───────────┘
                               │
                 ┌─────────────┴─────────────┐
                 │                           │
                 ▼                           ▼
          ┌─────────────┐             ┌─────────────┐
          │   Viscova   │             │  DomeLink   │
          └──────┬──────┘             └──────┬──────┘
                 │                           │
        ┌────────┼────────┐          ┌───────┼────────┐
        ▼        ▼        ▼          ▼       ▼        ▼
      KB      Tickets  Analytics    KB    Tickets  Analytics
```

The backend is responsible for enforcing the effective company scope rather than relying solely on frontend state.

---

# 👤 Customer Experience

```mermaid
flowchart TD

    A["Landing Page"]

    B["Select Company"]

    C["Customer Support Chat"]

    D["Ask Question"]

    E["RAG Retrieval"]

    F{"Can AI Answer?"}

    G["Grounded AI Response"]

    H["Create Ticket"]

    I["Ticket Tracking"]

    A --> B
    B --> C
    C --> D
    D --> E
    E --> F

    F -->|Yes| G
    G --> C

    F -->|No| H
    H --> I
```

### Customer experience goals

- No unnecessary registration
- Company selection before support
- Natural language support
- Knowledge-grounded responses
- Clear escalation path
- Ticket tracking through customer email

---

# 👨‍💻 Agent Experience

```mermaid
flowchart TD

    A["Agent Portal"]

    B["Supabase Authentication"]

    C["Company Membership"]

    D["Agent Dashboard"]

    E["Tickets"]

    F["Knowledge Base"]

    G["Analytics"]

    H["Ticket Intelligence / Copilot"]

    A --> B
    B --> C
    C --> D

    D --> E
    D --> F
    D --> G
    D --> H
```

Agents can work with their company's support environment from a single dashboard.

---

# 🎟️ Ticket Lifecycle

```mermaid
stateDiagram-v2

    [*] --> Open

    Open --> InProgress
    InProgress --> Waiting
    Waiting --> InProgress

    InProgress --> Resolved
    Resolved --> Closed

    Open --> Closed
```

A ticket contains the customer conversation and support messages required for an agent to understand and resolve the issue.

---

# 🤖 Agent Copilot

Verity also includes AI-assisted support workflows for agents.

The goal is not to replace the human agent.

Instead:

```text
Ticket
  │
  ▼
Conversation Context
  │
  ▼
Relevant Knowledge
  │
  ▼
AI Draft
  │
  ▼
Human Review
  │
  ▼
Customer
```

The human agent remains responsible for the final response.

The Copilot layer is designed to avoid unsafe claims such as:

- claiming a refund was processed when it wasn't
- inventing ticket information
- promising unsupported actions
- presenting uncertain information as confirmed fact

---

# 📊 Analytics

Verity includes an analytics dashboard backed by application data.

The system is designed around actual support activity rather than fabricated dashboard metrics.

Potential operational views include:

- ticket volume
- ticket status
- priority distribution
- support activity
- category distribution
- resolution trends

---

# 🛡️ Security Design

Security is a core architectural concern because Verity handles company-specific support knowledge.

## Principles

### 1. Server-side company scope

Authenticated agents should have their company determined from their membership rather than trusting arbitrary client-provided company identifiers.

### 2. Company-scoped retrieval

RAG retrieval is filtered using company context.

### 3. Company-scoped tickets

Agents should only access tickets belonging to their company.

### 4. Environment secrets

Sensitive credentials are provided through environment variables.

Secrets are not committed to Git.

### 5. Database-backed authentication

Agent authentication uses Supabase Auth.

### 6. Human review

AI-generated support drafts are treated as assistance rather than unquestioned actions.

---

# 🧱 Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React + TypeScript |
| Framework | TanStack Start |
| Styling | Tailwind CSS |
| Backend | Python + FastAPI |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| Vector Store | ChromaDB |
| Retrieval | Semantic Search + BM25 + RRF |
| Reranking | CrossEncoder |
| LLM | Mistral AI |
| Embeddings | Mistral Embeddings |
| Containerization | Docker + Docker Compose |
| Testing | Pytest + application tests |
| Deployment Runtime | Node/Nitro + FastAPI |

---

# 🗂️ Project Structure

```text
verity-knows-support/
│
├── backend/
│   ├── agents/
│   │   ├── support_agent.py
│   │   └── tool_registry.py
│   │
│   ├── api/
│   │   ├── analytics.py
│   │   ├── chat.py
│   │   ├── companies.py
│   │   ├── knowledge.py
│   │   └── tickets.py
│   │
│   ├── models/
│   │   ├── chat.py
│   │   └── ticket.py
│   │
│   ├── services/
│   │   ├── company_service.py
│   │   ├── event_service.py
│   │   ├── llm_service.py
│   │   ├── rag_service.py
│   │   ├── ticket_intelligence.py
│   │   └── ticket_service.py
│   │
│   ├── tests/
│   │   ├── conftest.py
│   │   ├── test_llm_service.py
│   │   └── test_rag_service.py
│   │
│   ├── config.py
│   ├── main.py
│   ├── requirements.txt
│   └── Dockerfile
│
├── src/
│   ├── integrations/
│   │   └── supabase/
│   │
│   ├── lib/
│   │   ├── api.ts
│   │   └── support.functions.ts
│   │
│   └── routes/
│       ├── _authenticated/
│       ├── chat.tsx
│       ├── index.tsx
│       └── select-company.tsx
│
├── supabase/
│   └── migrations/
│
├── Dockerfile
├── docker-compose.yml
├── package.json
├── vite.config.ts
└── README.md
```

---

# 🔄 End-to-End Request Flow

The complete customer-to-resolution flow looks like this:

```mermaid
sequenceDiagram

    participant C as Customer
    participant F as Frontend
    participant API as FastAPI
    participant RAG as RAG Engine
    participant V as ChromaDB
    participant L as Mistral
    participant DB as Supabase
    participant A as Agent

    C->>F: Select company
    C->>F: Ask support question

    F->>API: Chat request + company context

    API->>RAG: Retrieve relevant knowledge
    RAG->>V: Search company knowledge
    V-->>RAG: Relevant chunks

    RAG->>L: Grounded context + question
    L-->>RAG: Answer

    RAG-->>API: Answer + confidence
    API-->>F: Support response
    F-->>C: Display answer

    alt Insufficient knowledge
        API-->>F: Escalation required
        F-->>C: Create ticket
        C->>API: Ticket details
        API->>DB: Store ticket
        API-->>A: Ticket available
        A->>DB: Agent response
        DB-->>C: Updated ticket conversation
    end
```

---

# 🧪 Testing Philosophy

Verity includes automated tests around important intelligence components.

Current test coverage includes areas such as:

- RAG behavior
- LLM service behavior
- retrieval logic
- classification safeguards
- support workflows

The project also uses production-style build validation.

```bash
npm run build
```

Backend testing:

```bash
pytest
```

---

# 🐳 Running with Docker

Verity is containerized using Docker Compose.

## 1. Clone

```bash
git clone https://github.com/Krish00711/verity-knows-support.git
cd verity-knows-support
```

## 2. Configure environment

Create the required environment configuration locally.

### Frontend variables

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
VITE_BACKEND_URL=http://localhost:8000
```

### Backend variables

```env
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
MISTRAL_API_KEY=your_mistral_api_key

FRONTEND_URL=http://localhost
```

Additional configuration can include:

```env
CHROMA_PERSIST_DIR=./chroma_store
EMBEDDING_MODEL=mistral-embed
LLM_MODEL=open-mistral-nemo
MAX_RETRIEVAL_DOCS=5
CONFIDENCE_THRESHOLD=0.75
```

> Never commit real credentials to Git.

---

## 3. Start the application

```bash
docker compose --env-file .env.docker up -d --build
```

The application will run as a containerized frontend and backend.

---

# 🔌 API Overview

The backend exposes API endpoints for the major support workflows.

### Companies

```text
GET /api/companies
```

Returns available companies for customer support selection.

### Chat

```text
POST /api/chat
```

Processes a customer support request through the RAG pipeline.

### Knowledge

```text
GET  /api/knowledge
POST /api/knowledge/upload-file
PUT  /api/knowledge/{article_id}
DELETE /api/knowledge/{article_id}
POST /api/knowledge/reindex
```

### Tickets

```text
GET  /api/tickets
POST /api/tickets
GET  /api/tickets/{ticket_id}
POST /api/tickets/{ticket_id}/messages
```

### Health

```text
GET /api/health
```

---

# 🧬 Database Model

At a high level:

```mermaid
erDiagram

    COMPANIES ||--o{ COMPANY_MEMBERS : has
    COMPANIES ||--o{ KNOWLEDGE_ARTICLES : owns
    COMPANIES ||--o{ TICKETS : owns

    TICKETS ||--o{ MESSAGES : contains

    COMPANIES {
        uuid id
        string name
        string slug
        string description
    }

    COMPANY_MEMBERS {
        uuid id
        uuid company_id
        uuid user_id
        string role
    }

    KNOWLEDGE_ARTICLES {
        uuid id
        uuid company_id
        string title
        string source_type
        text content
        string status
    }

    TICKETS {
        uuid id
        uuid company_id
        string customer_name
        string customer_email
        string subject
        string category
        string priority
        string status
    }

    MESSAGES {
        uuid id
        uuid ticket_id
        string sender_type
        string sender_name
        text content
    }
```

---

# 🔐 Environment & Secret Management

The repository intentionally excludes:

```text
.env
.env.docker
backend/.env
node_modules/
.output/
backend/chroma_store/
```

API keys and service credentials must be supplied through environment variables.

Never expose:

```text
MISTRAL_API_KEY
SUPABASE_SERVICE_ROLE_KEY
```

in frontend code or public repositories.

---

# 📈 Design Principles

Verity is built around several engineering principles.

### Ground before generation

Retrieve relevant company knowledge before asking the model to answer.

### Scope every tenant

Company context should follow the request through the backend.

### Escalate instead of hallucinate

If the system lacks sufficient evidence, involve a human.

### Human-in-the-loop

AI assists support agents rather than silently replacing them.

### Real data over fake dashboards

Analytics should represent actual application activity.

### Deterministic infrastructure

Document identifiers, chunk hashes, and indexing behavior should be reproducible.

### Production-minded architecture

Frontend, backend, database, retrieval, authentication, and deployment are treated as separate system components.

---

# 🛠️ Engineering Highlights

Some of the more interesting engineering problems solved in Verity include:

### Hybrid retrieval

Combining semantic similarity with lexical BM25 retrieval improves the ability to handle both conceptual questions and exact terminology.

### Reciprocal Rank Fusion

Multiple retrieval rankings are combined rather than relying on one retrieval strategy.

### Structure-aware chunking

Documents are chunked with awareness of headings and structure instead of blindly splitting text.

### Deterministic indexing

Chunk IDs and content hashes make indexing more predictable and allow stale content to be identified.

### Company-scoped RAG

The vector retrieval layer carries company context so that one tenant's knowledge does not become available to another tenant.

### RAG-first answering

The support agent retrieves knowledge before generating the response rather than relying on unrestricted tool-calling behavior.

### Human escalation

The system distinguishes between questions that can be answered from available knowledge and those requiring human support.

---

# 🖥️ Product Screens

> Add screenshots here as the project UI evolves.

### Landing Page

```text
[ Add screenshot ]
```

### Customer Support

```text
[ Add screenshot ]
```

### Company Selection

```text
[ Add screenshot ]
```

### Agent Dashboard

```text
[ Add screenshot ]
```

### Knowledge Base

```text
[ Add screenshot ]
```

### Ticket Workspace

```text
[ Add screenshot ]
```

### Analytics

```text
[ Add screenshot ]
```

---

# 🗺️ Roadmap

The platform can continue evolving toward:

```text
                         VERITY
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
        ▼                  ▼                  ▼
   Intelligence       Operations         Enterprise
        │                  │                  │
        ▼                  ▼                  ▼
 Better RAG          Advanced Analytics   SSO / RBAC
        │                  │                  │
        ▼                  ▼                  ▼
 Evaluation         SLA Management        Audit Logs
        │                  │                  │
        ▼                  ▼                  ▼
 Feedback Loops      Workflow Automation   Enterprise Controls
```

Potential future improvements include:

- richer RAG evaluation
- automated retrieval evaluation datasets
- advanced agent analytics
- SLA and priority workflows
- richer role-based access control
- audit logging
- customer identity integration
- support workflow automation
- knowledge freshness monitoring
- multilingual support
- advanced observability

---

# 🏆 What Makes Verity Different?

Verity is not simply:

> "A chatbot connected to an LLM."

It is a complete support workflow.

```text
                  ┌──────────────────────┐
                  │       CUSTOMER       │
                  └──────────┬───────────┘
                             │
                             ▼
                    ┌────────────────┐
                    │    COMPANY     │
                    │    CONTEXT     │
                    └───────┬────────┘
                            │
                            ▼
                    ┌────────────────┐
                    │   KNOWLEDGE    │
                    │   RETRIEVAL    │
                    └───────┬────────┘
                            │
                            ▼
                    ┌────────────────┐
                    │      RAG       │
                    │ Semantic + BM25│
                    └───────┬────────┘
                            │
                            ▼
                    ┌────────────────┐
                    │   MISTRAL AI   │
                    └───────┬────────┘
                            │
                 ┌──────────┴──────────┐
                 │                     │
                 ▼                     ▼
          ┌─────────────┐       ┌─────────────┐
          │ AI ANSWER   │       │   HUMAN     │
          │             │       │ ESCALATION  │
          └──────┬──────┘       └──────┬──────┘
                 │                     │
                 └──────────┬──────────┘
                            ▼
                     SUPPORT RESOLVED
```

The important part is not simply generating an answer.

The important part is knowing:

**what to answer, what evidence supports it, what company it belongs to, and when a human should take over.**

---

# 📌 Project Status

### Current capabilities

- [x] AI customer support
- [x] Company selection
- [x] Multi-company architecture
- [x] Company-scoped RAG
- [x] Semantic retrieval
- [x] BM25 retrieval
- [x] Reciprocal Rank Fusion
- [x] CrossEncoder reranking
- [x] PDF knowledge ingestion
- [x] TXT knowledge ingestion
- [x] Markdown knowledge ingestion
- [x] Knowledge indexing
- [x] Knowledge reindexing
- [x] Ticket creation
- [x] Ticket messaging
- [x] Agent authentication
- [x] Agent dashboard
- [x] AI-assisted support workflows
- [x] Analytics foundation
- [x] Dockerized deployment
- [x] Automated backend tests

---

# 👨‍💻 Built With

**Frontend**

React · TypeScript · TanStack Start · TanStack Router · Tailwind CSS

**Backend**

Python · FastAPI · Pydantic

**AI**

Mistral AI · Mistral Embeddings · LangChain · ChromaDB · BM25 · CrossEncoder

**Infrastructure**

Docker · Docker Compose · Nitro

**Data**

Supabase · PostgreSQL

---

# 👤 Author

<div align="center">

### Krish Sharma

Computer Science Engineering

Vellore Institute of Technology, Chennai

<br/>

[GitHub](https://github.com/Krish00711) ·
[LinkedIn](https://www.linkedin.com/in/krish-sharma-a4272b238/)

</div>

---

<div align="center">

## **VERITY**

### *Support that actually knows.*

Built with React, FastAPI, Supabase, ChromaDB and Mistral AI.

</div>
