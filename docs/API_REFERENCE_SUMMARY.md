# DevLogger API Reference (Short Summary)

A concise, high-speed cheat-sheet of all REST endpoints available in DevLogger.

---

## 1. Authentication & Security

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET/POST` | `/api/auth/[...nextauth]` | Auth.js (NextAuth) GitHub & Microsoft Entra ID OAuth handlers | No |
| `GET` | `/api/keys` | List personal SHA-256 hashed API keys for MCP clients | Session |
| `POST` | `/api/keys` | Generate a new `dl_live_...` API key | Session |
| `DELETE` | `/api/keys/[id]` | Revoke an API key immediately | Session |

---

## 2. Core Work & Knowledge Management

| Method | Endpoint | Parameters / Body | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/logs` | `?repoId=&from=&to=` | Fetch historical work logs |
| `POST` | `/api/logs` | `{ content, date, repoId?, workItemId?, tags? }` | Create work log (auto-vectors + Neo4j sync) |
| `GET` | `/api/logs/[id]` | `id` in path | Fetch single log entry |
| `PUT` | `/api/logs/[id]` | `{ content?, date?, repoId?, tags? }` | Update log entry & re-vectorize |
| `DELETE` | `/api/logs/[id]` | `id` in path | Delete log & detach from Neo4j graph |
| `GET` | `/api/notes` | `?repoId=&tag=` | List architectural notes & RFCs |
| `POST` | `/api/notes` | `{ title, content, repoId?, tags? }` | Create note & vectorize content |
| `GET` | `/api/notes/[id]` | `id` in path | Fetch single note |
| `PUT` | `/api/notes/[id]` | `{ title?, content?, repoId?, tags? }` | Update note & re-vectorize |
| `DELETE` | `/api/notes/[id]` | `id` in path | Delete note |

---

## 3. Repositories & Work Items

| Method | Endpoint | Parameters / Body | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/repos` | — | List all tracked Git repositories |
| `POST` | `/api/repos` | `{ name, description?, defaultBranch? }` | Register or link a repository |
| `GET` | `/api/repos/[id]` | `id` in path | Get repository details & log count |
| `DELETE` | `/api/repos/[id]` | `id` in path | Remove repository tracking |
| `GET` | `/api/work-items` | `?repoId=&type=&status=` | List Azure DevOps / Jira work items |
| `POST` | `/api/work-items` | `{ title, type, repoId?, externalRef? }` | Create or link a work item / ticket |
| `GET` | `/api/work-items/[id]` | `id` in path | Get single work item details |
| `PUT` | `/api/work-items/[id]` | `{ title?, status?, type? }` | Update work item status |
| `DELETE` | `/api/work-items/[id]` | `id` in path | Remove work item |

---

## 4. AI Recall, Semantic Search & Graph

| Method | Endpoint | Parameters / Body | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/query` | `{ question, repoId?, chatModelId?, conversationId? }` | Dual RAG query (pgvector + SQL) with citations |
| `GET` | `/api/search` | `?q=...&limit=15` | Hybrid semantic vector & keyword search |
| `GET` | `/api/graph` | `?repoId=&limit=150` | Retrieve Neo4j entity relationships (Nodes & Links) |
| `GET` | `/api/autocomplete`| `?type=repo\|tag\|workItem&q=...` | Inline `@` and `#` autocomplete lookup |

---

## 5. Reports, Standups & Analytics

| Method | Endpoint | Parameters / Body | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/standup` | — | Auto-generate daily morning standup recap |
| `GET` | `/api/appraisal` | `?year=2026&quarter=Q1\|Q2\|Q3\|Q4\|FULL&format=json\|markdown` | 1-Click quarterly promotion & review packet |
| `GET` | `/api/stats` | — | High-level counts, top repos, work item distribution |
| `GET` | `/api/recap` | — | Current week summary & closed items |
| `GET` | `/api/engagement`| — | Streaks, milestones, velocity metrics |
| `GET` | `/api/export` | `?format=standup\|json\|markdown` | Download data as `.md` or `.json` |

---

## 6. External Integrations & System Health

| Method | Endpoint | Parameters / Body | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/ado` | — | Azure DevOps connection status & active sprint items |
| `POST` | `/api/sync` | `{ provider: "github" \| "azure-devops" }` | Trigger live background sync of repos and tickets |
| `GET` | `/api/models` | — | Available LLM chat and embedding models |
| `GET` | `/api/health` | — | Postgres, Neo4j, LLM, and OAuth diagnostics |
