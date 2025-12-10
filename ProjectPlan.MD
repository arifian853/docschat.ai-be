# Multi-file Agentic RAG App

## Backend AI
**Framework:** FastAPI

### Core Components
- **OCR:** EasyOCR (neural) + parallel processing (8 pages simultan)
- **Vector Store:** FAISS in-memory + Redis metadata (fastest combo)
- **Embeddings:** all-MiniLM-L6-v2 + ONNX runtime (2-3x speedup)
- **Reranker:** ms-marco-MiniLM + batch processing
- **LLM:** LiteLLM + dual caching (Redis + Disk)
- **Agentic:** LangGraph dengan full SOTA pattern (plan → execute → verify → refine)

### Data Management
- **File Management:** File uploaded + metadata + vector store management
- **File Storage:** File uploaded after become vectorized and knowledge base stored in Cloudinary
- **System Prompt:** Stored in MongoDB, can be edited by user, make more than one, activate, deactivate, edit or delete
- **API Keys:** Stored in MongoDB, can be edited by user, make more than one, activate, deactivate, edit or delete
- **Usage:** Stored in MongoDB, can be edited by user

---

## Backend Web
**Framework:** BunJS + Express + MongoDB

### Auth System
- Manual authentication (email and password)
- Google OAuth
- Login, Register, Forgot Password, Reset Password, Change Password, Profile

---

## Web Frontend
**Framework:** React Vite TypeScript

### Styling & UI
- Tailwind CSS + Shadcn UI

### State Management
- React-Redux

### Dashboard Tabs
- Chat
- Knowledge Base
- Account Settings
- Usage
- API Keys
- File Management
- System Prompt