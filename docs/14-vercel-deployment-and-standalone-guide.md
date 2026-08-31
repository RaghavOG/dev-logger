# DevLogger: Standalone Setup (No Azure DevOps) & Vercel Deployment Guide

This guide covers everything required to run **DevLogger** without Azure DevOps (ADO) and deploy it to **Vercel** serverless infrastructure.

---

## 1. Running DevLogger Standalone (Without Azure DevOps)

DevLogger is architected with modular provider adapters and feature detection. Disabling Azure DevOps requires **no code changes or deletions**.

### A. Environment Configuration
Simply omit or leave blank all Azure DevOps and Microsoft Entra ID environment variables:

```env
# Disable Azure DevOps & Microsoft Entra ID (Omit or comment out)
# AZURE_DEVOPS_ORG=""
# AZURE_DEVOPS_PAT=""
# AUTH_MICROSOFT_ENTRA_ID_ID=""
# AUTH_MICROSOFT_ENTRA_ID_SECRET=""
# AUTH_MICROSOFT_ENTRA_ID_ISSUER=""
```

### B. Authentication Choices Without ADO

1. **Local Developer / Super Admin Login (Default & Always Active)**:
   - Click **"Sign in as Local Developer"** on `/signin`.
   - Automatically provisions a `SUPER_ADMIN` user with full access to logging, notes, team dashboard, analytics, and admin settings.

2. **GitHub OAuth (Optional for Multi-User / Production)**:
   - Go to **GitHub Settings &rarr; Developer Settings &rarr; OAuth Apps**.
   - Create a new OAuth application:
     - **Homepage URL**: `https://<your-vercel-domain>.vercel.app`
     - **Authorization Callback URL**: `https://<your-vercel-domain>.vercel.app/api/auth/callback/github`
   - Set in your environment:
     ```env
     AUTH_GITHUB_ID="<your_github_client_id>"
     AUTH_GITHUB_SECRET="<your_github_client_secret>"
     ```

### C. Repositories and Work Items Without ADO
- **Manual Work Tracking**: Developers can log custom work items and tag entries directly via `/work` and `/today`.
- **GitHub Repositories**: Link GitHub repositories and auto-sync pull requests and commits without ADO.

---

## 2. Serverless Cloud Infrastructure Setup (for Vercel)

Vercel functions are stateless and cannot host local Docker containers. You will need external managed services:

### A. Managed PostgreSQL Database (Neon or Supabase)

1. Create a serverless PostgreSQL database on **[Neon.tech](https://neon.tech)** (recommended) or **[Supabase](https://supabase.com)**.
2. In your database SQL editor, ensure the `pgvector` extension is active:
   ```sql
   CREATE EXTENSION IF NOT EXISTS vector;
   ```
3. Copy your pooled connection string (e.g. `postgresql://user:pass@ep-xyz-pooler.region.aws.neon.tech/devlogger?sslmode=require`).

4. Push the schema from your local machine to the cloud database:
   ```bash
   DATABASE_URL="postgresql://user:pass@ep-xyz-pooler.region.aws.neon.tech/devlogger?sslmode=require" npm run db:push
   ```

### B. Managed Neo4j Graph Database (Optional)

1. **Free Tier AuraDB**:
   - Create a free instance on **[Neo4j AuraDB](https://neo4j.com/cloud/platform/aura-graph-database/)**.
   - Note the Bolt URI: `neo4j+s://<instance-id>.databases.neo4j.io`, username: `neo4j`, and password.
2. **Skipping Neo4j entirely**:
   - If you do not configure Neo4j variables, DevLogger gracefully disables graph sync without throwing errors; `/graph` will show a setup hint.

### C. OpenAI API Key
- Ensure `OPENAI_API_KEY` is provided for vector embeddings and AI conversational search (`/ask`).

---

## 3. Step-by-Step Vercel Deployment

### Step 1: Import to Vercel
1. Push your code to your GitHub / GitLab repository.
2. Open the [Vercel Dashboard](https://vercel.com/dashboard) and click **"Add New" &rarr; "Project"**.
3. Select your repository.

### Step 2: Configure Environment Variables in Vercel
In the **Environment Variables** section of the Vercel import page (or Project Settings &rarr; Environment Variables), add:

| Environment Variable | Value / Description | Required |
| :--- | :--- | :--- |
| `DATABASE_URL` | Cloud Postgres connection string with `?sslmode=require` | **Yes** |
| `AUTH_SECRET` | 32-byte secret (generate with `openssl rand -base64 32`) | **Yes** |
| `AUTH_TRUST_HOST` | `true` (enables Auth.js dynamic host detection) | **Yes** |
| `OPENAI_API_KEY` | `sk-proj-...` | **Yes** (for AI features) |
| `OPENAI_CHAT_MODEL` | `gpt-4o-mini` | Optional (default `gpt-4o-mini`) |
| `OPENAI_EMBEDDING_MODEL` | `text-embedding-3-small` | Optional (default `text-embedding-3-small`) |
| `AUTH_GITHUB_ID` | GitHub OAuth Client ID | Optional |
| `AUTH_GITHUB_SECRET` | GitHub OAuth Client Secret | Optional |
| `NEO4J_URI` | `neo4j+s://xxxx.databases.neo4j.io` | Optional |
| `NEO4J_USERNAME` | `neo4j` | Optional |
| `NEO4J_PASSWORD` | `<your-auradb-password>` | Optional |

### Step 3: Deploy & Verify
1. Click **Deploy**.
2. DevLogger's `package.json` automatically executes `postinstall: prisma generate` during build.
3. Once deployed, open your Vercel production URL:
   - Navigate to `/signin` and sign in.
   - Test logging an entry on `/today`.
   - Check `/stats` and `/dashboard` for real-time aggregation.

---

## 4. MCP Server & Local IDE Integration

The Model Context Protocol (MCP) server runs on the developer's local machine inside Cursor, Claude Desktop, or VS Code.

To connect your local IDE MCP client to the Vercel-deployed backend:

1. Generate an API Key in DevLogger under **Settings &rarr; API Keys** (e.g. `dl_live_...`).
2. Add the configuration to your Cursor or Claude Desktop config (`claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "devlogger": {
      "command": "npx",
      "args": ["-y", "tsx", "src/mcp/index.ts"],
      "cwd": "/path/to/dev-logger",
      "env": {
        "DEVLOGGER_API_URL": "https://<your-vercel-domain>.vercel.app/api",
        "DEVLOGGER_API_KEY": "dl_live_your_generated_api_key_here"
      }
    }
  }
}
```
