# Authentication

Auth.js v5 (`next-auth@beta`) with the Prisma adapter. Config lives in
`src/auth.ts`; the catch-all handler is `app/api/auth/[...nextauth]/route.ts`.

## Providers

Both providers are **conditionally registered** — the app boots with zero,
one, or both configured, and the sign-in page renders a button per available
provider (or an explanatory message if none):

| Provider | Env vars | Extra scopes requested |
| --- | --- | --- |
| GitHub | `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` | `repo` — lets the sync feature list your repositories and assigned issues |
| Microsoft Entra ID | `AUTH_MICROSOFT_ENTRA_ID_ID`, `_SECRET`, `_ISSUER` | `offline_access` (refresh token) + `499b84ac-…/user_impersonation` (Azure DevOps) — the ADO scope is only added when `AZURE_DEVOPS_ORG` is set |

`499b84ac-1321-427f-aa17-267ca6975798` is Microsoft's fixed, documented
resource id for Azure DevOps. Requesting `{that-id}/user_impersonation`
makes the access token usable against `dev.azure.com` APIs.

## Session strategy: JWT (not database sessions)

`session: { strategy: "jwt" }` even though the Prisma adapter is present.

Why:

1. **Serverless-friendly** — no session-row read on every request in a
   Vercel lambda.
2. **Avoids the Edge problem** — database sessions + middleware would pull
   Prisma into the Edge runtime. With JWT we don't need middleware at all.
3. The adapter still persists `User` and `Account` rows (we need `Account`
   for the OAuth tokens), it just skips session rows.

The `jwt`/`session` callbacks copy the user id into the token and then into
`session.user.id` (typed via module augmentation in
`src/types/next-auth.d.ts`), which is the sole identity input for every
service call.

## Route protection

- **Pages**: the `(app)/layout.tsx` server layout calls `auth()` and
  redirects to `/signin` when there is no session. No client-side flicker,
  no middleware.
- **APIs**: every handler starts with `requireUserId()`
  (`server/auth-helpers.ts`), which throws `UnauthorizedError` → mapped to
  a 401 by `withErrorHandling`.

## Token capture and refresh

The Prisma adapter stores each provider's `access_token`, `refresh_token`,
and `expires_at` on the `Account` row at sign-in. The sync feature
(`server/services/sync/token.ts`) reads them:

- **GitHub** tokens don't expire — used as-is.
- **Entra ID** tokens expire in ~1 hour. When expired (with a 60s safety
  margin), the stored refresh token is exchanged at
  `{issuer-without-/v2.0}/oauth2/v2.0/token` and the Account row is updated
  with the new token pair. If refresh fails, the sync reports an error
  telling the user to sign out/in again.

## Graph side-effect

`events.signIn` upserts the `(:Developer)` node in Neo4j so the knowledge
graph always has the user's node with their current display name.
