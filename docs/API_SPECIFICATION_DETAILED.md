# DevLogger Detailed API Specification

This document provides complete, exhaustive technical specifications for every API endpoint, request/response schema, database side-effect, and 3rd-party external API integrated into **DevLogger**.

---

## 1. Authentication Schemes

DevLogger supports dual authentication mechanisms:

### A. Browser Session (NextAuth Cookie)
* **Header**: `Cookie: authjs.session-token=...` or `__Secure-authjs.session-token=...`
* **Mechanism**: Handled via Auth.js session cookies generated after GitHub or Microsoft Entra ID OAuth sign-in.

### B. Machine / IDE API Key Authentication (MCP Clients)
* **Header**: `x-api-key: dl_live_<hex_token>` OR `Authorization: Bearer dl_live_<hex_token>`
* **Validation**:
  1. Plaintext token format: `dl_live_` prefix + 32 random bytes (hex-encoded).
  2. The server computes `SHA-256(token)` and queries the `ApiKey` table in PostgreSQL.
  3. Updates `lastUsedAt` timestamp and resolves the authenticated `userId`.

---

## 2. Exhaustive Endpoint Specifications

### 2.1 Daily Work Logs (`/api/logs`)

#### `GET /api/logs`
* **Description**: Retrieve chronological work logs with optional filtering.
* **Query Parameters**:
  - `repoId` *(string, optional)*: Filter logs linked to a specific repository UUID.
  - `from` *(ISO string `YYYY-MM-DD`, optional)*: Filter logs on or after date.
  - `to` *(ISO string `YYYY-MM-DD`, optional)*: Filter logs on or before date.
* **Response `200 OK`**:
```json
[
  {
    "id": "clx_log_12345",
    "content": "Fixed redis connection pool timeout under high load #10492",
    "date": "2026-08-14T00:00:00.000Z",
    "tags": ["performance", "bugfix"],
    "repoId": "clx_repo_999",
    "repo": {
      "id": "clx_repo_999",
      "name": "payment-gateway"
    },
    "workItemId": "clx_work_456",
    "workItem": {
      "id": "clx_work_456",
      "title": "Investigate redis timeouts",
      "externalRef": "10492",
      "type": "BUG",
      "status": "DONE"
    },
    "createdAt": "2026-08-14T02:00:00.000Z",
    "updatedAt": "2026-08-14T02:00:00.000Z"
  }
]
```

#### `POST /api/logs`
* **Description**: Create a new work log entry. Automatically triggers vector embedding generation and Neo4j graph entity synchronization.
* **Request Body Schema**:
```json
{
  "content": "string (min 1 char, required)",
  "date": "string (YYYY-MM-DD, optional, defaults to today)",
  "repoId": "string (UUID, optional)",
  "workItemId": "string (UUID, optional)",
  "tags": ["string"]
}
```
* **Database & Graph Side Effects**:
  1. Inserts record into Postgres `LogEntry` table.
  2. Generates 1536-dimension dense embedding via LiteLLM/OpenAI (`text-embedding-3-small`) and writes to `Embedding` table.
  3. Executes Cypher in Neo4j:
     ```cypher
     MERGE (u:User {id: $userId})
     MERGE (l:LogEntry {id: $logId})
     SET l.content = $content, l.date = $date
     MERGE (u)-[:LOGGED]->(l)
     // Links to Repo, WorkItem, Tags
     ```
* **Response `201 Created`**: Returns created `LogDto`.

---

### 2.2 Performance Review / Appraisal Exporter (`/api/appraisal`)

#### `GET /api/appraisal`
* **Description**: Aggregates an entire quarter or year of work logs, completed Azure DevOps stories, bug fixes, and resolved blockers into a formatted promotion document.
* **Query Parameters**:
  - `year` *(integer, optional, default: current year)*: e.g. `2026`
  - `quarter` *(string, optional, default: `Q1`)*: Options: `Q1`, `Q2`, `Q3`, `Q4`, `FULL`
  - `format` *(string, optional)*: `json` (default) or `markdown`
