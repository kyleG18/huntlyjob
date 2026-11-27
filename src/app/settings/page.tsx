'use client';

import React, { useState, useEffect } from 'react';
import { Navbar } from '@/components/Navbar';
import { useCurrency } from '@/components/Providers';
import { useToast } from '@/components/Toast';
import {
  Copy,
  Check,
  ArrowUpRight,
  Send,
  Sparkles,
  Bot,
  Bell,
  Lock,
} from 'lucide-react';

export default function SettingsPage() {
  const { currency, setCurrency } = useCurrency();
  const { showToast } = useToast();
  const [user, setUser] = useState<any>(null);
  const [botUsername, setBotUsername] = useState('HuntlyJobsBot');
  const [isLoading, setIsLoading] = useState(true);

  const [quietHoursStart, setQuietHoursStart] = useState('22:00');
  const [quietHoursEnd, setQuietHoursEnd] = useState('08:00');
  const [timezone, setTimezone] = useState('Asia/Manila');
  const [alertsPaused, setAlertsPaused] = useState(false);

  const [copyTokenSuccess, setCopyTokenSuccess] = useState(false);
  const [copyRefSuccess, setCopyRefSuccess] = useState(false);
  const [testAlertStatus, setTestAlertStatus] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const fetchSettings = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/user/settings');
      const data = await res.json();
      if (data.user) {
        setUser(data.user);
        setBotUsername(data.botUsername || 'HuntlyJobsBot');
        setQuietHoursStart(data.user.quietHoursStart || '22:00');
        setQuietHoursEnd(data.user.quietHoursEnd || '08:00');
        setTimezone(data.user.timezone || 'Asia/Manila');
        setAlertsPaused(data.user.alertsPaused || false);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSavePreferences = async () => {
    setIsSaving(true);
    try {
      const res = await fetch('/api/user/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quietHoursStart,
          quietHoursEnd,
          timezone,
          alertsPaused,
          preferredCurrency: currency,
        }),
      });
      const data = await res.json();
      if (data.user) {
        setUser(data.user);
        showToast({
          type: 'success',
          title: 'Settings Saved',
          message: 'Quiet hours, timezone, and delivery preferences updated.',
        });
      }
    } catch (err) {
      console.error(err);
      showToast({ type: 'error', title: 'Save Failed', message: 'Could not update settings.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSendTestAlert = async () => {
    setTestAlertStatus('Dispatching test payload...');
    try {
      const res = await fetch('/api/user/test-alert', { method: 'POST' });
      const data = await res.json();
      if (data.dispatched) {
        setTestAlertStatus('Dispatched test payload to linked Telegram handle.');
        showToast({
          type: 'success',
          title: 'Telegram Alert Sent!',
          message: 'Check @HuntlyJobsBot on Telegram for your test job alert card.',
        });
      } else {
        setTestAlertStatus(data.message || 'Telegram endpoint not linked.');
        showToast({
          type: 'warning',
          title: 'Telegram Not Connected',
          message: 'Please link your Telegram handle using the button below first.',
        });
      }
    } catch (err) {
      setTestAlertStatus('Failed to dispatch test payload.');
      showToast({ type: 'error', title: 'Dispatch Error' });
    }
    setTimeout(() => setTestAlertStatus(null), 5000);
  };

  const handleSimulateUpgrade = async (planTier: string) => {
    try {
      const res = await fetch('/api/payments/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planTier,
          currency,
          simulateSuccess: true,
        }),
      });
      const data = await res.json();
      if (data.user) {
        setUser(data.user);
        showToast({
          type: 'success',
          title: '🎉 Plan Upgraded!',
          message: `Your account is now on ${planTier.toUpperCase()} with unlimited scouts.`,
        });
      }
    } catch (err) {
      console.error(err);
      showToast({ type: 'error', title: 'Upgrade Failed' });
    }
  };

  const handleSimulateReferral = async () => {
    try {
      const res = await fetch('/api/user/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ simulateReferral: true }),
      });
      const data = await res.json();
      if (data.user) {
        setUser(data.user);
        showToast({
          type: 'info',
          title: 'Simulated Referral Added',
          message: `Referral count: ${data.user.referralCount} / 2 required for free Pro.`,
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const telegramPairUrl = `https://t.me/${botUsername}?start=${user?.telegramLinkToken || ''}`;
  const referralShareUrl = `https://gethuntly.com/?ref=${user?.referralCode || ''}`;

  return (
    <div className="min-h-screen bg-canvas-light dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100 flex flex-col">
      <Navbar />

      <main className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 flex-1 space-y-6">
        <div className="pb-5 border-b border-zinc-200/80 dark:border-zinc-800/80">
          <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
            Workspace Configuration
          </div>
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-zinc-950 dark:text-zinc-50 mt-0.5">
            Integrations, Schedule &amp; Entitlements
          </h1>
        </div>

        {/* 1. TELEGRAM BOT PAIRING */}
        <div className="surface-card rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                  Telegram Bot Webhook (@{botUsername})
                </h3>
                {user?.telegramChatId ? (
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Connected ({user.telegramUsername || user.telegramChatId})
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-zinc-100 dark:bg-zinc-800 text-zinc-500">
                    Unpaired
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                Bind your Telegram client via 1-tap deep linking to receive sub-5-minute ATS dispatches.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleSendTestAlert}
                className="h-8 px-3 rounded-md border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-mono flex items-center gap-1.5 transition-colors"
              >
                <Send className="w-3 h-3" />
                <span>Test Ping</span>
              </button>

              <a
                href={telegramPairUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-8 px-3 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 hover:opacity-90 text-xs font-medium flex items-center gap-1 transition-opacity"
              >
                <span>Connect Telegram</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {testAlertStatus && (
            <div className="p-2.5 rounded-md border border-emerald-500/25 bg-emerald-500/5 text-xs font-mono text-emerald-500">
              {testAlertStatus}
            </div>
          )}

          <div className="p-3 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/50 flex items-center justify-between gap-3 font-mono text-xs">
            <code className="text-zinc-600 dark:text-zinc-300 text-[11px] truncate">
              {telegramPairUrl}
            </code>
            <button
              onClick={() => {
                navigator.clipboard.writeText(telegramPairUrl);
                setCopyTokenSuccess(true);
                setTimeout(() => setCopyTokenSuccess(false), 2000);
                showToast({
                  type: 'info',
                  title: 'Telegram Deep Link Copied',
                  message: 'Open in Telegram or send /start to @HuntlyJobsBot',
                });
              }}
              className="h-7 px-2.5 rounded border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-[11px] flex items-center gap-1 shrink-0"
            >
              {copyTokenSuccess ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
              <span>{copyTokenSuccess ? 'Copied' : 'Copy URI'}</span>
            </button>
          </div>
        </div>

        {/* 2. QUIET HOURS SCHEDULER */}
        <div className="surface-card rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                Quiet Hours &amp; Dispatch Window
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Suppress outbound notifications during off-hours while continuing background ingestion.
              </p>
            </div>
            <button
              onClick={handleSavePreferences}
              disabled={isSaving}
              className="h-8 px-3 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-medium hover:opacity-90 transition-opacity"
            >
              {isSaving ? 'Saving...' : 'Save Window'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1">
                Window Start
              </label>
              <input
                type="time"
                value={quietHoursStart}
                onChange={(e) => setQuietHoursStart(e.target.value)}
                className="w-full px-3 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-xs font-mono focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1">
                Window End
              </label>
              <input
                type="time"
                value={quietHoursEnd}
                onChange={(e) => setQuietHoursEnd(e.target.value)}
                className="w-full px-3 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-xs font-mono focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1">
                Timezone
              </label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-xs font-mono focus:outline-none"
              >
                <option value="Asia/Manila">Asia/Manila (GMT+8)</option>
                <option value="America/New_York">America/New_York (EST)</option>
                <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
                <option value="Europe/London">Europe/London (GMT)</option>
              </select>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between border-t border-zinc-100 dark:border-zinc-800/80">
            <div>
              <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200 block">
                Suspend All Outbound Dispatches
              </span>
              <span className="text-[11px] text-zinc-400 font-mono">
                Matches continue routing to Radar inbox silently.
              </span>
            </div>
            <button
              onClick={() => setAlertsPaused(!alertsPaused)}
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                alertsPaused ? 'bg-amber-500' : 'bg-zinc-300 dark:bg-zinc-800'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                  alertsPaused ? 'translate-x-4' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        {/* 3. BILLING & ENTITLEMENTS */}
        <div className="surface-card rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                  Subscription Tier
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200/80 dark:border-zinc-700">
                  {user?.planTier || 'free'}
                </span>
              </div>
              <p className="text-xs text-zinc-500 font-mono mt-0.5">
                Daily Dispatch Usage: {user?.dailyAlertsSent || 8} / {user?.planTier === 'free' ? 10 : '∞'}
              </p>
            </div>

            <div className="inline-flex items-center p-0.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 font-mono text-xs">
              <button
                onClick={() => setCurrency('USD')}
                className={`px-2.5 py-1 rounded transition-all ${
                  currency === 'USD'
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-medium shadow-sm'
                    : 'text-zinc-500'
                }`}
              >
                USD ($)
              </button>
              <button
                onClick={() => setCurrency('PHP')}
                className={`px-2.5 py-1 rounded transition-all ${
                  currency === 'PHP'
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-medium shadow-sm'
                    : 'text-zinc-500'
                }`}
              >
                PHP (₱)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className="p-4 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-900/40 flex flex-col justify-between space-y-3">
              <div>
                <div className="text-xs font-medium text-zinc-900 dark:text-zinc-100">7-Day Sprint Pass</div>
                <div className="text-lg font-semibold font-mono mt-1">
                  {currency === 'USD' ? '$7' : '₱199'}
                </div>
                <div className="text-[11px] text-zinc-500 mt-0.5">168h Pro access · One-time</div>
              </div>
              <button
                onClick={() => handleSimulateUpgrade('sprint_pass')}
                className="w-full h-8 rounded border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-medium transition-colors"
              >
                Activate Sprint
              </button>
            </div>

            <div className="p-4 rounded-lg border border-emerald-500/30 bg-emerald-500/5 flex flex-col justify-between space-y-3">
              <div>
                <div className="text-xs font-medium text-zinc-900 dark:text-zinc-100">Pro Monthly</div>
                <div className="text-lg font-semibold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
                  {currency === 'USD' ? '$19/mo' : '₱499/mo'}
                </div>
                <div className="text-[11px] text-zinc-500 mt-0.5">Unlimited ATS + AI Suite</div>
              </div>
              <button
                onClick={() => handleSimulateUpgrade('pro_monthly')}
                className="w-full h-8 rounded bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-medium hover:opacity-90 transition-opacity"
              >
                Select Pro Monthly
              </button>
            </div>

            <div className="p-4 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-900/40 flex flex-col justify-between space-y-3">
              <div>
                <div className="text-xs font-medium text-zinc-900 dark:text-zinc-100">90-Day Bundle</div>
                <div className="text-lg font-semibold font-mono mt-1">
                  {currency === 'USD' ? '$39' : '₱999'}
                </div>
                <div className="text-[11px] text-zinc-500 mt-0.5">32% savings · One-time</div>
              </div>
              <button
                onClick={() => handleSimulateUpgrade('bundle_90d')}
                className="w-full h-8 rounded border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-medium transition-colors"
              >
                Select 90d Bundle
              </button>
            </div>
          </div>
        </div>

        {/* 4. REFERRAL LEDGER */}
        <div className="surface-card rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                2-Friend Pro Referral Ledger
              </h3>
              <p className="text-xs text-zinc-500 font-mono mt-0.5">
                Verified Referrals: {user?.referralCount || 1} / 2 (Unlocks 14 days Pro Instant Alerts)
              </p>
            </div>

            <button
              onClick={handleSimulateReferral}
              className="h-7 px-2.5 rounded border border-zinc-200 dark:border-zinc-800 text-[11px] font-mono text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              Simulate Referral Event
            </button>
          </div>

          <div className="p-3 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/50 flex items-center justify-between gap-3 font-mono text-xs">
            <code className="text-zinc-700 dark:text-zinc-300 text-[11px] truncate">
              {referralShareUrl}
            </code>
            <button
              onClick={() => {
                navigator.clipboard.writeText(referralShareUrl);
                setCopyRefSuccess(true);
                setTimeout(() => setCopyRefSuccess(false), 2000);
                showToast({
                  type: 'info',
                  title: 'Referral Invite URL Copied',
                  message: 'Share with friends to earn 1 free month of Huntly Pro!',
                });
              }}
              className="h-7 px-2.5 rounded border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-[11px] flex items-center gap-1 shrink-0"
            >
              {copyRefSuccess ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
              <span>{copyRefSuccess ? 'Copied' : 'Copy Invite'}</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
