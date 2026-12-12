# The "Ask" pipeline (RAG)

Module: `src/server/services/query.service.ts`, exposed at `POST /api/query`
with `{ question, repoId? }`.

The design follows enterprise AI **dual retrieval** insight (their Q&A agent
combines Cypher graph queries with semantic search): pure vector search is
bad at aggregates ("how many bugs did I fix?") and pure structured data is
bad at fuzzy recall ("did I fix something like this before?"). So the prompt
gets both.

## Pipeline

```
question ──▶ embedText(question)
                  │
   ┌──────────────┼──────────────────────┐
   ▼              ▼                      ▼
semantic       semantic              structured
top-15 logs    top-6 notes           · all work items (one-liners)
               top-8 work items      · per-repo activity stats
               (with descriptions)     (count + first/last log date)
   └──────────────┴──────────┬───────────┘
                             ▼
                    prompt assembly
                             ▼
                  chatCompletion (temp 0.2)
                             ▼
              { answer, sources[] }
```

1. **Scope** — if `repoId` is given, logs/notes/work items are filtered to
   that repo (the repo dropdown on the Ask page).
2. **Semantic retrieval** — the question embedding is cosine-ranked against
   stored `Float[]` embeddings (`lib/similarity.ts`) over the user's most
   recent 500 logs, 200 notes, and 100 work items. Zero-score matches are
   dropped.
3. **Keyword fallback** — when no LLM key is configured (embedding returns
   `[]`), ranking falls back to term-overlap scoring, so the feature still
   works degraded rather than erroring.
4. **Structured context** — regardless of similarity:
   - per-repo stats from a `groupBy` (entry counts, date ranges) — answers
     "how much did I work on X and when";
   - the full one-line work item list (type, title, status, repo, ref);
   - the top semantically-relevant work items also contribute their full
     descriptions (capped at 1200 chars each) — this is the imported user
     story context.
5. **Prompt** — a system message pins the assistant to *only* the provided
   context, requires dates + repos when citing work, and includes today's
   date (for "last month"-type questions). The user message is the four
   context sections + the question.
6. **Answer + sources** — the response returns the model text plus
   structured source refs (`kind: log | note | workItem`, title, date,
   repo), which the UI renders as a "Based on:" list under the answer.

## Context budgets

| Section | Limit | Why |
| --- | --- | --- |
| Logs | top 15 | short entries; recall matters most |
| Notes | top 6, 1500 chars each | long documents; snippet is enough |
| Work item details | top 8, 1200 chars each | story descriptions can be huge |
| Work item list | 100 one-liners | cheap tokens, enables counting/aggregates |

Combined this stays well inside small-model context windows
(default chat model: `gpt-4o-mini`, configurable via `OPENAI_CHAT_MODEL`).

## LLM client (`lib/ai/client.ts`)

One OpenAI SDK client for both chat and embeddings:

- `OPENAI_BASE_URL` unset → api.openai.com;
- set to a **LiteLLM** proxy → any model behind the gateway, unchanged code.
- `embedText` truncates input to 8000 chars and returns `[]` on any failure
  (embedding loss is acceptable; write loss is not).
- `chatCompletion` *does* throw when the LLM is unconfigured — the Ask
  feature is the one place where an LLM is genuinely required, and the API
  surfaces that message to the user.

## Future directions

- **Cypher tool-use**: let the model issue read-only graph queries
  (enterprise AI allowlists `MATCH`/`CALL`) for multi-hop questions like
  "which bugs touched the same repo as story X".
- **Conversation memory**: the endpoint is stateless per question today;
  passing recent turns would enable follow-ups.
- **pgvector**: swap the in-process cosine ranking for indexed search if
  entry counts grow past tens of thousands.
