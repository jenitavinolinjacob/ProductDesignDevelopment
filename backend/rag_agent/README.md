# NeuroFlow BioSense RAG agent

This folder contains a copy of the user's existing hybrid RAG implementation,
connected to the frontend through `server.py`. The original project folder on
the Desktop was left untouched.

## Local setup

1. Install Python 3.10+ and [Ollama](https://ollama.com/).
2. Install the Ollama models used by `RagAgent.py`:

   ```sh
   ollama pull llama3.2
   ollama pull nomic-embed-text
   ```

3. From the repository root, create an isolated Python environment and install
   the backend dependencies:

   ```powershell
   python -m venv backend/.venv
   .\backend\.venv\Scripts\Activate.ps1
   python -m pip install -r backend\requirements.txt
   ```
4. The local corpus includes these starter references in
   `backend/rag_agent/data/`:
   - `tn-sq-sb-190-04-soil-biology-and-land-management_0.pdf`
   - `Plantwise Diagnostic Field Guide.pdf`
   - `compostingintheclassroom.pdf`

   Add further biology, plant-care, and composting sources that you have
   permission to use there (PDF, DOCX, TXT, or Markdown). DOCX headings and
   table rows are preserved as searchable text during ingestion.
5. The backend reads `VITE_FIREBASE_PROJECT_ID` from the repository root
   `.env.local` during local development. For deployment, set
   `FIREBASE_PROJECT_ID` in the backend environment. The API verifies Firebase
   ID tokens using Google's public signing certificates and does not need a
   private service-account key. From the repository root, `npm run dev` starts
   the API and frontend together after the API is ready. To run only the API
   manually on Windows PowerShell:

   ```powershell
   $env:BIOSENSE_ALLOWED_ORIGINS = 'http://localhost:5173'
   .\backend\.venv\Scripts\python.exe backend\rag_agent\server.py
   ```

The local API listens on `http://localhost:8000/api/ask`. Set
`VITE_BIOSENSE_API_URL=http://localhost:8000/api/ask` in the frontend
`.env.local`. The server verifies the Firebase ID token sent by the frontend
and returns `answer` plus source-file references.

The corpus, Chroma index, and BM25 cache are intentionally ignored by Git, so
these local PDF files must be transferred separately to other environments.
Confirm you have permission to use and distribute each source as needed before
deploying or sharing the corpus.

The backend uses Ollama on its host. A deployed backend needs Ollama reachable
from that host, the model downloads, the Firebase project ID, outbound access to
Google's public token-verification certificates, and the corpus.
