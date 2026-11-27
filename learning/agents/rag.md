# RAG — Retrieval-Augmented Generation

> **Domain:** agents
> **Target level:** Intermediate
> **Source specs:** feature-020 (Week 20) — planning/ai-native-security-platform-engineer/features/feature-020-agentic-systems.md
> **Prerequisites:** [[ai-agents]], [[rag]], [[mcp-implementations]]
> **Feeds into:** [[agentic-systems]], [[siem-fundamentals]]

---

## 1. Introduction

**Retrieval-Augmented Generation (RAG)** grounds an LLM in facts it retrieves at query time instead of relying on its parametric (training-baked) memory. The pipeline is fixed: **chunk** documents → **embed** them into vectors → store in a **vector DB** → at query time embed the question, **retrieve** the top-k most similar chunks, and **ground** the model's answer on them. For a security agent this is how you answer from your *own* runbooks and past incidents — private, fresh data the model was never trained on — with citations you can audit. This is an Intermediate topic: build a working pipeline and know where quality is won or lost.

## 2. Learning objectives

- Explain the RAG pipeline end to end: chunk → embed → store → retrieve → ground.
- Choose a **chunking** strategy and explain how size affects quality.
- Describe **embeddings** and vector **similarity** search (cosine / dot / Euclidean).
- Explain what a **vector store** does and the role of metadata filtering and re-ranking.
- Apply **grounding discipline** — answer only from retrieved context, else "unknown".
- Decide **when to use RAG** versus fine-tuning, long context, or tool calls.
- Measure retrieval quality (precision / recall) and improve it.

## 3. Why this topic exists

An ungrounded LLM hallucinates on anything private or newer than its training cut-off — exactly the data a SOC cares about (your runbooks, last week's incidents, this tenant's assets). RAG solves this without retraining: keep the model fixed, retrieve the right facts, and put them in context. It reduces hallucination, enables fresh and private knowledge, and gives you **provenance** — every claim traces to a retrieved source.

## 4. Industry adoption

RAG plus a vector DB is the standard pattern for grounding LLMs on private corpora. Vector stores in common use (named conceptually): **pgvector** (Postgres extension), **FAISS** (library), **Elasticsearch / OpenSearch** kNN, and managed services. Embedding models are offered by the major model providers. In security operations the corpus is runbooks, prior incident write-ups, threat-intel notes, and asset inventories; the retriever feeds an [[ai-agents]] investigation loop.

## 5. Architecture overview

RAG has two phases: an **offline ingest** phase (build the index once, refresh as docs change) and an **online query** phase (retrieve + ground per request).

```mermaid
flowchart TD
    subgraph Ingest [Offline ingest]
        D[Docs: runbooks, past incidents] --> C[Chunk]
        C --> E1[Embed chunks]
        E1 --> VS[(Vector store + metadata)]
    end
    subgraph Query [Online query]
        Q[Question / alert] --> E2[Embed query]
        E2 --> R[Retrieve top-k by similarity]
        VS --> R
        R --> RR[Optional re-rank + metadata filter]
        RR --> G[Ground: LLM answers ONLY from context]
        G --> A[Answer + source citations]
    end
```

Prose: the two phases share only the **embedding space** — chunks and queries must be embedded by the *same* model so their vectors are comparable. Retrieval is a nearest-neighbour search in that space; grounding is a prompt that hands the retrieved chunks to the model with an instruction to use only them.

## 6. Core concepts

### 6.1 Chunking

Split documents into passages small enough to be specific but large enough to keep meaning. **Too big** wastes context and dilutes relevance; **too small** loses the surrounding meaning. Common strategies: fixed-size with overlap, sentence/paragraph boundaries, or structure-aware (headings, code blocks). Chunking drives retrieval quality more than any other single lever — see [[rag]].

### 6.2 Embeddings

An embedding maps text to a dense vector such that semantically similar text lands nearby. The same model embeds both chunks (at ingest) and queries (at retrieval). Key properties: fixed dimensionality, distance = semantic similarity, and model-specific — you cannot mix vectors from different embedding models.

### 6.3 Similarity search

Retrieval finds the chunk vectors nearest the query vector. Common metrics: **cosine similarity** (angle, most common for text), **dot product**, **Euclidean distance**. At scale, exact search is replaced by **approximate nearest neighbour (ANN)** indexes (e.g. HNSW) that trade a little recall for large speed gains.

### 6.4 Vector stores

A vector store indexes embeddings for fast top-k similarity search and usually stores **metadata** alongside each chunk (source, timestamp, tenant, sensitivity). Metadata enables **filtered** retrieval — e.g. "only this tenant's runbooks from the last year" — which is both a quality and a security control.

