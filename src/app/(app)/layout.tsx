import { redirect } from "next/navigation";
import { auth, signOut } from "@/auth";
import { AppProviders } from "@/components/app-providers";
import { AppSidebar } from "@/components/app-sidebar";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await auth();
  if (!session?.user) redirect("/signin");

  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/signin" });
  }

  return (
    <AppProviders>
      <AppSidebar user={session.user} signOutAction={handleSignOut}>
        {children}
      </AppSidebar>
    </AppProviders>
  );
}
