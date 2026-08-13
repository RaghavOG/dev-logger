import { redirect } from "next/navigation";
import { auth, signOut } from "@/auth";
import { NavLinks } from "@/components/nav-links";
import { NavEngagement } from "@/components/nav-engagement";
import { AppProviders } from "@/components/app-providers";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await auth();
  if (!session?.user) redirect("/signin");

  return (
    <AppProviders>
      <div className="flex min-h-screen">
        <aside className="fixed inset-y-0 left-0 z-10 flex w-56 flex-col overflow-y-auto border-r border-border-soft bg-surface/70 p-4 backdrop-blur-xl">
          <div className="mb-6 flex items-center gap-2 px-2">
            <div className="glow flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-accent to-accent-2 text-sm font-bold text-white">
              DL
            </div>
            <span className="font-semibold tracking-tight">
              Dev<span className="text-gradient">Logger</span>
            </span>
          </div>

          <NavLinks />
          <NavEngagement />

          <div className="mt-auto border-t border-border-soft pt-4">
            <p className="truncate px-2 text-sm">{session.user.name}</p>
            <p className="truncate px-2 text-xs text-muted">
              {session.user.email}
            </p>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/signin" });
              }}
            >
              <button type="submit" className="btn-ghost mt-3 w-full">
                Sign out
              </button>
            </form>
          </div>
        </aside>

        <main className="animate-fade-up ml-56 flex-1 p-8">{children}</main>
      </div>
    </AppProviders>
  );
}
