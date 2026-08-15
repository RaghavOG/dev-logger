# Neo4j Knowledge Graph Architecture & Visualizer

This document explains the role and utility of the Knowledge Graph (`/graph`, Neo4j), how it models developer activity, and how it is consumed by AI agents and developers.

---

## 1. Is the Knowledge Graph Just for Visual Representation?

**No.** While the `/graph` 2D interactive visualizer provides visual exploration, the Neo4j graph serves two critical system functions:

1. **Relational Topology & Multi-Hop Querying**:
   - PostgreSQL is row/document oriented. Answering questions like *"Show all pull requests, tickets, and developer notes connected to the auth-service repo that share the `#jwt-timeout` tag"* requires complex multi-table joins.
   - Neo4j answers this in single-hop Cypher queries across developer nodes, repos, work items, and tags.

2. **MCP Tool for AI IDEs**:
   - The MCP tool `devlogger_get_knowledge_graph` lets Cursor, Claude Desktop, and VS Code retrieve the structural relationship graph directly without running SQL queries.

---

## 2. Graph Schema & Relationships

All nodes are scoped by `userId` to ensure strict tenant isolation:

```
  (:Developer) ──[:OWNS]──► (:Repo)
       │                       ▲
       ├──[:LOGGED]──► (:LogEntry) ──[:IN_REPO]──┤
       │                    │                    │
       │                    └──[:ABOUT]──► (:WorkItem) ──[:BELONGS_TO]──┘
       │                                     ▲
       ├──[:WORKS_ON]────────────────────────┘
       │
       └──[:WROTE]──► (:Note) ──[:DOCUMENTS]──► (:Repo)
                         │
                         └──[:TAGGED]──► (:Tag) ◄──[:TAGGED]── (:LogEntry)
```

---

## 3. Real-Time Graph Synchronization

Whenever a user acts in DevLogger:
- **New Log Entry** -> `syncLogEntry(entry)` creates `(:LogEntry)` node and edges `(:Developer)-[:LOGGED]->(:LogEntry)` and `(:LogEntry)-[:IN_REPO]->(:Repo)`.
- **Azure DevOps / GitHub Sync** -> `syncWorkItem(item)` creates `(:WorkItem)` node and edge `(:WorkItem)-[:BELONGS_TO]->(:Repo)`.
- **Architectural Note** -> `syncNote(note)` creates `(:Note)` node and links to `(:Repo)`.
- **Hashtags (`#redis`, `#auth`)** -> `syncTags()` creates `(:Tag)` nodes and connects entries with `[:TAGGED]`.

---

## 4. Querying the Graph via API

- `GET /api/graph`: Returns `{ nodes: GraphNode[], links: GraphLink[] }` for interactive force-directed graph rendering.
- Resilient Fallback: If Neo4j is offline or unconfigured, the application runs on PostgreSQL without failing.
