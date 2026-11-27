import { NextResponse } from 'next/server';
import { z } from 'zod';
import Stripe from 'stripe';
import { prisma } from '@/lib/prisma';
import { isLocalDevEnvironment } from '@/lib/env';
import { checkRateLimit, getClientIp, rateLimitExceededResponse } from '@/lib/rateLimit';
import {
  getAuthenticatedUser,
  unauthorizedResponse,
  safeErrorResponse,
} from '@/lib/security';

const checkoutSchema = z
  .object({
    planTier: z.enum(['sprint_pass', 'pro_monthly', 'bundle_90d']),
    currency: z.enum(['USD', 'PHP']).optional().default('USD'),
    simulateSuccess: z.boolean().optional().default(false),
  })
  .strict();

export async function POST(request: Request) {
  try {
    // Sliding-window rate limit: max 15 requests / minute per IP
    const ip = getClientIp(request);
    const rl = checkRateLimit(`billing:${ip}`, 15, 60_000);
    if (!rl.allowed) {
      return rateLimitExceededResponse(rl);
    }

    const user = await getAuthenticatedUser();
    if (!user) {
      return unauthorizedResponse();
    }

    const rawBody = await request.json();
    const parsed = checkoutSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid checkout parameters' }, { status: 400 });
    }

    const { planTier, currency, simulateSuccess } = parsed.data;

    // Grant simulated entitlement ONLY in local development environment
    if (simulateSuccess) {
      if (!isLocalDevEnvironment()) {
        return NextResponse.json(
          { error: 'Simulated billing is disabled in production.' },
          { status: 403 }
        );
      }

      let days = 30;
      if (planTier === 'sprint_pass') days = 7;
      if (planTier === 'bundle_90d') days = 90;

      const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

      const updated = await prisma.user.update({
        where: { id: user.id },
        data: {
          planTier,
          preferredCurrency: currency || user.preferredCurrency,
          planExpiresAt: expiresAt,
        },
      });

      await prisma.userJobFeed.updateMany({
        where: {
          userId: user.id,
          status: 'locked_overflow',
        },
        data: {
          status: 'new',
        },
      });

      return NextResponse.json({
        success: true,
        simulated: true,
        user: updated,
        message: `Upgraded to ${planTier.toUpperCase()} successfully!`,
      });
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://gethuntly.com';

    // Production Stripe Checkout Session creation (USD)
    if (currency === 'USD') {
      const stripeSecret = process.env.STRIPE_SECRET_KEY || '';
      if (!stripeSecret || stripeSecret.includes('mock') || stripeSecret.includes('your_stripe')) {
        return NextResponse.json(
          { error: 'Stripe payment gateway is not configured.' },
          { status: 503 }
        );
      }

      const stripe = new Stripe(stripeSecret);
      const priceMap: Record<string, string | undefined> = {
        sprint_pass: process.env.STRIPE_PRICE_SPRINT_USD,
        pro_monthly: process.env.STRIPE_PRICE_PRO_MONTHLY_USD,
        bundle_90d: process.env.STRIPE_PRICE_BUNDLE_90D_USD,
      };
      const priceId = priceMap[planTier];
      if (!priceId) {
        return NextResponse.json({ error: 'Stripe price ID not configured' }, { status: 503 });
      }

      const session = await stripe.checkout.sessions.create({
        mode: planTier === 'pro_monthly' ? 'subscription' : 'payment',
        customer_email: user.email,
        line_items: [{ price: priceId, quantity: 1 }],
        metadata: { userId: user.id, planTier },
        success_url: `${appUrl}/settings?billing=success`,
        cancel_url: `${appUrl}/settings?billing=cancelled`,
      });

      return NextResponse.json({
        success: true,
        checkoutUrl: session.url,
      });
    }

    // Production PayMongo Checkout Session creation (PHP)
    const paymongoSecret = process.env.PAYMONGO_SECRET_KEY || '';
    if (!paymongoSecret || paymongoSecret.includes('mock') || paymongoSecret.includes('your_paymongo')) {
      return NextResponse.json(
        { error: 'PayMongo payment gateway is not configured.' },
        { status: 503 }
      );
    }

    const amountCentavos =
      planTier === 'sprint_pass' ? 19900 : planTier === 'pro_monthly' ? 49900 : 99900;
    const authToken = Buffer.from(`${paymongoSecret}:`).toString('base64');

    const pmRes = await fetch('https://api.paymongo.com/v1/checkout_sessions', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        data: {
          attributes: {
            billing: { email: user.email, name: user.name || 'Huntly User' },
            line_items: [
              {
                name: `Huntly ${planTier.replace('_', ' ').toUpperCase()}`,
                quantity: 1,
                amount: amountCentavos,
                currency: 'PHP',
              },
            ],
            payment_method_types: ['gcash', 'paymaya', 'card'],
            metadata: { userId: user.id, planTier },
            success_url: `${appUrl}/settings?billing=success`,
            cancel_url: `${appUrl}/settings?billing=cancelled`,
          },
        },
      }),
    });

    const pmData = await pmRes.json();
    const checkoutUrl = pmData?.data?.attributes?.checkout_url;
    if (!checkoutUrl) {
      return NextResponse.json({ error: 'Unable to initialize PayMongo session' }, { status: 502 });
    }

    return NextResponse.json({
      success: true,
      checkoutUrl,
    });
  } catch (error) {
    return safeErrorResponse(error, 'api/payments/checkout');
  }
}
