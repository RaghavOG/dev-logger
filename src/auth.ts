import NextAuth, { type NextAuthConfig } from "next-auth";
import GitHub from "next-auth/providers/github";
import MicrosoftEntraID from "next-auth/providers/microsoft-entra-id";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { syncDeveloper } from "@/server/services/graph.service";

const providers: NextAuthConfig["providers"] = [];

if (env.AUTH_GITHUB_ID && env.AUTH_GITHUB_SECRET) {
  providers.push(
    GitHub({
      clientId: env.AUTH_GITHUB_ID,
      clientSecret: env.AUTH_GITHUB_SECRET,
      authorization: { params: { scope: "read:user user:email repo" } },
    })
  );
}

if (env.AUTH_MICROSOFT_ENTRA_ID_ID && env.AUTH_MICROSOFT_ENTRA_ID_SECRET) {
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

export const isDevCredentialsEnabled =
  process.env.NODE_ENV !== "production" || env.ENABLE_DEV_AUTH === "true";

// Developer credentials provider — strictly gated to non-production or explicit ENABLE_DEV_AUTH=true
if (isDevCredentialsEnabled) {
  providers.push(
    Credentials({
      id: "credentials",
      name: "Developer",
      credentials: {},
      async authorize() {
        const devUser = await prisma.user.upsert({
          where: { email: "dev@localhost" },
          update: {
            role: "SUPER_ADMIN",
            monthlyBudgetUsd: 25.0,
            tokenQuotaMonthly: 1000000,
          },
          create: {
            email: "dev@localhost",
            name: "Local Developer",
            role: "SUPER_ADMIN",
            monthlyBudgetUsd: 25.0,
            tokenQuotaMonthly: 1000000,
          },
        });
        return {
          id: devUser.id,
          name: devUser.name,
          email: devUser.email,
          role: devUser.role as "USER" | "ADMIN" | "SUPER_ADMIN",
        };
      },
    })
  );
}

export const availableProviders = providers.map((p) =>
  typeof p === "function" ? p().id : p.id
);

export const isMicrosoftConfigured = Boolean(
  env.AUTH_MICROSOFT_ENTRA_ID_ID && env.AUTH_MICROSOFT_ENTRA_ID_SECRET
);

export const isGithubConfigured = Boolean(
  env.AUTH_GITHUB_ID && env.AUTH_GITHUB_SECRET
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
    async jwt({ token, user }) {
      if (user?.id) {
        token.sub = user.id;
        token.role = (user as any).role || "USER";
      } else if (token.sub && !token.role) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.sub },
          select: { role: true },
        });
        if (dbUser) token.role = dbUser.role as "USER" | "ADMIN" | "SUPER_ADMIN";
      }
      return token;
    },
    session({ session, token }) {
      if (token.sub) {
        session.user.id = token.sub;
        session.user.role = (token.role as any) || "USER";
      }
      return session;
    },
  },
});
