# Ask API Architecture & Query Working

This document describes how the AI Chat / Ask API (`/api/query`, `/ask`) processes natural language questions, builds context, performs retrieval, and maintains conversational memory.

---

## 1. High-Level Flow

```
User Query (Frontend /ask)
   │
   ▼
POST /api/query
   │
   ├─► 1. Auth & Rate/Quota Check (`assertUserWithinQuota`)
   │      - Blocked user? Quota exceeded? Org killswitch active?
   │
   ├─► 2. Load Conversation & Past Turns (`conversation.service.ts`)
   │      - Fetch last 10-20 turns from PostgreSQL `ChatMessage` table
   │      - Persist current user turn
   │
   ├─► 3. Dual-Retrieval Context Assembly (`query.service.ts`)
   │      ├─ Path A: Semantic Search (OpenAI text-embedding-3-small)
   │      │    └─ Embed query -> Cosine similarity vs `LogEntry` & `Note` embeddings
   │      │
   │      └─ Path B: Structured Data Query (PostgreSQL Prisma)
   │           ├─ WorkItems (Azure DevOps bugs, user stories, tasks)
   │           ├─ Per-repo log activity statistics (min date, max date, total counts)
   │           └─ Recent log entries fallback (guarantees context for broad questions)
   │
   ├─► 4. Prompt Synthesis & System Instructions
   │      - Injects structured activity overview, logs, work items, and notes
   │      - Injects prior conversation turns (`historyMessages`)
   │
   ├─► 5. LLM Chat Completion (`lib/ai/client.ts`)
   │      - Direct OpenAI call (`gpt-4o-mini`)
   │
   ├─► 6. Cost Calculation & Usage Recording (`quota.service.ts`)
   │      - Extract prompt_tokens + completion_tokens
   │      - Calculate USD & INR (₹) costs
   │      - Write log to `LlmCallLog` table
   │
   └─► 7. Persist Assistant Reply & Return
          - Write assistant response & cited sources to `ChatMessage` table
          - Return answer, source list, and conversationId to client
```

---

## 2. Dual Retrieval Strategy

1. **Semantic Vector Retrieval**:
   - Query embedded with 1536-dimension vectors.
   - Matched against precomputed embeddings in `LogEntry.embedding` and `Note.embedding`.
2. **Structured & Relational Fallback**:
   - Queries `WorkItem` records (status, title, description, external ref).
   - Queries `LogEntry.groupBy({ by: ['repoId'] })` for exact date ranges and counts.
   - If semantic match score is 0 (e.g. broad questions like *"what did I work on?"*), top 10 most recent logs are provided automatically as fallback context.

---

## 3. Conversational Memory

- **Tables**: `Conversation` and `ChatMessage` in PostgreSQL.
- **Context Window**: Prior turns (up to 10-20 turns) formatted as standard `{ role: 'user' | 'assistant', content: string }` messages passed before the new user query block.
- **Client Synchronization**: Uses `activeIdRef` in React to avoid race conditions when creating new chats.
