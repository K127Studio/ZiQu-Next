import { NextAuthOptions } from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma) as any,
  session: {
    strategy: "jwt",
    maxAge: 24 * 60 * 60, // 1 day
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Missing credentials");
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
        });

        if (!user || !user.password) {
          throw new Error("User not found");
        }

        const isPasswordCorrect = await bcrypt.compare(
          credentials.password,
          user.password
        );

        if (!isPasswordCorrect) {
          throw new Error("Incorrect password");
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.role = (user as any).role;
        token.id = user.id;
        token.name = user.name;
        token.originalSuperuserId = undefined;
      }
      if (trigger === "update" && session !== null) {
        if (session.name) {
          token.name = session.name;
        }
        if (session.impersonateUserId) {
          // Store original superuser ID and name if we are impersonating someone
          if (token.role === "SUPERUSER" && !token.originalSuperuserId) {
            token.originalSuperuserId = token.id;
            token.originalSuperuserName = token.name;
          }
          token.id = session.impersonateUserId;
          token.name = session.impersonateName;
          token.role = "QUIZ_HOST";
        } else if (session.revertImpersonation && token.originalSuperuserId) {
          // Revert back to superuser
          token.id = token.originalSuperuserId;
          token.name = token.originalSuperuserName as string;
          token.role = "SUPERUSER";
          token.originalSuperuserId = undefined;
          token.originalSuperuserName = undefined;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).role = token.role as string;
        (session.user as any).id = token.id as string;
        session.user.name = token.name as string;
        if (token.originalSuperuserId) {
          (session.user as any).originalSuperuserId = token.originalSuperuserId as string;
        }
      }
      return session;
    },
  },
};
