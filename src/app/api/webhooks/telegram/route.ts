import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { processTelegramUpdate } from '@/lib/telegram';
import { timingSafeCompare, safeErrorResponse } from '@/lib/security';

export async function POST(request: Request) {
  try {
    const mode =
      process.env.TELEGRAM_MODE ||
      (process.env.NODE_ENV === 'development' ? 'polling' : 'webhook');
    const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET || '';
    const incomingSecret = request.headers.get('x-telegram-bot-api-secret-token') || '';

    // In webhook mode (or whenever secret is configured), strictly require timing-safe secret match
    if (mode === 'webhook' || (webhookSecret && !webhookSecret.includes('replace_with_'))) {
      if (!webhookSecret || !timingSafeCompare(incomingSecret, webhookSecret)) {
        return NextResponse.json({ error: 'Unauthorized webhook request' }, { status: 401 });
      }
    }

    const update = await request.json();

    // Idempotency guard via WebhookEvent for Telegram update_id
    if (update && typeof update.update_id === 'number') {
      const eventId = `tg_${update.update_id}`;
      const existing = await prisma.webhookEvent.findUnique({ where: { eventId } });
      if (existing) {
        return NextResponse.json({ ok: true, duplicate: true });
      }
      await prisma.webhookEvent.create({
        data: { provider: 'telegram', eventId },
      });
    }

    await processTelegramUpdate(update);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return safeErrorResponse(err, 'api/webhooks/telegram');
  }
}

export async function GET() {
  return NextResponse.json({ status: 'Telegram webhook receiver active' });
}
