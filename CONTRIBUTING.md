# Contributing to DevLogger

This guide gets you from a fresh clone to a running local app. DevLogger is a
Next.js app backed by PostgreSQL; Neo4j and an LLM are optional.

For architecture and design rationale, see [`docs/README.md`](./docs/README.md).

---

## Prerequisites

| Tool | Version | Notes |
| --- | --- | --- |
| **Node.js** | 20.x or later | Required by Next.js 16 |
| **npm** | 9+ | Ships with Node |
| **PostgreSQL** | 14+ | Required — any local or cloud instance |
| **Git** | any recent | To clone the repo |

Optional (features degrade gracefully without them):

- **Neo4j** — knowledge graph visualization
- **OpenAI-compatible LLM** — embeddings + Ask (RAG) chat
- **GitHub or Microsoft OAuth app** — sign-in and auto-import
- **Azure DevOps org + PAT or Entra OAuth** — ADO sync and My Work board

---

## Quick start (minimal)

If you only want the UI and daily logging with a local database:

```bash
git clone <repo-url> dev-logger
cd dev-logger
npm install
cp .env.example .env
```

Edit `.env` — at minimum set:

```env
DATABASE_URL="postgresql://pg:pgpass@localhost:5432/devlogger"
AUTH_SECRET="<run: npx auth secret>"
AUTH_GITHUB_ID="<your-github-oauth-app-id>"
AUTH_GITHUB_SECRET="<your-github-oauth-app-secret>"
```

Start Postgres, apply the schema, run the app:

```bash
# See "PostgreSQL" below if you need a local database
npm run db:push          # fastest way to create tables locally
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) → sign in → start on **Today**.

---

## Step-by-step setup

### 1. Clone and install

```bash
git clone <repo-url> dev-logger
cd dev-logger
npm install
```

`postinstall` runs `prisma generate` automatically and creates the Prisma client
at `src/generated/prisma/`.

### 2. Configure environment

```bash
cp .env.example .env
```

All env vars are validated in `src/lib/env.ts`. **Important:** leave optional
vars **unset** rather than empty strings — `AUTH_GITHUB_ID=""` can fail Zod
validation at build time.

#### Required

| Variable | How to get it |
| --- | --- |
| `DATABASE_URL` | Postgres connection string (see below) |
| `AUTH_SECRET` | Run `npx auth secret` and paste the output |
| At least one auth provider | GitHub **or** Microsoft Entra ID (see below) |

#### Recommended for Azure DevOps users

| Variable | Purpose |
| --- | --- |
| `AUTH_MICROSOFT_ENTRA_ID_ID` | Entra app client id |
| `AUTH_MICROSOFT_ENTRA_ID_SECRET` | Entra app client secret |
| `AUTH_MICROSOFT_ENTRA_ID_ISSUER` | `https://login.microsoftonline.com/<tenant-id>/v2.0` |
| `AZURE_DEVOPS_ORG` | Your org slug, e.g. `BFHL` (from `dev.azure.com/BFHL`) |
| `AZURE_DEVOPS_PAT` | Optional fallback if OAuth sync fails |

#### Optional integrations

| Variable | Enables |
| --- | --- |
| `NEO4J_URI`, `NEO4J_USERNAME`, `NEO4J_PASSWORD` | Graph page |
| `OPENAI_API_KEY` + `OPENAI_CHAT_MODEL` | Ask (RAG) + embeddings |
| `OPENAI_BASE_URL` + `LITELLM_API_KEY` | LiteLLM / corporate AI gateway |
| `LLM_*` aliases | Same as enterprise AI env naming (see `.env.example`) |

Check what's configured at runtime: **Settings** page or `GET /api/health`.

### 3. PostgreSQL

DevLogger needs a reachable Postgres database before you run migrations.

**Option A — Docker (local, one command)**

```bash
docker run -d --name devlogger-pg \
  -e POSTGRES_USER=pg \
  -e POSTGRES_PASSWORD=pgpass \
  -e POSTGRES_DB=devlogger \
  -p 5432:5432 \
  postgres:16
```

