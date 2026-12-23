"""
ADVANCED PRODUCTION-STYLE HYBRID RAG AGENT
====================================================

FEATURES
--------
✅ Hybrid Retrieval (Vector + BM25)
✅ Reciprocal Rank Fusion (RRF)
✅ Query Rewriting
✅ Relevance Grading
✅ Smart Retrieval Routing
✅ Async Architecture
✅ Streaming Responses
✅ In-Memory Multi-Layer Cache
✅ Persistent Chroma Vector DB
✅ Persistent BM25 Cache
✅ Automatic Stale Index Detection
✅ Automatic Self-Healing Rebuild
✅ Source Citations
✅ Hallucination Reduction Guardrails
✅ Production-Style Modular Design

INSTALL
-------
pip install \
langchain \
langchain-community \
langchain-ollama \
chromadb \
rank-bm25 \
joblib \
pypdf

REQUIREMENTS
------------
1. Install Ollama
2. Pull models:

ollama pull llama3.2
ollama pull nomic-embed-text

RUN
---
python RagAgent.py
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import logging
import os
import shutil
import time
from xml.etree import ElementTree
from pathlib import Path
from zipfile import ZipFile

import joblib
from rank_bm25 import BM25Okapi

from langchain_community.document_loaders import (
    DirectoryLoader,
    PyPDFLoader,
    TextLoader,
)

from langchain_core.documents import Document
from langchain_community.vectorstores import Chroma

from langchain_text_splitters import RecursiveCharacterTextSplitter

from langchain_ollama import (
    OllamaEmbeddings,
    OllamaLLM,
)

WORD_XML_NAMESPACE = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
WORD_XML = {"w": WORD_XML_NAMESPACE}


def _docx_text(element):
    parts = []
    for node in element.iter():
        if node.tag == f"{{{WORD_XML_NAMESPACE}}}t":
            parts.append(node.text or "")
        elif node.tag in {
            f"{{{WORD_XML_NAMESPACE}}}tab",
            f"{{{WORD_XML_NAMESPACE}}}br",
            f"{{{WORD_XML_NAMESPACE}}}cr",
        }:
            parts.append(" ")
    return "".join(parts).strip()


def _load_docx(path):
    with ZipFile(path) as archive:
        root = ElementTree.fromstring(archive.read("word/document.xml"))

    body = root.find("w:body", WORD_XML)
    if body is None:
        raise ValueError("DOCX document has no body.")

    blocks = []
    for element in body:
        if element.tag == f"{{{WORD_XML_NAMESPACE}}}p":
            text = _docx_text(element)
            if text:
                blocks.append(text)
        elif element.tag == f"{{{WORD_XML_NAMESPACE}}}tbl":
            for row in element.findall("w:tr", WORD_XML):
                cells = []
                for cell in row.findall("w:tc", WORD_XML):
                    paragraphs = [
                        _docx_text(paragraph)
                        for paragraph in cell.findall(".//w:p", WORD_XML)
                    ]
                    cells.append(" ".join(text for text in paragraphs if text))
                blocks.append(" | ".join(cells))

    return Document(page_content="\n".join(blocks), metadata={"source": str(path)})

# ============================================================
# CONFIG
# ============================================================

AGENT_DIR = Path(__file__).resolve().parent
DATA_DIR = Path(os.environ.get("BIOSENSE_RAG_DATA_DIR", AGENT_DIR / "data")).resolve()
CHROMA_DIR = AGENT_DIR / "chroma_db"
BM25_CACHE = AGENT_DIR / "bm25_cache.joblib"
HASH_FILE = AGENT_DIR / "index_hash.json"

LLM_MODEL = "llama3.2"

EMBED_MODEL = "nomic-embed-text"

TOP_K = 5

CHUNK_SIZE = 500

CHUNK_OVERLAP = 100

EMBEDDING_BATCH_SIZE = 16

RRF_K = 60

# ============================================================
# LOGGING
# ============================================================

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s"
)

log = logging.getLogger("Hybrid-RAG")

# ============================================================
# IN-MEMORY CACHE
# ============================================================

embedding_cache = {}

retrieval_cache = {}

response_cache = {}

# ============================================================
# LLM + EMBEDDINGS
# ============================================================

embedding_model = OllamaEmbeddings(
    model=EMBED_MODEL
)

llm = OllamaLLM(
    model=LLM_MODEL,
    temperature=0.3,
    num_predict=512,
    num_ctx=4096,
)

# ============================================================
# INDEX HASHING
# ============================================================

def compute_data_hash():

    h = hashlib.md5()

    data_path = Path(DATA_DIR)

    if not data_path.exists():
        return ""

    for p in sorted(data_path.rglob("*")):

        if p.is_file():

            stat = p.stat()

            h.update(
                f"{p}{stat.st_mtime}{stat.st_size}".encode()
            )

    return h.hexdigest()


def save_hash(h):

    with open(HASH_FILE, "w") as f:

        json.dump({"hash": h}, f)


def load_hash():

    if not os.path.exists(HASH_FILE):
        return ""

    try:

        with open(HASH_FILE) as f:

            return json.load(f).get("hash", "")

    except Exception:

        return ""


def is_index_stale():

    return compute_data_hash() != load_hash()

# ============================================================
# SAFE REBUILD
# ============================================================

def wipe_indexes():

    targets = [
        CHROMA_DIR,
        BM25_CACHE,
        HASH_FILE,
    ]

    for target in targets:

        if os.path.isdir(target):

            shutil.rmtree(
                target,
                ignore_errors=True
            )

            log.info(f"Deleted directory: {target}")

        elif os.path.isfile(target):

            try:

                os.remove(target)

                log.info(f"Deleted file: {target}")

            except Exception as e:

                log.warning(e)

# ============================================================
# DOCUMENT LOADING
# ============================================================

def load_documents():

    documents = []

    loaders = [
        ("**/*.txt", TextLoader),
        ("**/*.pdf", PyPDFLoader),
        ("**/*.md", TextLoader),
    ]

    for glob, loader in loaders:

        try:

            docs = DirectoryLoader(
                DATA_DIR,
                glob=glob,
                loader_cls=loader
            ).load()

            documents.extend(docs)

            log.info(
                f"Loaded {len(docs)} docs from {glob}"
            )

        except Exception as e:

            log.warning(e)

    if DATA_DIR.exists():
        for path in DATA_DIR.rglob("*.docx"):
            try:
                document = _load_docx(path)
                if document.page_content:
                    documents.append(document)
                    log.info(f"Loaded Word document: {path}")
            except Exception as e:
                log.warning(f"Could not load Word document '{path}': {e}")

    if not documents:

        log.warning(
            f"No documents found in '{DATA_DIR}'"
        )

    return documents

# ============================================================
# VECTOR DATABASE
# ============================================================

def build_vector_db():

    # --------------------------------------------------------
    # AUTO STALE DETECTION
    # --------------------------------------------------------

    if is_index_stale():

        log.info(
            "Indexes are stale. Rebuilding..."
        )

        wipe_indexes()

    # --------------------------------------------------------
    # LOAD EXISTING
    # --------------------------------------------------------

    if os.path.exists(CHROMA_DIR):

        try:

            log.info(
                "Loading existing ChromaDB"
            )

            return Chroma(
                persist_directory=str(CHROMA_DIR),
                embedding_function=embedding_model,
            )

        except Exception as e:

            log.warning(
                f"Chroma load failed: {e}"
            )

            wipe_indexes()

    # --------------------------------------------------------
    # REBUILD
    # --------------------------------------------------------

    docs = load_documents()

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=CHUNK_SIZE,
        chunk_overlap=CHUNK_OVERLAP,
    )

    split_docs = splitter.split_documents(docs)

    log.info(
        f"Created {len(split_docs)} chunks"
    )

    vector_db = Chroma(
        persist_directory=str(CHROMA_DIR),
        embedding_function=embedding_model,
    )

    for start in range(0, len(split_docs), EMBEDDING_BATCH_SIZE):
        vector_db.add_documents(
            split_docs[start : start + EMBEDDING_BATCH_SIZE]
        )

    save_hash(compute_data_hash())

    return vector_db

# ============================================================
# BM25
# ============================================================

def build_bm25(split_docs):

    # --------------------------------------------------------
    # SAFE LOAD
    # --------------------------------------------------------

    if os.path.exists(BM25_CACHE):

        try:

            payload = joblib.load(BM25_CACHE)

            corpus = payload["corpus"]

            if len(corpus) == len(split_docs):

                log.info(
                    "Loaded BM25 cache"
                )

                return payload

            else:

                log.warning(
                    "BM25 cache mismatch. Rebuilding..."
                )

        except Exception as e:

            log.warning(
                f"BM25 load failed: {e}"
            )

    # --------------------------------------------------------
    # REBUILD
    # --------------------------------------------------------

    corpus = [
        d.page_content
        for d in split_docs
    ]

    bm25 = BM25Okapi([
        c.split()
        for c in corpus
    ])

    payload = {
        "bm25": bm25,
        "corpus": corpus,
    }

    joblib.dump(payload, BM25_CACHE)

    save_hash(compute_data_hash())

    log.info(
        "Rebuilt BM25 cache"
    )

    return payload

# ============================================================
# QUERY ROUTER
# ============================================================

async def should_retrieve(query):

    prompt = f"""