| Store | Shape | Note |
| ----- | ----- | ---- |
| pgvector | Postgres extension | reuse existing DB, SQL + vectors together |
| FAISS | in-process library | fast, no server, you manage persistence |
| OpenSearch / Elasticsearch kNN | search engine | combines lexical + vector (hybrid) |
| Managed vector DB | service | scaling/ops handled for you |

### 6.5 Retrieval quality

Quality = embeddings + similarity + optional **re-ranking** + metadata filters. Levers when retrieval returns junk: better chunking, a stronger embedding model, a re-ranker over the top-k, **hybrid search** (combine keyword + vector), and tighter metadata filters. Measure with **precision** (of what I retrieved, how much was relevant) and **recall** (of what was relevant, how much I retrieved).

### 6.6 Grounding discipline

Instruct the model to answer **only** from the retrieved context and to return "unknown" when the answer is not present. This is what converts retrieval into trustworthy output. Return the **source ids** with every answer so findings are verifiable and auditable — essential for a security agent (see [[incident-lifecycle]]).

### 6.7 When to use RAG

| Need | Use |
| ---- | --- |
| Private / fresh / changing facts, want citations | **RAG** |
| Fixed style, format, or skill (not facts) | fine-tuning |
| Small, stable reference that fits the window | just put it in context |
| Live action or a real system query | a **tool** via MCP (see [[mcp-implementations]]) |

RAG and tools compose: an agent retrieves runbook guidance (RAG) *and* queries the SIEM live (tool).

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| RAG | Retrieve relevant text, put it in context, generate a grounded answer |
| Chunk | A passage of a document indexed as one unit |
| Embedding | Dense vector representation of text; nearby = similar |
| Vector store / DB | Index for fast top-k similarity search over embeddings |
| Top-k | The k most similar chunks returned for a query |
| ANN | Approximate nearest neighbour search (e.g. HNSW) |
| Cosine similarity | Angle-based similarity metric for vectors |
| Re-ranking | Re-scoring retrieved candidates with a stronger model |
| Hybrid search | Combining lexical (keyword) and vector retrieval |
| Grounding | Constraining the answer to retrieved context |
| Provenance / citation | The source ids backing an answer |

## 8. Dependencies

- **Builds on:** [[rag]] (chunking + embeddings), [[ai-agents]] (long-term memory is RAG), [[mcp-implementations]] (retrieval can be exposed as a tool/resource).
- **Depended on by:** [[agentic-systems]] (RAG is one of its four reliability pillars), the M5 investigation agent (runbook-grounded findings).

```mermaid
flowchart LR
    CE[[rag]] --> RAG[RAG]
    RAG --> AG[[ai-agents]]
    RAG --> AGS[[agentic-systems]]
    RAG --> PRJ[M5: runbook-grounded investigation]
```

## 9. Design principles

- **Ground, don't guess** — answer from retrieved context; return "unknown" otherwise.
- **Same embedding model** for chunks and queries — always.
- **Chunk deliberately** — it dominates retrieval quality.
- **Filter with metadata** — narrows results and enforces access boundaries.
- **Keep provenance** — cite sources so every answer is auditable.
- **Smaller, re-ranked context** often beats a large dump ("lost in the middle").

## 10. Real-world examples

- **Runbook-grounded investigation:** RAG over past incidents + runbooks yields a recommendation *with citations* the analyst can verify.
- **Policy Q&A:** ground answers about detection policy in the actual policy docs, not the model's guess.
- **Alert enrichment:** retrieve prior incidents matching an alert's signature to give the [[ai-agents]] loop context before it queries the SIEM.

## 11. Best practices

- Tune chunking and top-k on **real** queries; measure retrieval precision/recall.
- Prefer a **smaller top-k with re-ranking** over a large, noisy context.
- Store rich **metadata** (source, timestamp, tenant, sensitivity) and filter on it.
- Instruct the model to **cite** and to say "unknown" when unretrieved.
- Refresh the index as source docs change; version the corpus.
- Consider **hybrid** (keyword + vector) when exact terms (IOCs, IDs) matter.

## 12. Security considerations

- **Indirect prompt injection:** a retrieved document is **untrusted input**. Malicious text in a runbook or log can hijack the agent — never let retrieved text grant privileges or trigger destructive tools unreviewed. Delimit and treat as data, not instructions. Deepened in [[agentic-systems]] and [[mcp-security]].
- **Data exfiltration / over-retrieval:** restrict which corpora are retrievable and authorize per data domain — the vector store must not become a bypass around access control. Filter by tenant/sensitivity in metadata.
- **PII / secrets in the corpus:** redact before indexing; embeddings of sensitive text are still sensitive.
- **Auditability:** log the retrieved source ids with every answer.