Use in `.env`:

```env
DATABASE_URL="postgresql://pg:pgpass@localhost:5432/devlogger"
```

**Option B — Cloud (Neon, Supabase, etc.)**

Create a project, copy the connection string into `DATABASE_URL`.

**Option C — Existing local Postgres**

Create a database and user, then set `DATABASE_URL` accordingly.

### 4. Database schema

Pick one:

```bash
# Recommended for first-time local setup (no migration history required)
npm run db:push

# Or, if the repo has migration files checked in
npm run db:migrate
```

Both commands read `DATABASE_URL` from `.env` via `prisma.config.ts`.

To reset locally (destructive):

```bash
npx prisma db push --force-reset
```

### 5. Authentication

You need **at least one** OAuth provider so you can sign in.

#### GitHub OAuth app

1. GitHub → **Settings → Developer settings → OAuth apps → New OAuth app**
2. Homepage URL: `http://localhost:3000`
3. Callback URL: `http://localhost:3000/api/auth/callback/github`
4. Copy Client ID and Client Secret into `.env`:
   - `AUTH_GITHUB_ID`
   - `AUTH_GITHUB_SECRET`

The app requests `repo` scope at sign-in so sync can import your repositories.

#### Microsoft Entra ID (for Azure DevOps)

1. Azure Portal → **App registrations → New registration**
2. Redirect URI (Web): `http://localhost:3000/api/auth/callback/microsoft-entra-id`
3. Create a **client secret** under Certificates & secrets
4. For ADO sync: **API permissions → Azure DevOps → user_impersonation** (delegated) → Grant admin consent
5. Set in `.env`:
   - `AUTH_MICROSOFT_ENTRA_ID_ID` — Application (client) ID
   - `AUTH_MICROSOFT_ENTRA_ID_SECRET` — client secret value
   - `AUTH_MICROSOFT_ENTRA_ID_ISSUER` — `https://login.microsoftonline.com/<tenant-id>/v2.0`
   - `AZURE_DEVOPS_ORG` — org slug from your ADO URL

**PAT fallback:** if you cannot set up Entra OAuth yet, set `AZURE_DEVOPS_PAT`
with a Personal Access Token (Work Items Read, Code Read). Sync will use Basic
auth instead of OAuth.

### 6. Optional: Neo4j

```bash
# Example: Neo4j Aura free tier or local
NEO4J_URI="neo4j+s://xxxx.databases.neo4j.io"
NEO4J_USERNAME="neo4j"
NEO4J_PASSWORD="your-password"
```

Without Neo4j, logging and Ask still work; the **Graph** page shows a setup hint.

### 7. Optional: LLM (Ask + embeddings)

Minimal OpenAI setup:

```env
OPENAI_API_KEY="sk-..."
OPENAI_CHAT_MODEL="gpt-4o-mini"
OPENAI_EMBEDDING_MODEL="text-embedding-3-small"
```

Corporate LiteLLM gateway:

```env
OPENAI_API_KEY="<litellm-key>"
OPENAI_BASE_URL="https://your-gateway.example.com"
OPENAI_CHAT_MODEL="gpt-4o-mini"
OPENAI_EMBEDDING_MODEL="text-embedding-3-large"
```

Without an LLM key, **logging, repos, and My Work** work; **Ask** returns an
error when generating answers (keyword search still works for `/search`).

### 8. Run the dev server

```bash
npm run dev
```