You are a routing classifier.

Question:
{query}

Should external retrieval be used?

Answer ONLY:
yes
or
no
"""

    try:

        result = await llm.ainvoke(prompt)

        return "yes" in result.lower()

    except Exception:

        return True

# ============================================================
# QUERY REWRITE
# ============================================================

async def rewrite_query(query):

    prompt = f"""
Rewrite this query to improve retrieval quality.

Question:
{query}

Return ONLY rewritten query.
"""

    try:

        result = await llm.ainvoke(prompt)

        return result.strip()

    except Exception:

        return query

# ============================================================
# RELEVANCE CHECK
# ============================================================

async def relevance_check(query, context):

    prompt = f"""
Question:
{query}

Context:
{context}

Is this context relevant enough?

Answer ONLY:
yes
or
no
"""

    try:

        result = await llm.ainvoke(prompt)

        return "yes" in result.lower()

    except Exception:

        return True

# ============================================================
# EMBEDDING CACHE
# ============================================================

def cached_embedding(query):

    if query in embedding_cache:

        return embedding_cache[query]

    embedding = embedding_model.embed_query(query)

    embedding_cache[query] = embedding

    return embedding

# ============================================================
# HYBRID SEARCH (VECTOR + BM25 + RRF)
# ============================================================

def hybrid_search(
    query,
    retriever,
    bm25,
    docs,
    use_cache=True,
):

    if use_cache and query in retrieval_cache:

        log.info(
            "Retrieval cache hit"
        )

        return retrieval_cache[query]

    # --------------------------------------------------------
    # VECTOR SEARCH
    # --------------------------------------------------------

    try:

        vector_docs = retriever.invoke(query)

    except Exception as e:

        log.warning(e)

        vector_docs = []

    # --------------------------------------------------------
    # BM25 SEARCH
    # --------------------------------------------------------

    bm25_scores = bm25.get_scores(
        query.split()
    )

    top_indices = sorted(
        range(len(bm25_scores)),
        key=lambda i: bm25_scores[i],
        reverse=True
    )[:TOP_K]

    bm25_docs = [
        docs[i]
        for i in top_indices
        if i < len(docs)
    ]

    # --------------------------------------------------------
    # RRF FUSION
    # --------------------------------------------------------

    rrf_scores = {}

    doc_map = {}

    for rank, doc in enumerate(
        vector_docs,
        start=1
    ):

        key = doc.page_content

        rrf_scores[key] = (
            rrf_scores.get(key, 0)
            + 1 / (RRF_K + rank)
        )

        doc_map[key] = doc

    for rank, doc in enumerate(
        bm25_docs,
        start=1
    ):

        key = doc.page_content

        rrf_scores[key] = (
            rrf_scores.get(key, 0)
            + 1 / (RRF_K + rank)
        )

        doc_map[key] = doc

    ranked = sorted(
        rrf_scores.keys(),
        key=lambda x: rrf_scores[x],
        reverse=True
    )

    final_docs = [
        doc_map[k]
        for k in ranked[:TOP_K]
    ]

    if use_cache:
        retrieval_cache[query] = final_docs

    return final_docs

# ============================================================
# STREAMING RESPONSE
# ============================================================

async def stream_answer(prompt):

    async for chunk in llm.astream(prompt):

        print(
            chunk,
            end="",
            flush=True
        )

# ============================================================
# MAIN QUERY PIPELINE
# ============================================================

async def run_query(
    query,
    retriever,
    bm25,
    docs,
    *,
    return_sources=False,
    use_cache=True,
    stream_output=True,
    log_query=True,
    force_retrieval=False,
):

    start = time.time()

    print("\n" + "=" * 60)
    print(f"QUERY: {query if log_query else '[redacted]'}")
    print("=" * 60)

    # --------------------------------------------------------
    # RESPONSE CACHE
    # --------------------------------------------------------

    if use_cache and query in response_cache:

        print("\n[CACHE HIT]\n")

        cached_answer = response_cache[query]
        if return_sources:
            return cached_answer, hybrid_search(
                query, retriever, bm25, docs, use_cache=False
            )
        return cached_answer

    # --------------------------------------------------------
    # ROUTING
    # --------------------------------------------------------

    use_retrieval = force_retrieval or await should_retrieve(query)

    log.info(
        f"Use retrieval: {use_retrieval}"
    )

    # --------------------------------------------------------
    # DIRECT LLM
    # --------------------------------------------------------

    if not use_retrieval:

        answer = await llm.ainvoke(query)

        if use_cache:
            response_cache[query] = answer

        return (answer, []) if return_sources else answer

    # --------------------------------------------------------
    # HYBRID RETRIEVAL
    # --------------------------------------------------------

    docs_found = hybrid_search(
        query,
        retriever,
        bm25,
        docs,
        use_cache=use_cache,
    )

    context = "\n\n".join([
        d.page_content
        for d in docs_found
    ])

    # --------------------------------------------------------
    # RELEVANCE CHECK
    # --------------------------------------------------------

    relevant = await relevance_check(
        query,
        context
    )

    # --------------------------------------------------------
    # QUERY REWRITE LOOP
    # --------------------------------------------------------

    if not relevant:

        rewritten = await rewrite_query(query)

        log.info("Query rewritten" if not log_query else f"Rewritten query: {rewritten}")

        docs_found = hybrid_search(
            rewritten,
            retriever,
            bm25,
            docs,
            use_cache=use_cache,
        )

        context = "\n\n".join([
            d.page_content
            for d in docs_found
        ])

    # --------------------------------------------------------
    # SOURCES
    # --------------------------------------------------------

    sources = list(set([
        d.metadata.get(
            "source",
            "Unknown"
        )
        for d in docs_found
    ]))

    source_text = "\n".join([
        f"- {s}"
        for s in sources
    ])

    # --------------------------------------------------------
    # FINAL PROMPT
    # --------------------------------------------------------

    prompt = f"""
