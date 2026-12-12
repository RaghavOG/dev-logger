import { redirect } from "next/navigation";
import { auth, isDevCredentialsEnabled, isMicrosoftConfigured, isGithubConfigured, signIn } from "@/auth";
import { env } from "@/lib/env";

export const metadata = {
  title: "Sign In — DevLogger",
  description: "Sign in to DevLogger with Corporate SSO, GitHub, or Developer Access.",
};

export default async function SignInPage() {
  const session = await auth();
  if (session?.user) redirect("/");

  return (
    <main className="flex min-h-screen flex-1 items-center justify-center p-6 animate-fade-up">
      <div className="card w-full max-w-md p-8 border border-border-soft bg-surface shadow-2xl space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="glow mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-accent to-accent-2 text-xl font-bold text-white shadow-lg">
            DL
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Dev<span className="text-gradient">Logger</span>
          </h1>
          <p className="text-xs text-muted max-w-xs mx-auto">
            Enterprise Engineering Intelligence Platform &amp; Collective Memory Hub
          </p>
        </div>

        {/* Integration Status Badges */}
        <div className="flex flex-wrap items-center justify-center gap-2 p-2.5 rounded-xl border border-border-soft bg-surface-2/40 text-[11px] font-mono">
          <span className="flex items-center gap-1.5 text-foreground">
            <span className="h-2 w-2 rounded-full bg-emerald-400"></span>
            PostgreSQL + pgvector
          </span>
          <span className="text-muted">•</span>
          <span className="flex items-center gap-1.5 text-foreground">
            <span className="h-2 w-2 rounded-full bg-sky-400"></span>
            Neo4j Graph
          </span>
          {env.AZURE_DEVOPS_ORG && (
            <>
              <span className="text-muted">•</span>
              <span className="flex items-center gap-1.5 text-amber-400 font-semibold">
                ADO ({env.AZURE_DEVOPS_ORG})
              </span>
            </>
          )}
        </div>

        {/* Auth Buttons */}
        <div className="flex flex-col gap-3">
          {/* Developer 1-Click Fast Login (non-production or ENABLE_DEV_AUTH=true only) */}
          {isDevCredentialsEnabled && (
            <form
              action={async () => {
                "use server";
                await signIn("credentials", { redirectTo: "/today" });
              }}
            >
              <button
                type="submit"
                className="btn-primary w-full py-2.5 text-xs font-semibold flex items-center justify-center gap-2 shadow-md hover:scale-[1.01] transition-transform"
              >
                <span>⚡</span>
                <span>Continue as Developer (Super Admin &amp; ADO Access)</span>
              </button>
            </form>
          )}

          {/* Microsoft Entra ID (Azure AD / Azure DevOps SSO) */}
          {isMicrosoftConfigured ? (
            <form
              action={async () => {
                "use server";
                await signIn("microsoft-entra-id", { redirectTo: "/today" });
              }}
            >
              <button
                type="submit"
                className="btn-ghost w-full py-2.5 text-xs font-semibold border border-border-soft flex items-center justify-center gap-2 hover:border-accent hover:bg-surface-2 transition-colors"
              >
                <svg className="h-4 w-4" viewBox="0 0 21 21">
                  <path fill="#f25022" d="M1 1h9v9H1z" />
                  <path fill="#00a4ef" d="M1 11h9v9H1z" />
                  <path fill="#7fba00" d="M11 1h9v9H11z" />
                  <path fill="#ffb900" d="M11 11h9v9H11z" />
                </svg>
                <span>Continue with Microsoft (Corporate SSO)</span>
              </button>
            </form>
          ) : (
            <div className="rounded-lg border border-border-soft p-2.5 bg-surface-2/20 text-center space-y-1">
              <div className="flex items-center justify-center gap-2 text-xs font-semibold text-muted">
                <svg className="h-3.5 w-3.5 opacity-60" viewBox="0 0 21 21">
                  <path fill="#f25022" d="M1 1h9v9H1z" />
                  <path fill="#00a4ef" d="M1 11h9v9H1z" />
                  <path fill="#7fba00" d="M11 1h9v9H11z" />
                  <path fill="#ffb900" d="M11 11h9v9H11z" />
                </svg>
                <span>Microsoft Entra ID (Azure DevOps)</span>
              </div>
              <p className="text-[10px] text-muted leading-tight">
                To enable live Azure AD OAuth, set <code className="font-mono text-accent">AUTH_MICROSOFT_ENTRA_ID_SECRET</code> in <code className="font-mono">.env</code>. You can sign in via 1-Click Developer above.
              </p>
            </div>
          )}

          {/* GitHub OAuth (if configured) */}
          {isGithubConfigured && (
            <form
              action={async () => {
                "use server";
                await signIn("github", { redirectTo: "/today" });
              }}
            >
              <button
                type="submit"
                className="btn-ghost w-full py-2.5 text-xs font-semibold border border-border-soft flex items-center justify-center gap-2 hover:border-accent hover:bg-surface-2 transition-colors"
              >
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                </svg>
                <span>Continue with GitHub</span>
              </button>
            </form>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="border-t border-border-soft pt-4 text-center">
          <a
            href="/"
            className="text-xs text-muted transition-colors hover:text-accent font-medium"
          >
            ← Return to Homepage
          </a>
        </div>
      </div>
    </main>
  );
}