App URL: [http://localhost:3000](http://localhost:3000)

Production build locally:

```bash
npm run build
npm run start
```

---

## Verify your setup

| Check | How |
| --- | --- |
| Postgres | `npm run dev` starts without DB connection errors |
| Auth | Visit `/signin` — at least one provider button appears |
| Sign in | Redirects to `/` (Today page) after login |
| Health | Check **Settings** in the UI for integration status |
| ADO sync | **Settings → Sync ADO** or **Repos → Sync from ADO** |
| My Work | `/work` shows your assigned work items after sync |
| Ask | `/ask` — needs LLM configured |

---

## npm scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start Next.js dev server (hot reload) |
| `npm run build` | Production build |
| `npm run start` | Run production build |
| `npm run lint` | ESLint |
| `npm run db:push` | Push Prisma schema to DB (good for local dev) |
| `npm run db:migrate` | Create/apply migrations in dev |
| `npm run db:deploy` | Apply migrations in production/CI |

Type-check without emitting files:

```bash
npx tsc --noEmit
```

---

## Project layout (where to change things)

```
dev-logger/
  prisma/schema.prisma     # Database models
  src/
    app/                   # Pages + API routes (keep thin)
    components/            # React UI
    server/services/       # Business logic — add features here
    lib/                   # Prisma, Neo4j, AI client, env, ADO client
    types/api.ts           # Shared API DTOs
  docs/                    # Architecture & feature docs
```

**Convention:** API routes validate input and call services. Services talk to
Postgres; Neo4j and embedding calls are best-effort (failures must not block
writes).

---

## Common issues

### Build fails on empty auth env vars

**Symptom:** Zod error for `AUTH_*` fields during `npm run build`.

**Fix:** Remove unused keys from `.env` or fill them with real values. Do not
leave `AUTH_GITHUB_SECRET=""`.

### `prisma generate` / client not found

**Fix:**

```bash
npm install
npx prisma generate
```

### Cannot connect to Postgres

**Symptom:** `Can't reach database server` on startup or migrate.

**Fix:** Confirm Postgres is running, port 5432 is open, and `DATABASE_URL`
matches your user/password/database name.

### Sign-in redirect loop or 401 on API routes

**Fix:** Ensure `AUTH_SECRET` is set. Callback URLs in OAuth apps must match
exactly (`http://localhost:3000/api/auth/callback/...`).

### Azure DevOps sync returns an error

**Checks:**

1. `AZURE_DEVOPS_ORG` is set (org slug only, not full URL)
2. Signed in with Microsoft **or** `AZURE_DEVOPS_PAT` is set
3. Entra app has Azure DevOps `user_impersonation` permission (for OAuth)
4. PAT has **Work Items (Read)** and **Code (Read)** scopes (for PAT fallback)

### Ask returns "LLM not configured"

**Fix:** Set `OPENAI_API_KEY` (or `LITELLM_API_KEY` / `LLM_API_KEY` with
matching base URL). Check **Settings** for integration status.

### Schema out of date after pulling main

**Fix:**

```bash
npm run db:push
# or
npm run db:migrate
```

---

## Making changes

1. Create a branch from `main`.
2. Make focused changes — services for logic, components for UI.
3. Run before opening a PR:
   ```bash
   npx tsc --noEmit
   npm run lint
   npm run build   # if you touched env-sensitive code
   ```
4. If you changed `prisma/schema.prisma`, run `npm run db:push` locally and
   note the schema change in your PR description.

We do not require tests yet, but add them when they cover real behavior.

---

## Further reading

| Doc | Topic |
| --- | --- |
| [docs/02-architecture.md](./docs/02-architecture.md) | Layers and request flow |
| [docs/05-auth.md](./docs/05-auth.md) | Auth.js details |
| [docs/06-sync.md](./docs/06-sync.md) | GitHub / ADO import |
| [docs/09-deployment.md](./docs/09-deployment.md) | Vercel deployment |
| [docs/phases/phase-08-azure-devops.md](./docs/phases/phase-08-azure-devops.md) | ADO features |
| [docs/phases/phase-07-whats-left-and-next.md](./docs/phases/phase-07-whats-left-and-next.md) | Roadmap & known gaps |

---

## Getting help

If you're stuck:

1. Check **Settings** in the app for integration status.
2. Read the relevant doc in `docs/`.
3. Open an issue with your OS, Node version, and the error message (redact secrets).