You are a precise AI assistant.

RULES:
- Use ONLY provided context
- Never hallucinate
- If answer is missing, say you do not know
- Cite sources where possible
- Be concise but accurate

CONTEXT:
{context}

SOURCES:
{source_text}

QUESTION:
{query}
"""

    if stream_output:
        print("\n[STREAMING RESPONSE]\n")
        await stream_answer(prompt)

    # --------------------------------------------------------
    # FINAL ANSWER
    # --------------------------------------------------------

    final_answer = await llm.ainvoke(prompt)

    if use_cache:
        response_cache[query] = final_answer

    elapsed = time.time() - start

    print(
        f"\n\nLatency: {elapsed:.2f}s"
    )

    return (final_answer, docs_found) if return_sources else final_answer

# ============================================================
# MAIN
# ============================================================

async def main():

    print("\n" + "=" * 60)
    print("ADVANCED HYBRID RAG AGENT")
    print("=" * 60)

    # --------------------------------------------------------
    # VECTOR DB
    # --------------------------------------------------------

    vector_db = build_vector_db()

    retriever = vector_db.as_retriever(
        search_kwargs={"k": TOP_K}
    )

    # --------------------------------------------------------
    # DOCUMENTS
    # --------------------------------------------------------

    raw_docs = load_documents()

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=CHUNK_SIZE,
        chunk_overlap=CHUNK_OVERLAP,
    )

    split_docs = splitter.split_documents(
        raw_docs
    )

    # --------------------------------------------------------
    # BM25
    # --------------------------------------------------------

    bm25_payload = build_bm25(
        split_docs
    )

    bm25 = bm25_payload["bm25"]

    print("\nSYSTEM READY\n")

    # --------------------------------------------------------
    # CHAT LOOP
    # --------------------------------------------------------

    while True:

        try:

            query = input(
                "\nAsk: "
            ).strip()

        except KeyboardInterrupt:

            break

        if query.lower() in [
            "exit",
            "quit",
            "q"
        ]:
            break

        if not query:
            continue

        answer = await run_query(
            query,
            retriever,
            bm25,
            split_docs
        )

        print("\n")
        print("=" * 60)
        print("FINAL ANSWER")
        print("=" * 60)
        print(answer)

# ============================================================

if __name__ == "__main__":

    asyncio.run(main())