import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { timingSafeCompare, safeErrorResponse } from '@/lib/security';

const MAX_REPLAY_WINDOW_SECONDS = 300; // 5 minutes

export async function POST(request: Request) {
  try {
    const webhookSecret = process.env.PAYMONGO_WEBHOOK_SECRET || '';
    if (!webhookSecret || webhookSecret === 'whsk_mock') {
      return NextResponse.json(
        { error: 'PayMongo webhook is not configured' },
        { status: 503 }
      );
    }

    const sigHeader = request.headers.get('paymongo-signature');
    if (!sigHeader) {
      return NextResponse.json({ error: 'Missing Paymongo-Signature header' }, { status: 400 });
    }

    // Parse Paymongo-Signature: t=<timestamp>,te=<test_sig>,li=<live_sig>
    const parts = Object.fromEntries(
      sigHeader.split(',').map((part) => {
        const [k, ...rest] = part.trim().split('=');
        return [k, rest.join('=')];
      })
    );

    const timestampStr = parts.t;
    const expectedSig = process.env.NODE_ENV === 'production' ? parts.li || parts.te : parts.te || parts.li;

    if (!timestampStr || !expectedSig) {
      return NextResponse.json({ error: 'Malformed PayMongo signature header' }, { status: 400 });
    }

    const timestamp = parseInt(timestampStr, 10);
    const nowSec = Math.floor(Date.now() / 1000);
    if (!Number.isFinite(timestamp) || Math.abs(nowSec - timestamp) > MAX_REPLAY_WINDOW_SECONDS) {
      return NextResponse.json(
        { error: 'PayMongo webhook timestamp expired (replay protection)' },
        { status: 401 }
      );
    }

    const rawBody = await request.text();
    const signedPayload = `${timestampStr}.${rawBody}`;
    const computedHmac = crypto
      .createHmac('sha256', webhookSecret)
      .update(signedPayload, 'utf8')
      .digest('hex');

    if (!timingSafeCompare(computedHmac, expectedSig)) {
      return NextResponse.json({ error: 'Invalid PayMongo HMAC signature' }, { status: 401 });
    }

    const payload = JSON.parse(rawBody);
    const eventId = payload?.data?.id;
    const eventType = payload?.data?.attributes?.type;

    if (!eventId) {
      return NextResponse.json({ error: 'Missing event ID' }, { status: 400 });
    }

    // Idempotency check via WebhookEvent
    const existingEvent = await prisma.webhookEvent.findUnique({
      where: { eventId: `paymongo_${eventId}` },
    });
    if (existingEvent) {
      return NextResponse.json({ received: true, duplicate: true });
    }

    await prisma.webhookEvent.create({
      data: {
        provider: 'paymongo',
        eventId: `paymongo_${eventId}`,
      },
    });

    if (eventType === 'checkout_session.payment.paid' || eventType === 'payment.paid') {
      const metadata =
        payload?.data?.attributes?.data?.attributes?.metadata ||
        payload?.data?.attributes?.metadata;
      const userId = metadata?.userId;
      const planTier = metadata?.planTier || 'pro_monthly';

      if (userId && ['sprint_pass', 'pro_monthly', 'bundle_90d'].includes(planTier)) {
        const days = planTier === 'sprint_pass' ? 7 : planTier === 'bundle_90d' ? 90 : 30;
        const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

        await prisma.user.updateMany({
          where: { id: userId },
          data: {
            planTier,
            preferredCurrency: 'PHP',
            planExpiresAt: expiresAt,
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
    return safeErrorResponse(error, 'api/webhooks/paymongo');
  }
}
