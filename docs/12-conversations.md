# Chat conversations

The **Ask** page is a persistent chat, not a one-shot Q&A. Every exchange is
stored in Postgres so you can leave and return, or ask follow-ups that use
prior context.

## Data model

```
User ──< Conversation ──< ChatMessage
              │
              └──> Repo?   (optional scope for the whole thread)
```

| Model | Purpose |
| --- | --- |
| `Conversation` | A thread with `title`, optional `repoId`, `chatModelId`, timestamps |
| `ChatMessage` | One turn: `USER` or `ASSISTANT`, `content`, optional `sources` JSON |

Schema: `prisma/schema.prisma`  
Service: `src/server/services/conversation.service.ts`

### What gets stored

- **User messages** — the exact question text
- **Assistant messages** — the LLM answer, cited `sources`, and `model` name
- **Conversation metadata** — auto-titled from the first question; `updatedAt`
  bumps on each send for sidebar ordering

Sources are stored as JSON on assistant messages only (the logs/notes/work
items that grounded that answer).

## API

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/conversations` | List threads (newest first, max 50) |
| `POST` | `/api/conversations` | Create empty thread (optional) |
| `GET` | `/api/conversations/[id]` | Thread + all messages |
| `PATCH` | `/api/conversations/[id]` | Rename or change repo scope |
| `DELETE` | `/api/conversations/[id]` | Delete thread and messages |
| `POST` | `/api/query` | **Send a message** — creates thread if needed, runs RAG, persists both turns |

### Send flow (`POST /api/query`)

```
1. Resolve or create Conversation
2. Load last 20 messages → build history for the LLM
3. Save USER message
4. Run RAG (fresh retrieval + history in prompt)
5. Save ASSISTANT message with sources
6. Auto-title conversation on first exchange
7. Return { conversationId, answer, sources, message ids }
```

Follow-ups work because prior user/assistant turns are passed to the chat
model **and** each new question triggers fresh semantic retrieval over your
logs/notes/stories.

## UI behaviour

- **Sidebar** — saved conversations, relative timestamps, delete on hover
- **New chat** — starts a blank thread (first message creates the DB row)
- **Suggested prompts** — quick starters when the thread is empty
- **Composer** — multiline textarea; Enter sends, Shift+Enter newline
- **Active thread** — remembered in `localStorage` (`devlogger-active-conversation`)
- **Optimistic UI** — user bubble appears immediately; replaced with persisted id on success

## Migration

After pulling, apply the schema:

```bash
npm run db:push    # dev
# or
npm run db:migrate # if you use migrations
```

The `Conversation` and `ChatMessage` tables must exist before Ask will work.