* **Response `200 OK` (JSON)**:
```json
{
  "period": "Q1 2026",
  "year": 2026,
  "quarter": "Q1",
  "startDate": "2026-01-01T00:00:00.000Z",
  "endDate": "2026-03-31T23:59:59.999Z",
  "stats": {
    "totalLogs": 48,
    "activeDays": 36,
    "completedStories": 14,
    "resolvedBugs": 8,
    "resolvedBlockers": 4,
    "activeReposCount": 5
  },
  "repositories": [
    { "name": "payment-gateway", "logCount": 26 },
    { "name": "auth-service", "logCount": 18 }
  ],
  "accomplishments": [
    {
      "id": "clx_1",
      "date": "2026-02-10",
      "content": "Migrated Redis connection pooling to v4 with exponential backoff",
      "repoName": "payment-gateway",
      "tags": ["performance", "redis"],
      "workItemRef": "10492"
    }
  ],
  "markdown": "# Q1 2026 Engineering Performance Review Packet\n\n..."
}
```
* **Response `200 OK` (Markdown `format=markdown`)**:
  - Returns raw `text/markdown` file with `Content-Disposition: attachment; filename="appraisal-packet-2026-Q1.md"`.

---

### 2.3 API Keys Governance (`/api/keys`)

#### `GET /api/keys`
* **Description**: Lists all active API keys for the user (hiding the plaintext secret).
* **Response `200 OK`**:
```json
[
  {
    "id": "clx_key_1",
    "name": "Cursor IDE Key",
    "maskedKey": "dl_live_...f8a2",
    "createdAt": "2026-08-14T01:30:00.000Z",
    "lastUsedAt": "2026-08-14T02:15:00.000Z"
  }
]
```

#### `POST /api/keys`
* **Description**: Generates a new API key. **The plaintext key is returned ONLY ONCE in this response.**
* **Request Body**:
```json
{
  "name": "string (optional, e.g. 'Claude Desktop')"
}
```
* **Response `201 Created`**:
```json
{
  "id": "clx_key_1",
  "name": "Claude Desktop",
  "key": "dl_live_4f9a1b8c2e7d3a5f6e8b0c2d4a6f8b0c",
  "maskedKey": "dl_live_...8b0c",
  "createdAt": "2026-08-14T02:30:00.000Z"
}
```

#### `DELETE /api/keys/[id]`
* **Description**: Immediately revokes an API key.
* **Response `200 OK`**: `{ "success": true }`

---

### 2.4 AI RAG & Semantic Vector Query (`/api/query` & `/api/search`)

#### `POST /api/query`
* **Description**: Dual Retrieval Augmented Generation. Combines SQL relational data + `pgvector` dense cosine similarity search over `Embedding` table to produce a citation-backed natural language answer.
* **Request Body**:
```json
{
  "question": "How did we resolve redis timeouts?",
  "repoId": "string (optional)",
  "chatModelId": "string (optional, e.g. 'gpt-4o-mini')",
  "conversationId": "string (optional)"
}
```
* **Response `200 OK`**:
```json
{
  "conversationId": "clx_conv_1",
  "userMessageId": "clx_msg_1",
  "assistantMessageId": "clx_msg_2",
  "answer": "On August 14, the Redis timeout in payment-gateway was resolved by increasing pool timeout...",
  "sources": [
    {
      "kind": "log",
      "id": "clx_log_12345",
      "title": "Fixed redis connection pool timeout",
      "date": "2026-08-14",
      "repoName": "payment-gateway"
    }
  ]
}
```

#### `GET /api/search`
* **Description**: Hybrid keyword + vector semantic search across logs, architectural notes, and work items.
* **Query Parameters**: `q` *(string, required)*, `limit` *(integer, default: 15)*.

---

### 2.5 Knowledge Graph Engine (`/api/graph`)

#### `GET /api/graph`
* **Description**: Queries Neo4j for nodes and relationship edges centered around the authenticated user.
* **Query Parameters**:
  - `repoId` *(string, optional)*
  - `limit` *(integer, optional, default: 150)*
