import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { UserRole } from "@prisma/client";

// In-memory rate limiting: 5 failed attempts per email per 15 minutes
type RateLimitRecord = {
  count: number;
  firstAttemptAt: number;
};

const loginAttempts = new Map<string, RateLimitRecord>();
const MAX_FAILED_ATTEMPTS = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

function isRateLimited(email: string): boolean {
  const record = loginAttempts.get(email);
  if (!record) return false;

  const now = Date.now();
  if (now - record.firstAttemptAt > RATE_LIMIT_WINDOW_MS) {
    loginAttempts.delete(email);
    return false;
  }

  return record.count >= MAX_FAILED_ATTEMPTS;
}

function recordFailedLogin(email: string) {
  const now = Date.now();
  const record = loginAttempts.get(email);
  if (!record || now - record.firstAttemptAt > RATE_LIMIT_WINDOW_MS) {
    loginAttempts.set(email, { count: 1, firstAttemptAt: now });
  } else {
    record.count += 1;
  }
}

function clearFailedLogins(email: string) {
  loginAttempts.delete(email);
}

export function clearLoginAttempts(email: string) {
  loginAttempts.delete(email.trim().toLowerCase());
}

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email", placeholder: "admin@company.com" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!process.env.NEXTAUTH_SECRET) {
          throw new Error("NEXTAUTH_SECRET environment variable is missing.");
        }
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Invalid email or password");
        }

        const normalizedEmail = credentials.email.trim().toLowerCase();

        if (isRateLimited(normalizedEmail)) {
          throw new Error("Too many failed login attempts. Please try again in 15 minutes.");
        }

        const user = await prisma.user.findUnique({
          where: { email: normalizedEmail },
          include: { department: true },
        });

        if (!user || !user.passwordHash) {
          recordFailedLogin(normalizedEmail);
          throw new Error("Invalid email or password");
        }

        if (!user.isActive) {
          recordFailedLogin(normalizedEmail);
          throw new Error("Account is deactivated. Please contact your IT administrator.");
        }

        const isValidPassword = await bcrypt.compare(credentials.password, user.passwordHash);
        if (!isValidPassword) {
          recordFailedLogin(normalizedEmail);
          throw new Error("Invalid email or password");
        }

        // Reset rate limit counter on successful authentication
        clearFailedLogins(normalizedEmail);

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          departmentId: user.departmentId,
          mustChangePassword: user.mustChangePassword,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role as UserRole;
        token.departmentId = user.departmentId;
        token.mustChangePassword = user.mustChangePassword ?? false;
        token.checkedAt = Date.now();
        return token;
      }

      // If token has no id, user was already cleared/invalidated
      if (!token?.id) {
        return {} as any;
      }

      // Re-check isActive, role, and mustChangePassword from the database at most every 60 seconds
      const now = Date.now();
      const lastChecked = token.checkedAt || 0;
      if (now - lastChecked >= 60 * 1000) {
        try {
          const dbUser = await prisma.user.findUnique({
            where: { id: token.id },
            select: { id: true, role: true, isActive: true, departmentId: true, mustChangePassword: true },
          });

          // If the user is inactive or deleted, clear the token so the next request redirects to /login
          if (!dbUser || !dbUser.isActive) {
            return {} as any;
          }

          // If the role or mustChangePassword changed, update it
          token.role = dbUser.role;
          token.departmentId = dbUser.departmentId;
          token.mustChangePassword = dbUser.mustChangePassword;
          token.checkedAt = now;
        } catch (error) {
          console.error("Error refreshing user in jwt callback:", error);
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (!token?.id) {
        return {} as any;
      }
      if (token && session.user) {
        session.user.id = token.id;
        session.user.role = token.role as UserRole;
        session.user.departmentId = token.departmentId;
        session.user.mustChangePassword = token.mustChangePassword ?? false;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
