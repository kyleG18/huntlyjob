import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { prisma } from '@/lib/prisma';
import { safeErrorResponse } from '@/lib/security';

export async function POST(request: Request) {
  try {
    const stripeSecret = process.env.STRIPE_SECRET_KEY || '';
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';

    if (!stripeSecret || !webhookSecret || webhookSecret === 'whsec_mock') {
      return NextResponse.json(
        { error: 'Stripe webhook is not configured' },
        { status: 503 }
      );
    }

    const sig = request.headers.get('stripe-signature');
    if (!sig) {
      return NextResponse.json({ error: 'Missing Stripe signature' }, { status: 400 });
    }

    const rawBody = await request.text();
    const stripe = new Stripe(stripeSecret);

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
    } catch {
      return NextResponse.json({ error: 'Invalid Stripe webhook signature' }, { status: 400 });
    }

    // Idempotency check: ensure duplicate webhook retries never double-grant subscriptions
    const existingEvent = await prisma.webhookEvent.findUnique({
      where: { eventId: `stripe_${event.id}` },
    });
    if (existingEvent) {
      return NextResponse.json({ received: true, duplicate: true });
    }

    await prisma.webhookEvent.create({
      data: {
        provider: 'stripe',
        eventId: `stripe_${event.id}`,
      },
    });

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.userId;
      const planTier = session.metadata?.planTier || 'pro_monthly';

      if (userId && ['sprint_pass', 'pro_monthly', 'bundle_90d'].includes(planTier)) {
        const days = planTier === 'sprint_pass' ? 7 : planTier === 'bundle_90d' ? 90 : 30;
        const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

        await prisma.user.updateMany({
          where: { id: userId },
          data: {
            planTier,
            planExpiresAt: expiresAt,
            stripeCustomerId:
              typeof session.customer === 'string' ? session.customer : undefined,
          },
        });

        await prisma.userJobFeed.updateMany({
          where: { userId, status: 'locked_overflow' },
          data: { status: 'new' },
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    return safeErrorResponse(error, 'api/webhooks/stripe');
  }
}
