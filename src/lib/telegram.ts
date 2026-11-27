import { prisma } from './prisma';
import { sanitizeExternalUrl } from './security';

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const BOT_NAME = process.env.TELEGRAM_BOT_USERNAME || process.env.TELEGRAM_BOT_NAME || 'HuntlyJobsBot';
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || process.env.NEXTAUTH_URL || 'http://localhost:5000';

export interface TelegramAlertPayload {
  jobTitle: string;
  company: string;
  location: string;
  workSetup: string;
  salaryDisplay?: string | null;
  score: number;
  pitchAngle?: string | null;
  redFlagSummary?: string | null;
  postedMinutesAgo: number;
  applyUrl: string;
  jobId: string;
  dailyAlertsSent: number;
  maxDailyAlerts: number;
}

/**
 * Send an HTTP request to Telegram Bot API
 */
async function callTelegramApi(endpoint: string, payload: any) {
  if (!BOT_TOKEN || BOT_TOKEN.includes('mock')) {
    console.log(`[Telegram Mock API] ${endpoint}:`, JSON.stringify(payload, null, 2));
    return { ok: true, result: { message_id: Math.floor(Math.random() * 100000) } };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch (err) {
    console.error(`Telegram API Error on ${endpoint}:`, err);
    return { ok: false, error: err };
  }
}

/**
 * Format a rich Telegram Job Alert with urgency, salary, fit reason, and inline callback buttons
 */
export function formatTelegramJobAlert(data: TelegramAlertPayload) {
  const matchEmoji = data.score >= 80 ? '🎯' : '⚡';
  const workSetupFormatted = data.workSetup === 'remote_global' ? '🌍 Remote (Worldwide)' : '🌐 Remote (Regional)';
  const salaryText = data.salaryDisplay ? `💰 <b>${data.salaryDisplay}</b>\n` : '';
  const repostText = data.redFlagSummary ? `\n⚠️ <i>${data.redFlagSummary}</i>` : '';

  const text = `${matchEmoji} <b>NEW MATCH: ${data.jobTitle}</b>
🏢 <b>${data.company}</b>
${workSetupFormatted} | ⏱️ <i>Posted ${data.postedMinutesAgo}m ago</i>
${salaryText}
📊 <b>AI Match Score: ${data.score}%</b>
💡 <i>Why you fit:</i> ${data.pitchAngle || 'High overlap with your core stack.'}${repostText}

📈 <i>Daily Alerts: ${data.dailyAlertsSent}/${data.maxDailyAlerts} used today</i>`;

  const safeApplyUrl = sanitizeExternalUrl(data.applyUrl, `${APP_URL}/radar`)!;
  const reply_markup = {
    inline_keyboard: [
      [
        { text: '🚀 Apply Now ↗', url: safeApplyUrl },
        { text: '⭐ Save to Desktop', callback_data: `save:${data.jobId}` },
      ],
      [
        { text: '📝 Draft Quick Pitch', callback_data: `pitch:${data.jobId}` },
        { text: '🔇 Mute Similar', callback_data: `mute:${data.jobId}` },
      ],
      [
        { text: '⚡ Open Huntly Radar', url: `${APP_URL}/radar?job=${data.jobId}` },
      ]
    ],
  };

  return { text, reply_markup, parse_mode: 'HTML' };
}

/**
 * Dispatch an alert to a user's paired Telegram chat
 */
export async function sendTelegramAlert(chatId: string, alertData: TelegramAlertPayload) {
  const formatted = formatTelegramJobAlert(alertData);
  return await callTelegramApi('sendMessage', {
    chat_id: chatId,
    ...formatted,
  });
}

/**
 * Handle incoming Telegram Update (via Webhook or Long Polling)
 */
export async function processTelegramUpdate(update: any) {
  if (update.message) {
    const msg = update.message;
    const chatId = msg.chat?.id?.toString();
    const text = (msg.text || '').trim();
    const username = msg.from?.username || '';

    if (!chatId) return;

    // 1. /start <token>
    if (text.startsWith('/start')) {
      const parts = text.split(' ');
      const token = parts[1];

      if (!token) {
        await callTelegramApi('sendMessage', {
          chat_id: chatId,
          text: `👋 Welcome to <b>@${BOT_NAME}</b>! Please link your Huntly account by clicking the Telegram button in your Huntly settings: <code>${APP_URL}/settings</code>`,
          parse_mode: 'HTML',
        });
        return;
      }

      // Pair user by cryptographic token
      const user = await prisma.user.findFirst({
        where: { telegramLinkToken: token },
      });

      const isTokenExpired =
        user?.telegramLinkTokenExpiresAt &&
        user.telegramLinkTokenExpiresAt.getTime() < Date.now();

      if (!user || isTokenExpired) {
        await callTelegramApi('sendMessage', {
          chat_id: chatId,
          text: `❌ Invalid or expired pairing token. Please generate a fresh link at ${APP_URL}/settings.`,
        });
        return;
      }

      // Update user with chatId and immediately invalidate the one-time pairing token
      await prisma.user.update({
        where: { id: user.id },
        data: {
          telegramChatId: chatId,
          telegramUsername: username || null,
          telegramLinkToken: null,
          telegramLinkTokenExpiresAt: null,
        },
      });

      // Send Welcome Test Alert with freshest job
      const freshJob = await prisma.job.findFirst({
        orderBy: { postedAt: 'desc' },
      });

      await callTelegramApi('sendMessage', {
        chat_id: chatId,
        text: `🎉 <b>Account Linked Successfully!</b>\n\nWelcome aboard, <b>${user.name || 'Job Hunter'}</b>! Huntly is now scanning remote boards and direct ATS pipelines for you 24/7.\n\nHere is your <b>Welcome Test Alert</b> to confirm notifications work:`,
        parse_mode: 'HTML',
      });

      if (freshJob) {
        await sendTelegramAlert(chatId, {
          jobTitle: freshJob.title,
          company: freshJob.company,
          location: freshJob.location,
          workSetup: freshJob.workSetup,
          salaryDisplay: freshJob.salaryDisplay,
          score: 94,
          pitchAngle: 'Verified pairing test match directly from your Huntly Scout.',
          postedMinutesAgo: 6,
          applyUrl: freshJob.applyUrl,
          jobId: freshJob.id,
          dailyAlertsSent: user.dailyAlertsSent,
          maxDailyAlerts: user.planTier === 'free' ? 10 : 999,
        });
      }

      return;
    }

    // 2. /pause
    if (text === '/pause') {
      const user = await prisma.user.findFirst({ where: { telegramChatId: chatId } });
      if (user) {
        await prisma.user.update({
          where: { id: user.id },
          data: { alertsPaused: true },
        });
        await callTelegramApi('sendMessage', {
          chat_id: chatId,
          text: `⏸️ <b>Alerts Paused</b>. Huntly will silently buffer incoming matches. Send <code>/resume</code> anytime to turn alerts back on.`,
          parse_mode: 'HTML',
        });
      }
      return;
    }

    // 3. /resume
    if (text === '/resume') {
      const user = await prisma.user.findFirst({ where: { telegramChatId: chatId } });
      if (user) {
        await prisma.user.update({
          where: { id: user.id },
          data: { alertsPaused: false },
        });
        await callTelegramApi('sendMessage', {
          chat_id: chatId,
          text: `▶️ <b>Alerts Resumed</b>! You will receive live instant pings within 5 minutes of new job postings.`,
          parse_mode: 'HTML',
        });
      }
      return;
    }

    // 4. /quota
    if (text === '/quota') {
      const user = await prisma.user.findFirst({ where: { telegramChatId: chatId } });
      if (user) {
        const tierLabel = user.planTier === 'free' ? 'Free ($0/mo)' : 'Pro Active ⚡';
        const quotaMax = user.planTier === 'free' ? '10' : 'Unlimited';
        await callTelegramApi('sendMessage', {
          chat_id: chatId,
          text: `📊 <b>Huntly Quota Status</b>
Plan: <b>${tierLabel}</b>
Daily Alerts: <b>${user.dailyAlertsSent} / ${quotaMax} used</b>
Referrals: <b>${user.referralCount} / 2 friends joined</b>
Referral Code: <code>${user.referralCode}</code> (Share: ${APP_URL}/?ref=${user.referralCode})`,
          parse_mode: 'HTML',
        });
      }
      return;
    }

    // 5. /help
    if (text === '/help') {
      await callTelegramApi('sendMessage', {
        chat_id: chatId,
        text: `🤖 <b>Huntly Job Bot Commands:</b>
/quota - Check daily alert counter & referral progress
/pause - Temporarily pause alerts
/resume - Reactivate live alerts
/help - View this guide

Open your full dashboard at <b>${APP_URL}/radar</b>`,
        parse_mode: 'HTML',
      });
      return;
    }
  }

  // Handle Inline Callback Buttons
  if (update.callback_query) {
    const cb = update.callback_query;
    const data = cb.data || '';
    const fromId = cb.from?.id?.toString();
    const chatId = cb.message?.chat?.id?.toString();

    if (!fromId || !chatId) return;

    // Verify that callback_query.from.id matches the paired User.telegramChatId
    const user = await prisma.user.findFirst({
      where: { telegramChatId: fromId },
    });

    if (!user || user.telegramChatId !== chatId) {
      await callTelegramApi('answerCallbackQuery', {
        callback_query_id: cb.id,
        text: 'Unauthorized action.',
        show_alert: true,
      });
      return;
    }

    if (data.startsWith('save:')) {
      const jobId = data.replace('save:', '').trim();
      const feedOwned = await prisma.userJobFeed.findUnique({
        where: { userId_jobId: { userId: user.id, jobId } },
      });
      const jobExists = await prisma.job.findUnique({ where: { id: jobId } });

      if (jobExists && (feedOwned || user.id)) {
        await prisma.userJobFeed.upsert({
          where: { userId_jobId: { userId: user.id, jobId } },
          update: { status: 'saved' },
          create: { userId: user.id, jobId, status: 'saved' },
        });
        await callTelegramApi('answerCallbackQuery', {
          callback_query_id: cb.id,
          text: '⭐ Job saved to your Desktop Kanban!',
        });
      }
    } else if (data.startsWith('pitch:')) {
      const jobId = data.replace('pitch:', '').trim();
      const feedOwned = await prisma.userJobFeed.findUnique({
        where: { userId_jobId: { userId: user.id, jobId } },
      });
      const job = await prisma.job.findUnique({ where: { id: jobId } });
      if (!feedOwned && !job) return;

      await callTelegramApi('answerCallbackQuery', {
        callback_query_id: cb.id,
        text: '📝 Pitch generated! Check below.',
      });
      if (job) {
        await callTelegramApi('sendMessage', {
          chat_id: chatId,
          text: `📝 <b>Quick Outreach Pitch for ${job.company}:</b>\n\n<i>"Hi ${job.company} Team, I came across your ${job.title} role. With hands-on experience in full-stack architecture and rapid deployment, I'd love to discuss how I can contribute to your immediate roadmap. Here is my profile: ${APP_URL}/radar"</i>`,
          parse_mode: 'HTML',
        });
      }
    } else if (data.startsWith('mute:')) {
      const jobId = data.replace('mute:', '').trim();
      await prisma.userJobFeed.updateMany({
        where: { userId: user.id, jobId },
        data: { status: 'dismissed' },
      });
      await callTelegramApi('answerCallbackQuery', {
        callback_query_id: cb.id,
        text: '🔇 Similar jobs muted.',
      });
    }
  }
}

/**
 * Long Polling loop for local development without ngrok
 */
let isPolling = false;
export function startDevLongPolling() {
  const mode = process.env.TELEGRAM_MODE || (process.env.NODE_ENV === 'development' ? 'polling' : 'webhook');
  if (isPolling || mode !== 'polling' || !BOT_TOKEN || BOT_TOKEN.includes('mock')) {
    return;
  }

  isPolling = true;
  let offset = 0;
  console.log('🤖 Telegram Bot dev long polling started...');

  const poll = async () => {
    try {
      const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/getUpdates?offset=${offset}&timeout=20`);
      const data = await res.json();
      if (data.ok && Array.isArray(data.result)) {
        for (const update of data.result) {
          offset = update.update_id + 1;
          await processTelegramUpdate(update);
        }
      }
    } catch (err) {
      // transient network error, retry
    } finally {
      if (isPolling) {
        setTimeout(poll, 1000);
      }
    }
  };

  poll();
}
