# Backend services

The integrated local RAG API lives in [`rag_agent/`](./rag_agent/). Follow its
README for Python, Ollama, Firebase Admin, corpus, and local launch setup.

The endpoint contract is `POST /api/ask`; the frontend sends a verified Firebase
ID token and expects an `answer` with optional `references`. The backend
validates Firebase ID tokens against Google's public signing certificates and
the Firebase project ID, so no private Firebase service-account key is needed.
For local development, the project ID is read from the root `.env.local`; set
`FIREBASE_PROJECT_ID` in the backend environment when deploying. Keep all
private credentials out of frontend variables and source control.
