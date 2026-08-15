# 1536-Dimensional Semantic Vector Search & pgvector Architecture

This document explains how DevLogger performs semantic similarity search across developer work logs, architectural notes, Azure DevOps work items, and Git PRs using 1536-dimensional OpenAI embeddings and vector geometry.

---

## 1. What is a 1536-Dimensional Vector Embedding?

When a human reads *"Fixed JWT token expiry error"*, they understand it is conceptually related to:
- *"Resolved 401 unauthorized session bug"*
- *"Authentication bearer token refresh mechanism"*
- *"OAuth2 token lifecycle"*

Traditional SQL keyword search (`WHERE content ILIKE '%jwt%'`) fails if the document only mentions *"bearer token"* or *"OAuth"*.

### Embedding Generation
1. Text is passed to the embedding model (`text-embedding-3-small` / OpenAI).
2. The model maps the semantic meaning into a continuous 1536-dimensional floating point vector:
   $$\vec{v} = [0.0142, -0.0521, 0.0093, \dots, 0.0381] \in \mathbb{R}^{1536}$$
3. Words with similar semantic context occupy adjacent coordinates in high-dimensional hyperspace.

---

## 2. Ingestion Flow (Write Path)

Whenever a developer writes a daily log, creates an architectural RFC note, or syncs an Azure DevOps ticket:

```
[ User Input / ADO Sync ]
          │
          ▼
[ Clean & Format Content ]
          │
          ▼
[ OpenAI text-embedding-3-small ]  ──► Returns FloatArray[1536]
          │
          ▼
[ PostgreSQL Ingestion ]
  - Stores text payload in `LogEntry` / `Note`
  - Stores 1536-dim vector in `embedding` column
          │
          ▼
[ Neo4j Knowledge Graph Sync ]
```

---

## 3. Search & Retrieval Pipeline (Read Path)

When a developer searches via `/search` or asks a question via `/ask`:

```
          [ Developer Query: "auth token bug" ]
                           │
                           ▼
          [ Compute Query Vector via embedText(q) ]
                           │
                           ▼
  ┌──────────────────────────────────────────────────┐
  │                 Dual Execution                   │
  ├────────────────────────┬─────────────────────────┤
  │ Vector Cosine Distance │ Keyword ILIKE Fallback  │
  │     (Semantic Mode)    │      (Offline Mode)     │
  └────────────────────────┴─────────────────────────┘
                           │
                           ▼
       [ Cosine Similarity Scoring & Ranking ]
                           │
                           ▼
          [ Top-K Matched Artifacts (Logs/Notes/Tickets) ]
```

---

## 4. Mathematical Formula: Cosine Similarity

The similarity score between query vector $\vec{A}$ and stored document vector $\vec{B}$ is the cosine of the angle between them:

$$\text{Similarity}(\vec{A}, \vec{B}) = \frac{\vec{A} \cdot \vec{B}}{\|\vec{A}\| \|\vec{B}\|} = \frac{\sum_{i=1}^{1536} A_i B_i}{\sqrt{\sum_{i=1}^{1536} A_i^2} \cdot \sqrt{\sum_{i=1}^{1536} B_i^2}}$$

- **Score = 1.0**: Identical semantic meaning.
- **Score > 0.65**: Strongly related engineering context.
- **Score < 0.20**: Unrelated topic.

In `src/lib/similarity.ts`, cosine similarity is computed with memory-efficient single-pass dot product loops.

---

## 5. Fallback Resilience

If the OpenAI embedding endpoint is temporarily unreachable or an API key is not configured:
1. `embedText(q)` gracefully returns an empty vector array `[]`.
2. `search.service.ts` immediately activates `keywordRank()`, searching token occurrences across `content` and `title` without interrupting the developer's workflow.
