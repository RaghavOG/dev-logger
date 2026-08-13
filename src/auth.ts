import NextAuth, { type NextAuthConfig } from "next-auth";
import GitHub from "next-auth/providers/github";
import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { syncDeveloper } from "@/server/services/graph.service";

import Credentials from "next-auth/providers/credentials";

const providers: NextAuthConfig["providers"] = [];

if (env.AUTH_GITHUB_ID && env.AUTH_GITHUB_SECRET) {
  providers.push(
    GitHub({
      clientId: env.AUTH_GITHUB_ID,
      clientSecret: env.AUTH_GITHUB_SECRET,
      // `repo` lets the sync feature read the user's repos and issues.
      authorization: { params: { scope: "read:user user:email repo" } },
    })
  );
}

if (env.AUTH_MICROSOFT_ENTRA_ID_ID && env.AUTH_MICROSOFT_ENTRA_ID_SECRET) {
  // When an Azure DevOps org is configured, also request an ADO-audience
  // access token (499b84ac-... is the well-known Azure DevOps resource id)
  // so the sync feature can read repos and work items on the user's behalf.
  const scope = env.AZURE_DEVOPS_ORG
    ? "openid profile email offline_access 499b84ac-1321-427f-aa17-267ca6975798/user_impersonation"
    : "openid profile email offline_access";

  providers.push(
    MicrosoftEntraID({
      clientId: env.AUTH_MICROSOFT_ENTRA_ID_ID,
      clientSecret: env.AUTH_MICROSOFT_ENTRA_ID_SECRET,
      issuer: env.AUTH_MICROSOFT_ENTRA_ID_ISSUER,
      authorization: { params: { scope } },
    })
  );
}

// Fallback developer credentials provider for instant local / Docker usage
if (providers.length === 0) {
  providers.push(
    Credentials({
      id: "credentials",
      name: "Developer",
      credentials: {},
      async authorize() {
        const devUser = await prisma.user.upsert({
          where: { email: "dev@localhost" },
          update: {},
          create: {
            email: "dev@localhost",
            name: "Local Developer",
          },
        });
        return { id: devUser.id, name: devUser.name, email: devUser.email };
      },
    })
  );
}

export const availableProviders = providers.map((p) =>
  typeof p === "function" ? p().id : p.id
);

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers,
  session: { strategy: "jwt" },
  pages: { signIn: "/signin" },
  events: {
    async signIn({ user }) {
      if (user.id) await syncDeveloper({ id: user.id, name: user.name });
    },
  },
  callbacks: {
    jwt({ token, user }) {
      if (user?.id) token.sub = user.id;
      return token;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
});
