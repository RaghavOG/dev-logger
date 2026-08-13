import { redirect } from "next/navigation";
import { auth, availableProviders, signIn } from "@/auth";

const PROVIDER_LABELS: Record<string, string> = {
  github: "Continue with GitHub",
  "microsoft-entra-id": "Continue with Microsoft",
  credentials: "Continue as Developer (Local Demo)",
};

export default async function SignInPage() {
  const session = await auth();
  if (session?.user) redirect("/");

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="card animate-scale-in w-full max-w-sm p-8">
        <div className="mb-8 text-center">
          <div className="glow mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-accent-2 text-xl font-bold text-white">
            DL
          </div>
          <h1 className="text-xl font-semibold tracking-tight">
            Dev<span className="text-gradient">Logger</span>
          </h1>
          <p className="mt-2 text-sm text-muted">
            Log your daily work, grow a knowledge graph, and ask questions
            about it months later.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          {availableProviders.length === 0 && (
            <p className="text-center text-sm text-muted">
              No auth provider configured. Set GitHub or Microsoft Entra ID
              credentials in <code className="font-mono">.env</code>.
            </p>
          )}
          {availableProviders.map((provider) => (
            <form
              key={provider}
              action={async () => {
                "use server";
                await signIn(provider, { redirectTo: "/" });
              }}
            >
              <button type="submit" className="btn-primary w-full">
                {PROVIDER_LABELS[provider] ?? `Continue with ${provider}`}
              </button>
            </form>
          ))}
        </div>

        <div className="mt-6 border-t border-border-soft pt-4 text-center">
          <a
            href="/landing"
            className="text-xs text-muted transition-colors hover:text-accent"
          >
            ← Explore product overview &amp; features
          </a>
        </div>
      </div>
    </main>
  );
}
