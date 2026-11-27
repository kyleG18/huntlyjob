/**
 * Registers the production Telegram webhook URL with secret_token verification.
 * Usage: npx tsx scripts/set-telegram-webhook.ts (or via node with env loaded)
 */

async function registerTelegramWebhook() {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://gethuntly.com';

  if (!botToken || botToken.includes('mock') || botToken.includes('YOUR_TELEGRAM_BOT_TOKEN')) {
    console.error('Error: Provide a valid TELEGRAM_BOT_TOKEN in your environment.');
    process.exit(1);
  }

  if (!webhookSecret || webhookSecret.includes('replace_with_')) {
    console.error('Error: Provide a strong TELEGRAM_WEBHOOK_SECRET in your environment.');
    process.exit(1);
  }

  const webhookUrl = `${appUrl.replace(/\/+$/, '')}/api/webhooks/telegram`;

  console.log(`Registering Telegram webhook -> ${webhookUrl}`);

  const res = await fetch(`https://api.telegram.org/bot${botToken}/setWebhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      url: webhookUrl,
      secret_token: webhookSecret,
      allowed_updates: ['message', 'callback_query'],
      drop_pending_updates: false,
    }),
  });

  const data = await res.json();
  if (!data.ok) {
    console.error('Failed to set Telegram webhook:', data);
    process.exit(1);
  }

  console.log('Telegram webhook registered successfully:', data);
}

registerTelegramWebhook().catch((err) => {
  console.error('Unexpected error registering Telegram webhook:', err);
  process.exit(1);
});