* **Response `200 OK`**:
```json
{
  "nodes": [
    { "id": "user_1", "label": "User", "name": "Raghav Singla" },
    { "id": "repo_1", "label": "Repo", "name": "payment-gateway" },
    { "id": "work_10492", "label": "WorkItem", "name": "#10492 (Redis timeout)" }
  ],
  "links": [
    { "source": "user_1", "target": "repo_1", "type": "CONTRIBUTES_TO" },
    { "source": "repo_1", "target": "work_10492", "type": "CONTAINS" }
  ]
}
```

---

### 2.6 Standup & Analytics (`/api/standup`, `/api/stats`, `/api/engagement`)

* `GET /api/standup`: Generates yesterday's accomplishments, today's focus, and blockers.
* `GET /api/stats`: High-level dashboard counters (total logs, repos, open/done items) + 365-day activity array.
* `GET /api/engagement`: Logging streaks, milestone achievements, and velocity percentage.

---

## 3. External 3rd-Party APIs Integrated

### A. Azure DevOps REST API (v7.1)
* **Authentication**: Entra ID OAuth Bearer Token or Personal Access Token (PAT).
* **Endpoints Called**:
  - `POST https://dev.azure.com/{org}/{project}/_apis/wit/wiql`: Executes Work Item Query Language to retrieve assigned stories/tasks.
  - `GET https://dev.azure.com/{org}/_apis/wit/workitems?ids={id1,id2}`: Fetches work item titles, states (`Active`, `Resolved`, `Closed`), and iteration paths.

### B. GitHub REST API (v3 / Octokit)
* **Authentication**: GitHub OAuth Token (`repo`, `read:user` scopes).
* **Endpoints Called**:
  - `GET https://api.github.com/user/repos`: Syncs repositories accessible by the engineer.

### C. LiteLLM / OpenAI API Layer
* **Embedding API**: `POST /v1/embeddings` (`model: text-embedding-3-small`, vector dimension: 1536).
* **Chat Completion API**: `POST /v1/chat/completions` (Supports OpenAI `gpt-4o-mini`, Anthropic `claude-3-5-sonnet`, DeepSeek `deepseek-r1`, or local Ollama).

### D. Neo4j Bolt Protocol
* **Connection**: Bolt URI `bolt://localhost:7687` using official `neo4j-driver`.
* **Execution**: Parameterized Cypher queries for Graph RAG traversals and entity visualizer.

---

## 4. Model Context Protocol (MCP) Tools

The MCP stdio server (`src/mcp/index.ts`) exposes **14 callable tools** that interact directly with the above services:

1. `devlogger_get_logs` $\rightarrow$ Lists historical daily logs with date & repo filters.
2. `devlogger_log_work` $\rightarrow$ Logs work directly from AI editor with auto-vectorization.
3. `devlogger_update_log` $\rightarrow$ Updates log content or tags.
4. `devlogger_delete_log` $\rightarrow$ Removes log and detaches Neo4j node.
5. `devlogger_search` $\rightarrow$ Semantic dense vector search across logs & notes.
6. `devlogger_ask_ai` $\rightarrow$ RAG query answering past architectural questions.
7. `devlogger_query_graph` $\rightarrow$ Direct Cypher graph traversal.
8. `devlogger_create_note` $\rightarrow$ Saves architectural note / RFC.
9. `devlogger_list_notes` $\rightarrow$ Lists architectural notes for a repo.
10. `devlogger_get_standup` $\rightarrow$ Generates formatted standup recap.
11. `devlogger_list_work_items` $\rightarrow$ Lists Azure DevOps / Jira tickets.
12. `devlogger_sync_ado` $\rightarrow$ Triggers live ADO ticket sync.
13. `devlogger_list_repos` $\rightarrow$ Lists tracked repositories.
14. `devlogger_get_stats` $\rightarrow$ Returns streak, velocity, and log counts.
