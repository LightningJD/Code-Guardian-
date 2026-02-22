import NextAuth from "next-auth";
import GitHubProvider from "next-auth/providers/github";
import { upsertUser } from "@/lib/supabase";

const handler = NextAuth({
  providers: [
    GitHubProvider({
      clientId: process.env.GITHUB_CLIENT_ID || "",
      clientSecret: process.env.GITHUB_CLIENT_SECRET || "",
      authorization: {
        params: {
          scope: "repo read:user",
        },
      },
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account && profile) {
        token.accessToken = account.access_token;
        token.githubId = String((profile as Record<string, unknown>).id || "");
        token.githubUsername = (profile as Record<string, unknown>).login as string || "";
        token.githubAvatar = (profile as Record<string, unknown>).avatar_url as string || "";

        // Store token in Supabase
        try {
          await upsertUser(
            token.githubId as string,
            token.githubUsername as string,
            token.githubAvatar as string,
            account.access_token || ""
          );
        } catch (e) {
          console.error("Failed to store user in Supabase:", e);
        }
      }
      return token;
    },
    async session({ session, token }) {
      return {
        ...session,
        accessToken: token.accessToken,
        user: {
          ...session.user,
          githubId: token.githubId,
          githubUsername: token.githubUsername,
          image: token.githubAvatar as string,
        },
      };
    },
  },
  pages: {
    signIn: "/login",
  },
});

export { handler as GET, handler as POST };
