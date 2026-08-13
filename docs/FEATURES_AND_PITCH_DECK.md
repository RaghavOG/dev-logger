# 🚀 DevLogger — Feature Guide, User Manual & Pitch Deck

> **Your Personal Work Journal, RAG Knowledge Graph & Developer Brain.**
> Log daily work in seconds, automatically sync assigned issues and repos from GitHub/Azure DevOps, visualize your interconnected developer graph, and query your past engineering context months later with citation-backed AI.

---

# Table of Contents
1. [Part 1: Comprehensive Feature Matrix](#part-1-comprehensive-feature-matrix)
2. [Part 2: How to Use DevLogger (Step-by-Step User Guide)](#part-2-how-to-use-devlogger-step-by-step-user-guide)
3. [Part 3: The Investor & Product Pitch Deck (12 Slides)](#part-3-the-investor--product-pitch-deck)

---

# Part 1: Comprehensive Feature Matrix

```
                      ┌─────────────────────────────────┐
                      │      DevLogger Experience       │
                      └────────────────┬────────────────┘
                                       │
      ┌────────────────┬───────────────┼───────────────┬────────────────┐
      ▼                ▼               ▼               ▼                ▼
 ⏱️ Daily Log    📦 Repo Hub    🧠 Ask (RAG)    🕸️ Graph View    🔄 Auto-Sync
 - Fast logger   - Workspace    - Multi-LLM     - Neo4j 2D       - GitHub
 - Tag filter    - Notes/Docs   - Dual-retrieval- Live physics   - Azure DevOps
 - Streaks       - Work items   - Exact citations- Deep relations- OAuth tokens
```

### 1. ⏱️ Frictionless Daily Logging (`/`)
* **30-Second Log Flow**: Minimalist, distraction-free logging interface designed to capture daily progress before context is lost.
* **Smart Associations**: Pin any log entry to a specific date, repository, work item, ticket reference, or PR link.
* **Tagging System**: Add freeform tags (`#bug`, `#infra`, `#review`, `#refactor`) with instant inline filtering.
* **Streak Tracking & Nudges**: Built-in gamification that tracks your current and longest logging streaks with intelligent reminder banners.

### 2. 📦 Multi-Repo Workspaces (`/repos`)
* **Dedicated Repositories Hub**: Manage work across multiple disparate codebases in one consolidated interface.
* **3-in-1 Workspace**: Every repository features three dedicated tabs:
  1. **Logs**: Complete chronological history of everything you have ever implemented in that repo.
  2. **Work Items**: Bugs, user stories, and tasks with live status toggles (`OPEN`, `IN_PROGRESS`, `DONE`).
  3. **Notes**: Long-form markdown documentation, runbooks, architectural decisions, and repository gotchas.

### 3. 🎫 Work Items & PR / Ticket Tracking (`/work`)
* **Granular Types**: Classifies engineering tasks into `BUG`, `STORY`, and `TASK`.
* **Deep Context Storage**: Stores full issue bodies, ticket descriptions, iteration paths, area paths, and external references (`#102`, PR links, Jira/ADO refs).
* **Cross-Repo Board**: Unified "My Work" view consolidating tasks across all projects.

### 4. 🔄 1-Click Sync (GitHub & Azure DevOps)
* **Zero-Configuration Token Reuse**: Reuses the OAuth tokens from your sign-in session to import your assigned repositories and tickets in one click.
* **Azure DevOps (ADO) Integration**: Imports work item states, area paths, iteration paths, priorities, and descriptions. Includes PAT token fallback.
* **GitHub Sync**: Imports assigned issues and repositories directly into your personal workspace.

### 5. 🧠 "Ask" AI — Dual-Retrieval RAG Engine (`/ask`)
* **Conversational Memory**: Persistent multi-session chat threads stored in PostgreSQL.
* **Dual Retrieval Pipeline**:
  - **Semantic Vector Search**: Generates vector embeddings for logs, notes, and imported work item context, matching via cosine similarity.
  - **Structured Fact Extraction**: Aggregates structured SQL stats (repo activity, active tickets, dates) alongside vector matches.
* **Grounded Answers with Citations**: Responses strictly cite the exact log entries, notes, and work items used to generate the answer.
* **Multi-LLM Switcher**: Switch between models on the fly (e.g., `gpt-4o-mini`, `gpt-5-nano`, local models via LiteLLM/OpenAI-compatible gateways).

### 6. 🕸️ Interactive Knowledge Graph (`/graph`)
* **Neo4j Force-Directed 2D Graph**: Visualizes your entire developer footprint:
  $$\text{Developer} \longrightarrow \text{Repo} \longrightarrow \text{WorkItem} \longrightarrow \text{LogEntry} \longrightarrow \text{Note} \longrightarrow \text{Tag}$$
* **Interactive Physics**: Zoom, pan, drag nodes, inspect relationships, and discover non-obvious links between bugs and projects.
* **Graceful Degradation**: If Neo4j is offline, the application seamlessly operates using PostgreSQL without interruptions.

### 7. 📋 Standup Assistant & Weekly Recap (`/standup`)
* **Automated Standup Generator**: One-click generation of your daily standup notes:
  - *What I did yesterday*
  - *What I'm doing today*
  - *Blockers / In-progress tasks*
* **Weekly Performance Recap**: Computes weekly throughput, repos touched, and total contributions for appraisals.

### 8. 🔍 Semantic Search & Data Portability (`/search`, `/settings`)
* **Real-time Hybrid Search**: Search instantly across all notes, log entries, and tickets simultaneously.
* **Full Data Ownership**: Export your complete historical work journal to structured **JSON** or clean **Markdown** at any time.

---

# Part 2: How to Use DevLogger (Step-by-Step User Guide)

```
                       Daily Lifecycle with DevLogger
 ┌──────────────────────┐    ┌──────────────────────┐    ┌──────────────────────┐
 │    Morning (9 AM)    │    │    Evening (6 PM)    │    │    Weekend / Review  │
 │  - Open /standup     │    │  - Open / (Today)    │    │  - Open /ask         │
 │  - Click "Generate"  │───▶│  - Write 2-3 logs    │───▶│  - Query past work   │
 │  - Copy to Slack/Meet│    │  - Link PR / WorkItem│    │  - Explore /graph    │
 └──────────────────────┘    └──────────────────────┘    └──────────────────────┘
```

### Scenario 1: Logging Your Daily Work (Under 30 seconds)
1. Navigate to the **Today** page (`http://localhost:3000/`).
2. Type a short description of what you completed (e.g., *"Optimized SQL query on orders table and merged PR #48"*).
3. Select the relevant **Repository** from the dropdown.
4. (Optional) Associate it with a **Work Item** or paste your PR URL.
5. Add relevant tags (e.g., `#perf`, `#db`, `#pr`) and hit **Enter** or click **Log**.

### Scenario 2: Instant Standup Generation
1. In the morning, navigate to **Standup** (`/standup`).
2. DevLogger automatically aggregates your previous day's log entries, active work items, and in-flight tasks.
3. Click **Copy Standup** and paste directly into Slack, Teams, or read it during your daily meeting.

### Scenario 3: Recalling Past Solutions ("Did I ever fix this?")
1. Navigate to **Ask** (`/ask`).
2. Start a new chat and ask questions like:
   - *"How did we configure Redis timeouts in the auth service back in May?"*
   - *"List all the bugs I resolved across all repos last month."*
   - *"Summarize my key contributions for Q2 performance review."*
3. The AI answers grounded exclusively in your own history and provides clickable source citations.

### Scenario 4: Auto-Syncing Assigned Tickets
1. Go to **Settings** (`/settings`) or click **Sync Now**.
2. DevLogger connects to GitHub / Azure DevOps using your active credentials.
3. Your assigned tickets, bugs, user stories, and repositories are imported with full descriptions.

---

# Part 3: The Investor & Product Pitch Deck

---

### Slide 1: Title & Vision
## **DevLogger: The Intelligence Layer for Developer Work**
**"Never lose context, forget a bug fix, or struggle with appraisals again."**
* Personal work journal + automated source sync + Neo4j knowledge graph + RAG AI assistant.
* *Presenter: Raghav Singla*

---

### Slide 2: The Problem
## **The Developer Amnesia Dilemma**
* **Context Fragmentation**: Modern engineers juggle 5–15 repositories, Jira boards, GitHub PRs, and Azure DevOps backlogs simultaneously.
* **Lost Knowledge**: 6 months after fixing an obscure distributed systems bug, the reasoning, code gotchas, and solutions are completely lost to memory.
* **Administrative Burden**: Daily standups, weekly updates, and quarterly performance appraisals require hours of manual archaeological digging through Git logs and closed tickets.

---

### Slide 3: The Solution
## **DevLogger: Your Second Brain for Codebases**
* **Instant Capture**: Log work in under 30 seconds with automatic repository & ticket associations.
* **1-Click Sync**: Direct OAuth integration with GitHub & Azure DevOps pulls assigned issues and repositories.
* **Knowledge Graph Visualization**: Maps relationships between Developer $\rightarrow$ Repos $\rightarrow$ Work Items $\rightarrow$ Logs $\rightarrow$ Notes.
* **Contextual RAG Chat**: Ask conversational questions and get precise, citation-backed answers from your personal work history.

---

### Slide 4: Key Features & Product Demo
## **Engineered for High-Performing Developers**
| Feature | User Experience | Impact |
| :--- | :--- | :--- |
| **Today Hub** | 30-second friction-free logging with streak counter | Builds consistent logging habits |
| **Ask RAG** | Multi-LLM chat grounded in personal logs & notes | Eliminates duplicate debugging |
| **Sync Engine** | Automated ingestion from GitHub & Azure DevOps | Zero manual ticket entry |
| **Graph View** | Interactive Neo4j force-directed relationship graph | Visualizes engineering footprint |
| **Standup Bot** | Automated generation of daily standup bullets | Saves 15 mins every morning |

---

### Slide 5: The Technical Moat
## **Hybrid Architecture: PostgreSQL + Neo4j + Vector Search**
```
  ┌─────────────────────────────────────────────────────────────┐
  │                    DevLogger Data Layer                     │
  └───────────────┬─────────────────────────────┬───────────────┘
                  │                             │
                  ▼                             ▼
   PostgreSQL (Source of Truth)         Neo4j Graph (Knowledge)
   - ACID User Accounts                 - Node Relations
   - Logs & Notes Storage               - Developer Footprint
   - Dense Embeddings (Float Vectors)   - Idempotent MERGE sync
                  │                             │
                  └──────────────┬──────────────┘
                                 │
                                 ▼
                     Multi-LLM Dual Retrieval
                     (Structured SQL + Semantic Cosine)
```
* **PostgreSQL + Prisma**: Rock-solid relational storage and dense embeddings per row.
* **Neo4j Best-Effort Mirroring**: Zero latency penalty on writes; graceful degradation if graph database is unavailable.
* **Multi-LLM Gateway**: OpenAI, LiteLLM, and open-source models supported out of the box.

---

### Slide 6: Target Audience & User Personas
## **Who Needs DevLogger?**
1. **Software Engineers & Tech Leads**: Need fast personal logging, runbook documentation, and automated standup prep.
2. **Consultants & Multi-Repo Contractors**: Juggling distinct client repositories who need isolated context tracking and time documentation.
3. **Engineering Managers**: Want accurate self-appraisal data, contribution recaps, and knowledge retention across team transitions.

---

### Slide 7: Value Proposition & ROI
## **Quantifiable Return on Investment**
* ⏱️ **45+ Hours Saved / Year**: Automated standup creation and appraisal summary generation.
* 🧠 **Zero Knowledge Re-learning**: Instant recall of past bug fixes and architectural quirks saves days of duplicate debugging.
* 📈 **Better Career Appraisals**: Backed by exhaustive, timestamped metrics and contribution recaps.

---

### Slide 8: Market Opportunity
## **The Developer Productivity Tooling Boom**
* **Global Developer Population**: 28.7M+ developers worldwide, projected to reach 45M by 2030.
* **TAM (Total Addressable Market)**: $24B+ Developer Tooling & Productivity Market.
* **The Shift to AI-Powered Personal Knowledge**: Growing demand for "second brain" tools specialized for technical workflows (beyond generic notes like Notion/Obsidian).

---

### Slide 9: Competitive Landscape
## **Why DevLogger Wins**

| Feature | DevLogger | Jira / ADO | Notion / Obsidian | GitHub Alone |
| :--- | :---: | :---: | :---: | :---: |
| **Personal Work Log** | ✅ Built-in | ❌ Clunky | ⚠️ Manual | ❌ Commits only |
| **Multi-Repo Context** | ✅ Native | ❌ Siloed | ⚠️ Requires setup| ❌ Per-repo |
| **Interactive Graph** | ✅ Neo4j | ❌ No | ⚠️ Plugin only | ❌ No |
| **RAG AI with Citations**| ✅ Multi-LLM| ❌ No | ⚠️ Expensive | ❌ Copilot code only |
| **1-Click Issue Sync** | ✅ GitHub+ADO| ⚠️ Source only | ❌ No | ⚠️ GitHub only |
| **Auto Standup Gen** | ✅ Instant | ❌ No | ❌ No | ❌ No |

---

### Slide 10: Business Model & Monetization
## **Freemium & Team Enterprise Expansion**
* **Free Tier (Open Source / Individual)**:
  - Personal local Docker deployment, unlimited logging, personal GitHub/ADO sync, local Neo4j graph.
* **Pro Developer ($8 / month)**:
  - Cloud-hosted sync, managed vector storage, premium LLM endpoints, automated weekly email recaps.
* **Team / Enterprise ($18 / seat / month)**:
  - Team-wide knowledge sharing, cross-developer graph discovery, organizational search, SSO & RBAC.

---

### Slide 11: Product Roadmap
## **Future Horizon & Growth Vectors**
* **Q1 (Current)**: Core logging, RAG query engine, Neo4j graph, GitHub & ADO sync, Docker Compose deployment.
* **Q2 (Upcoming)**: Automated PR & commit ingestion, Slack/Discord standup bot integration, Streaming AI responses.
* **Q3 (Expansion)**: Chrome extension for 1-click ticket logging, Team knowledge graphs, IDE plugins (VS Code / JetBrains).

---

### Slide 12: Summary & Call to Action
## **Transforming How Developers Track & Remember Work**
* **Fully functional full-stack application built with Next.js 16, TypeScript, PostgreSQL, and Neo4j.**
* **Run in 1 command:**
  ```bash
  ./dev.sh start
  ```
* **Explore live on [http://localhost:3000](http://localhost:3000)**