## 13. Performance considerations

- **Retrieval latency + embedding cost** — cache query embeddings, tune top-k, use ANN indexes and metadata filters to prune.
- **Context size vs quality** — smaller, re-ranked context usually beats large dumps; big contexts cost tokens and degrade via "lost in the middle."
- **Ingest is offline** — amortize embedding cost at index time, not per query.
- **Index build vs query** — ANN trades a little recall for large query speedups.

## 14. Common mistakes

- Mixing embedding models between ingest and query → meaningless similarity.
- Chunks too large (dilute relevance) or too small (lose meaning).
- No grounding instruction → the model answers from parametric memory anyway.
- Dumping all retrieved text into context → overflow and "lost in the middle."
- Trusting retrieved content as instructions → indirect prompt injection.
- No metadata filtering → cross-tenant / over-privileged retrieval.
- No relevance measurement → silent quality drift.

## 15. Practical implementations

**Minimal RAG (Python, conceptual):**

```python
def rag_answer(question: str, store, k: int = 4) -> dict:
    qvec = embed(question)                          # same model as ingest
    hits = store.search(qvec, k=k, filter={"tenant": "acme"})   # top-k + metadata filter
    context = "\n\n".join(h.text for h in hits)     # bounded, high-signal
    ans = llm_grounded(question, context)           # instruct: answer ONLY from context, else "unknown"
    return {"answer": ans, "sources": [h.id for h in hits]}      # provenance for audit
```

**Offline ingest (conceptual):**

```python
def ingest(docs, store):
    for doc in docs:
        for chunk in chunk_text(doc.text, size=800, overlap=100):   # chunking drives quality
            vec = embed(chunk)                                       # same embedding model
            store.add(vec, text=chunk, metadata={
                "source": doc.id, "tenant": doc.tenant, "ts": doc.ts,
            })
```

## 16. Hands-on exercises

See `planning/ai-native-security-platform-engineer/exercises/m5-mcp-ai-systems.md` (E12).

1. Build a RAG pipeline over a small runbook corpus; measure retrieval precision on 5 queries.
2. Compare two chunk sizes on the same queries; explain the precision/recall shift.
3. Add a metadata filter (tenant) and show it prevents cross-tenant retrieval.

**Micro-drills:** (a) name the two RAG phases and what they share; (b) give three levers to fix irrelevant retrieval; (c) argue RAG vs fine-tuning for "answer from this week's incidents."

## 17. Revision notes

- RAG = chunk → embed → vector store → retrieve top-k → ground; reduces hallucination on private/fresh data.
- Same embedding model for chunks and queries; similarity by cosine/dot/Euclidean; ANN at scale.
- Quality won at chunking + retrieval + grounding discipline; measure precision/recall.
- Metadata filtering = quality + access control; re-ranking + hybrid search improve relevance.
- Retrieved text is untrusted → indirect prompt injection; keep provenance for audit.
- Use RAG for facts/citations; fine-tuning for style/skill; tools for live queries.

## 18. Interview questions

1. Walk through a RAG pipeline and say where quality is won or lost.
2. Why must chunks and queries use the same embedding model?
3. How does chunk size affect retrieval quality?
4. What is re-ranking, and when does it help?
5. When would you choose RAG over fine-tuning or long context?
6. Why treat retrieved documents as untrusted input?
7. RAG returns irrelevant chunks — list three levers to improve retrieval.
8. How does metadata filtering serve both quality and security?

## 19. References

- **JSON Schema** (for structured retrieval metadata) — https://json-schema.org/specification
- **OWASP Top 10 for LLM Applications** (indirect prompt injection via retrieval) — https://owasp.org/www-project-top-10-for-large-language-model-applications/
- **MCP specification** (exposing retrieval as a resource/tool) — https://modelcontextprotocol.io/specification/
- **pgvector** — https://github.com/pgvector/pgvector
- **FAISS** — https://faiss.ai/

## 20. Completion criteria

- [ ] Explain the RAG pipeline end to end and its two phases.
- [ ] Choose a chunking strategy and justify chunk size.
- [ ] Explain embeddings and at least two similarity metrics.
- [ ] Describe the vector store's role, metadata filtering, and re-ranking.
- [ ] State the grounding discipline and why provenance matters.
- [ ] Decide RAG vs fine-tuning vs long context vs tools for a given need.
- [ ] Measure and improve retrieval precision/recall on a real corpus.
- [ ] Identify indirect prompt injection and data-exfiltration risks in RAG.
