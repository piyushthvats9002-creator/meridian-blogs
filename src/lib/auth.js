import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { nextCookies } from 'better-auth/next-js';
import { headers } from 'next/headers';
import prisma from '@/lib/db';

const socialProviders = {};
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  socialProviders.google = {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  };
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  secret: process.env.BETTER_AUTH_SECRET || 'dev-only-insecure-secret-change-in-env-local',
  baseURL: process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  socialProviders,
  user: {
    additionalFields: {
      role: {
        type: 'string',
        required: false,
        defaultValue: 'USER',
        input: false, // Prevents client-side privilege escalation during signup
      },
      preferredLang: {
        type: 'string',
        required: false,
        defaultValue: 'en',
      },
      bio: {
        type: 'string',
        required: false,
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 14, // 14 days
    updateAge: 60 * 60 * 24, // Refresh session daily
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5,
    },
  },
  plugins: [nextCookies()],
});

/**
 * Retrieves the authenticated session on the server (App Router Server Components & Route Handlers).
 */
export async function getServerSession() {
  try {
    const reqHeaders = await headers();
    const session = await auth.api.getSession({ headers: reqHeaders });
    return session || null;
  } catch {
    return null;
  }
}

/**
 * Enforces an authenticated user session for protected API routes.
 * Throws a structured HTTP-aware error when unauthenticated.
 */
export async function requireUser() {
  const session = await getServerSession();
  if (!session?.user) {
    const err = new Error('Authentication required');
    err.status = 401;
    throw err;
  }
  return session;
}

/**
 * Enforces server-side ADMIN authorization on every Admin API route and dashboard action.
 * Never relies on frontend visibility checks alone.
 */
export async function requireAdmin() {
  const session = await requireUser();
  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, email: true, name: true, role: true },
  });

  if (!dbUser || dbUser.role !== 'ADMIN') {
    const err = new Error('Administrator privileges required');
    err.status = 403;
    throw err;
  }

  return { ...session, user: { ...session.user, role: dbUser.role } };
}
