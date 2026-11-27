import crypto from 'crypto';
import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import GoogleProvider from 'next-auth/providers/google';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from './prisma';
import { isLocalDevEnvironment, validateStartupEnv } from './env';

validateStartupEnv();

const passwordCredentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(160),
  password: z.string().min(1).max(128),
});

// Real bcrypt hash computed once so unknown emails take the same time as wrong passwords.
const DUMMY_HASH = bcrypt.hashSync('huntly-timing-equalizer', 12);

async function loadUserTokenFields(where: { id: string } | { email: string }) {
  const u = await prisma.user.findUnique({ where });
  if (!u) return null;
  return {
    id: u.id,
    planTier: u.planTier,
    preferredCurrency: u.preferredCurrency,
    dailyAlertsSent: u.dailyAlertsSent,
    referralCode: u.referralCode,
    referralCount: u.referralCount,
    telegramChatId: u.telegramChatId,
    telegramLinkToken: u.telegramLinkToken,
    emailVerifiedAt: u.emailVerifiedAt ? u.emailVerifiedAt.toISOString() : null,
    onboardingCompletedAt: u.onboardingCompletedAt ? u.onboardingCompletedAt.toISOString() : null,
  };
}

const devCredentialsSchema = z.object({
  email: z.string().email().max(160),
  password: z.string().max(128).optional(),
});

const providers: any[] = [];

// Real email + password login (all environments). Passwords are verified against a bcrypt hash.
providers.push(
  CredentialsProvider({
    id: 'credentials',
    name: 'Email & Password',
    credentials: {
      email: { label: 'Email', type: 'email' },
      password: { label: 'Password', type: 'password' },
    },
    async authorize(credentials) {
      const parsed = passwordCredentialsSchema.safeParse(credentials);
      if (!parsed.success) return null;

      const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
      const valid = await bcrypt.compare(
        parsed.data.password,
        user?.passwordHash || DUMMY_HASH
      );

      if (!user || !user.passwordHash || !valid) return null;

      return {
        id: user.id,
        email: user.email,
        name: user.name,
        image: user.avatarUrl,
      };
    },
  })
);

// Strictly restrict Dev Fast Login provider to local development on localhost / .test
if (isLocalDevEnvironment()) {
  providers.push(
    CredentialsProvider({
      id: 'dev-login',
      name: 'Dev Fast Login',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        // Double-check at runtime that dev-login is only allowed on localhost development
        if (!isLocalDevEnvironment()) {
          throw new Error('Forbidden: Dev login is disabled outside local development.');
        }

        const parsed = devCredentialsSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const normalizedEmail = parsed.data.email.trim().toLowerCase();

        // Find or create user with high-entropy cryptographic tokens
        let user = await prisma.user.findUnique({
          where: { email: normalizedEmail },
        });

        if (!user) {
          user = await prisma.user.create({
            data: {
              email: normalizedEmail,
              name: normalizedEmail.split('@')[0].slice(0, 64),
              planTier: 'free',
              preferredCurrency: 'USD',
              referralCode: crypto.randomBytes(24).toString('hex'),
              telegramLinkToken: crypto.randomBytes(24).toString('hex'),
              telegramLinkTokenExpiresAt: new Date(Date.now() + 15 * 60 * 1000),
            },
          });
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.avatarUrl,
          planTier: user.planTier,
          preferredCurrency: user.preferredCurrency,
          dailyAlertsSent: user.dailyAlertsSent,
          referralCode: user.referralCode,
          referralCount: user.referralCount,
          telegramChatId: user.telegramChatId,
          telegramLinkToken: user.telegramLinkToken,
        };
      },
    })
  );
}

if (
  process.env.GOOGLE_CLIENT_ID &&
  process.env.GOOGLE_CLIENT_SECRET &&
  !process.env.GOOGLE_CLIENT_ID.includes('your_google_oauth')
) {
  providers.push(
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    })
  );
}

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET || 'huntly-local-jwt-super-secret-key-32chars',
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  providers,
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === 'dev-login' && !isLocalDevEnvironment()) {
        return false;
      }

      if (account?.provider === 'google' && user?.email) {
        const normalizedEmail = user.email.trim().toLowerCase();
        const existing = await prisma.user.findUnique({
          where: { email: normalizedEmail },
        });

        if (!existing) {
          const created = await prisma.user.create({
            data: {
              email: normalizedEmail,
              name: (user.name || normalizedEmail.split('@')[0]).slice(0, 80),
              avatarUrl: user.image || null,
              emailVerifiedAt: new Date(),
              planTier: 'free',
              preferredCurrency: 'USD',
              referralCode: crypto.randomBytes(24).toString('hex'),
              telegramLinkToken: crypto.randomBytes(24).toString('hex'),
              telegramLinkTokenExpiresAt: new Date(Date.now() + 15 * 60 * 1000),
            },
          });
          user.id = created.id;
        } else {
          // If someone pre-registered an unverified password account with this email,
          // clear that unverified passwordHash when the real Google owner signs in.
          if (!existing.emailVerifiedAt) {
            await prisma.user.update({
              where: { id: existing.id },
              data: {
                emailVerifiedAt: new Date(),
                emailVerifyTokenHash: null,
                emailVerifyExpiresAt: null,
                passwordHash: null,
                avatarUrl: existing.avatarUrl || user.image || null,
              },
            });
          }
          user.id = existing.id;
        }
      }

      return true;
    },
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
      }

      // Load fresh DB-backed fields on sign-in and whenever the client calls update().
      // This also fixes Google users, whose OAuth profile has none of these fields.
      if (user || trigger === 'update') {
        const fresh = await loadUserTokenFields({ id: (token.id as string) || '' });
        if (fresh) {
          token.id = fresh.id;
          token.planTier = fresh.planTier;
          token.preferredCurrency = fresh.preferredCurrency;
          token.dailyAlertsSent = fresh.dailyAlertsSent;
          token.referralCode = fresh.referralCode;
          token.referralCount = fresh.referralCount;
          token.telegramChatId = fresh.telegramChatId;
          token.telegramLinkToken = fresh.telegramLinkToken;
          token.emailVerifiedAt = fresh.emailVerifiedAt;
          token.onboardingCompletedAt = fresh.onboardingCompletedAt;
        }
      }

      if (trigger === 'update' && session?.user?.preferredCurrency) {
        token.preferredCurrency = session.user.preferredCurrency;
      }

      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        (session.user as any).id = token.id;
        (session.user as any).planTier = token.planTier;
        (session.user as any).preferredCurrency = token.preferredCurrency;
        (session.user as any).dailyAlertsSent = token.dailyAlertsSent;
        (session.user as any).referralCode = token.referralCode;
        (session.user as any).referralCount = token.referralCount;
        (session.user as any).telegramChatId = token.telegramChatId;
        (session.user as any).telegramLinkToken = token.telegramLinkToken;
        (session.user as any).emailVerifiedAt = token.emailVerifiedAt ?? null;
        (session.user as any).onboardingCompletedAt = token.onboardingCompletedAt ?? null;
      }
      return session;
    },
  },
  pages: {
    signIn: '/',
  },
};
