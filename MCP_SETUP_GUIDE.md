# 🤖 DevLogger Model Context Protocol (MCP) Server

Connect **DevLogger's engineering memory and knowledge graph** directly to your favorite AI IDEs and assistants:
- **Cursor**
- **VS Code** (Claude Code / Continue / Cline)
- **Claude Desktop**
- **Antigravity**

---

## 🛠️ What AI Agents Can Do via MCP (14 Tools)
1. **`devlogger_get_logs`**: Retrieve past daily work logs, recent bug fixes, merged PRs, and decisions.
2. **`devlogger_search`**: Semantic dense vector & keyword search across all logs, notes, and tickets with cosine similarity scores.
3. **`devlogger_ask_ai`**: Ask DevLogger's citation-backed RAG engine natural language questions grounded in your work history.
4. **`devlogger_query_ticket`**: Look up full context for an Azure DevOps or GitHub story by ID or keyword (e.g. `#10492`) with linked logs.
5. **`devlogger_get_knowledge_graph`**: Retrieve full 2D Neo4j knowledge graph nodes, repos, tags, and relations.
6. **`devlogger_log_work`**: Instruct your AI to automatically log work or record notes into DevLogger as you code.
7. **`devlogger_update_log`**: Update existing log entries and re-sync graph.
8. **`devlogger_delete_log`**: Delete a log entry and remove from graph.
9. **`devlogger_create_note`**: Save an architectural markdown note, RFC, or runbook linked to a repository.
10. **`devlogger_list_notes`**: List architectural documents and runbooks.
11. **`devlogger_get_standup`**: Generate an instant daily standup recap based on historical context.
12. **`devlogger_sync_ado`**: Trigger automated sync of assigned Azure DevOps tickets.
13. **`devlogger_list_repos`**: List all tracked repositories and active work items.
14. **`devlogger_get_stats`**: Retrieve streak velocity and active days.

---

## 🚀 Production-Ready Configuration (Zero Secrets Exposed)

DevLogger automatically loads `.env.local` and `.env` in the background with `dotenv`. **No database connection strings are ever placed in your IDE configuration files.**

### 1. Cursor IDE Setup
Add the following to `.cursor/mcp.json` in your project or `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "devlogger": {
      "command": "npx",
      "args": ["-y", "tsx", "src/mcp/index.ts"],
      "cwd": "/path/to/dev-logger",
      "env": {
        "DEVLOGGER_API_KEY": "dl_live_your_api_key_here"
      }
    }
  }
}
```

### 2. Claude Desktop Setup
Add to `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS):

```json
{
  "mcpServers": {
    "devlogger": {
      "command": "npx",
      "args": ["-y", "tsx", "/path/to/dev-logger/src/mcp/index.ts"],
      "env": {
        "DEVLOGGER_API_KEY": "dl_live_your_api_key_here"
      }
    }
  }
}
```

### 3. Remote / Production API Deployment (Company-wide DevLogger)
If connecting to a deployed DevLogger instance:

```json
{
  "mcpServers": {
    "devlogger": {
      "command": "npx",
      "args": ["-y", "tsx", "src/mcp/index.ts"],
      "env": {
        "DEVLOGGER_URL": "https://devlogger.yourcompany.com",
        "DEVLOGGER_API_KEY": "dl_live_your_api_key"
      }
    }
  }
}
```

### 4. Running Standalone for Testing
You can run the MCP server over standard I/O anytime:

```bash
npm run mcp
```
