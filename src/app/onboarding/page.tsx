'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useCurrency } from '@/components/Providers';
import { useToast } from '@/components/Toast';
import {
  ArrowRight,
  ArrowLeft,
  Check,
  Upload,
  Send,
  Briefcase,
  FileText,
  CreditCard,
  Bell,
  Loader2,
} from 'lucide-react';

const STEPS = [
  { label: 'Job preferences', icon: Briefcase },
  { label: 'Resume', icon: FileText },
  { label: 'Plan', icon: CreditCard },
  { label: 'Alerts', icon: Bell },
];

const ROLE_CHIPS = [
  'React',
  'Next.js',
  'TypeScript',
  'Node.js',
  'Python / AI',
  'Product Designer',
  'Virtual Assistant',
];

const TIMEZONES = [
  'Asia/Manila',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Europe/London',
  'America/New_York',
  'America/Los_Angeles',
  'UTC',
];

type PlanId = 'free' | 'sprint_pass' | 'pro_monthly' | 'bundle_90d';

const PLANS: {
  id: PlanId;
  name: string;
  usd: string;
  php: string;
  period: string;
  perks: string[];
  badge?: string;
}[] = [
  {
    id: 'free',
    name: 'Free',
    usd: '$0',
    php: '₱0',
    period: 'forever',
    perks: ['10 job alerts per day', '2 active alert rules', '1 tailored resume / month'],
  },
  {
    id: 'sprint_pass',
    name: '7-Day Sprint',
    usd: '$7',
    php: '₱199',
    period: '/ 7 days',
    perks: ['Unlimited alerts for 7 days', '10 tailored resumes', '3 AI interview sessions'],
  },
  {
    id: 'pro_monthly',
    name: 'Pro Monthly',
    usd: '$19',
    php: '₱499',
    period: '/ month',
    badge: 'Popular',
    perks: ['Unlimited instant alerts', 'Unlimited tailored resumes', 'Unlimited AI interview prep'],
  },
  {
    id: 'bundle_90d',
    name: '3-Month Pass',
    usd: '$39',
    php: '₱999',
    period: '/ 90 days',
    badge: 'Save 32%',
    perks: ['Everything in Pro', 'One payment', 'No auto-renewal'],
  },
];

const inputClass =
  'w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500';

export default function OnboardingPage() {
  const { update } = useSession();
  const { currency } = useCurrency();
  const { showToast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState(0);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  // Step 1
  const [role, setRole] = useState('');
  const [workSetup, setWorkSetup] = useState('remote_global');
  const [minSalary, setMinSalary] = useState('75000');
  const [hasScout, setHasScout] = useState(false);

  // Step 2
  const [hasResume, setHasResume] = useState(false);
  const [resumeName, setResumeName] = useState('');

  // Step 3
  const [plan, setPlan] = useState<PlanId>('free');
  const [currentPlan, setCurrentPlan] = useState<string>('free');

  // Step 4
  const [timezone, setTimezone] = useState('Asia/Manila');
  const [quietOn, setQuietOn] = useState(false);
  const [quietStart, setQuietStart] = useState('22:00');
  const [quietEnd, setQuietEnd] = useState('08:00');
  const [telegramLinked, setTelegramLinked] = useState(false);
  const [telegramUrl, setTelegramUrl] = useState('');

  const isLocalDev =
    typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1'].includes(window.location.hostname);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/user/onboarding');
        const data = await res.json();
        if (data.success) {
          setStep(Math.min(Math.max(data.onboardingStep || 0, 0), 3));
          setHasScout(data.hasScout);
          setHasResume(data.hasResume);
          setTelegramLinked(data.telegramLinked);
          setCurrentPlan(data.planTier);
        }
        const s = await fetch('/api/user/settings');
        const sd = await s.json();
        if (sd.success) {
          setTimezone(sd.user.timezone || 'Asia/Manila');
          setTelegramUrl(`https://t.me/${sd.botUsername}?start=${sd.user.telegramLinkToken || ''}`);
        }
      } catch {
        /* wizard still usable with defaults */
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const saveStep = (n: number) =>
    fetch('/api/user/onboarding', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ step: n }),
    }).catch(() => undefined);

  const goTo = (n: number) => {
    setStep(n);
    saveStep(n);
  };

  const finish = async () => {
    setBusy(true);
    try {
      if (timezone || quietOn) {
        await fetch('/api/user/settings', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            timezone,
            quietHoursStart: quietOn ? quietStart : null,
            quietHoursEnd: quietOn ? quietEnd : null,
            preferredCurrency: currency,
          }),
        });
      }
      const res = await fetch('/api/user/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ complete: true }),
      });
      if (!res.ok) throw new Error('Could not complete setup');
      await update(); // refresh JWT so middleware sees onboardingCompletedAt
      window.location.href = '/radar';
    } catch {
      showToast({ type: 'error', title: 'Could not finish setup', message: 'Please try again.' });
      setBusy(false);
    }
  };

  const skipAll = () => finish();

  const handleStep1 = async () => {
    const keywords = role
      .split(/[,\n]+/)
      .map((k) => k.trim())
      .filter((k) => k.length > 0)
      .slice(0, 20);

    if (keywords.length === 0) {
      showToast({ type: 'warning', title: 'Add a role or skill', message: 'Pick at least one chip or type a role.' });
      return;
    }

    setBusy(true);
    try {
      if (!hasScout) {
        const res = await fetch('/api/scouts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: `${keywords[0]} Watcher`.slice(0, 120),
            includeKeywords: keywords,
            workSetup,
            minSalaryUsd: parseInt(minSalary, 10),
            channels: { telegram: true, email: true, push: false },
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast({ type: 'error', title: 'Could not create alert', message: data.error || 'Try again.' });
          setBusy(false);
          return;
        }
        setHasScout(true);
      }
      goTo(1);
    } catch {
      showToast({ type: 'error', title: 'Could not create alert' });
    }
    setBusy(false);
  };

  const handleResumeFile = async (file: File) => {
    setBusy(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/resume/upload', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) {
        showToast({ type: 'error', title: 'Resume upload failed', message: data.error || 'Try another file.' });
      } else {
        setHasResume(true);
        setResumeName(file.name);
        showToast({ type: 'success', title: 'Resume saved' });
      }
    } catch {
      showToast({ type: 'error', title: 'Resume upload failed' });
    }
    setBusy(false);
  };

  const handlePlanContinue = async () => {
    if (plan === 'free' || plan === currentPlan) {
      goTo(3);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/payments/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planTier: plan, currency, simulateSuccess: isLocalDev }),
      });
      const data = await res.json();
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }
      if (data.success) {
        setCurrentPlan(plan);
        showToast({
          type: 'success',
          title: data.simulated ? 'Plan activated (test mode)' : 'Plan activated',
        });
        goTo(3);
      } else {
        showToast({
          type: 'error',
          title: 'Payment unavailable',
          message: data.error || 'You can upgrade later from Settings.',
        });
      }
    } catch {
      showToast({ type: 'error', title: 'Payment unavailable' });
    }
    setBusy(false);
  };

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-[#09090B]">
        <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100">
      <header className="h-14 max-w-3xl mx-auto px-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-600 flex items-center justify-center">
            <svg width="18" height="18" viewBox="0 0 16 16" fill="none" className="text-white">
              <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.45" />
              <circle cx="8" cy="8" r="3" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="8" cy="8" r="1.2" fill="currentColor" />
            </svg>
          </div>
          <span className="font-bold text-base tracking-tight">Huntly</span>
        </div>
        <button
          onClick={skipAll}
          disabled={busy}
          className="text-xs font-medium text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
        >
          Skip setup
        </button>
      </header>

      <main className="max-w-3xl mx-auto px-4 pb-16 pt-4">
        {/* Progress */}
        <ol className="grid grid-cols-4 gap-2 mb-8">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            const done = i < step;
            const active = i === step;
            return (
              <li key={s.label} className="flex flex-col gap-2">
                <div
                  className={`h-1 rounded-full ${
                    done || active ? 'bg-emerald-500' : 'bg-zinc-200 dark:bg-zinc-800'
                  }`}
                />
                <div
                  className={`flex items-center gap-1.5 text-[11px] font-medium ${
                    active
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : done
                        ? 'text-zinc-600 dark:text-zinc-300'
                        : 'text-zinc-400'
                  }`}
                >
                  {done ? <Check className="w-3.5 h-3.5" /> : <Icon className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{s.label}</span>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-5 sm:p-7 shadow-sm">
          {step === 0 && (
            <section className="space-y-5">
              <div>
                <h1 className="text-xl font-bold">What jobs should we watch for?</h1>
                <p className="text-sm text-zinc-500 mt-1">
                  We&apos;ll create your first job alert from this. You can change it any time.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5">Target roles &amp; skills</label>
                <input
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g. Senior Full Stack, Next.js, TypeScript"
                  className={inputClass}
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {ROLE_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() =>
                        setRole((prev) =>
                          prev.split(',').map((p) => p.trim()).includes(chip)
                            ? prev
                            : prev
                              ? `${prev}, ${chip}`
                              : chip
                        )
                      }
                      className="px-2.5 py-1 rounded-full text-[11px] font-medium border border-zinc-200 dark:border-zinc-800 hover:border-emerald-500 hover:text-emerald-600 bg-zinc-100/70 dark:bg-zinc-800/60 text-zinc-600 dark:text-zinc-300 transition-colors"
                    >
                      + {chip}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1.5">Work location</label>
                  <select value={workSetup} onChange={(e) => setWorkSetup(e.target.value)} className={inputClass}>
                    <option value="remote_global">Remote Worldwide</option>
                    <option value="remote_regional">Remote APAC / PH</option>
                    <option value="hybrid">Hybrid</option>
                    <option value="any">Any location</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5">Minimum salary (USD / yr)</label>
                  <select value={minSalary} onChange={(e) => setMinSalary(e.target.value)} className={inputClass}>
                    <option value="0">No minimum</option>
                    <option value="30000">$30,000</option>
                    <option value="50000">$50,000</option>
                    <option value="75000">$75,000</option>
                    <option value="100000">$100,000</option>
                    <option value="150000">$150,000+</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={handleStep1}
                  disabled={busy}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-60"
                >
                  <span>{busy ? 'Saving...' : 'Continue'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </section>
          )}

          {step === 1 && (
            <section className="space-y-5">
              <div>
                <h1 className="text-xl font-bold">Add your resume</h1>
                <p className="text-sm text-zinc-500 mt-1">
                  Optional. We use it to score how well each job matches you. PDF, DOCX or TXT, up to 5 MB.
                </p>
              </div>

              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.docx,.txt"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleResumeFile(f);
                }}
              />
              <button
                onClick={() => fileRef.current?.click()}
                disabled={busy}
                className="w-full rounded-xl border-2 border-dashed border-zinc-300 dark:border-zinc-700 hover:border-emerald-500 py-10 flex flex-col items-center gap-2 text-sm text-zinc-500 transition-colors"
              >
                {hasResume ? (
                  <>
                    <Check className="w-6 h-6 text-emerald-500" />
                    <span className="font-medium text-zinc-800 dark:text-zinc-200">
                      {resumeName || 'Resume on file'}
                    </span>
                    <span className="text-xs">Click to replace</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-6 h-6" />
                    <span className="font-medium">{busy ? 'Uploading...' : 'Click to upload your resume'}</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-between">
                <button onClick={() => goTo(0)} className="text-sm text-zinc-500 flex items-center gap-1.5">
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
                <button
                  onClick={() => goTo(2)}
                  disabled={busy}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center gap-2"
                >
                  <span>{hasResume ? 'Continue' : 'Skip for now'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </section>
          )}

          {step === 2 && (
            <section className="space-y-5">
              <div>
                <h1 className="text-xl font-bold">Choose your plan</h1>
                <p className="text-sm text-zinc-500 mt-1">
                  Start free and upgrade whenever you like.
                  {isLocalDev && ' (Local test mode: paid plans activate instantly without payment.)'}
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                {PLANS.map((p) => {
                  const selected = plan === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPlan(p.id)}
                      className={`text-left p-4 rounded-xl border-2 transition-colors ${
                        selected
                          ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-500/5'
                          : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">{p.name}</span>
                        {p.badge && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                            {p.badge}
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 flex items-baseline gap-1">
                        <span className="text-2xl font-bold">{currency === 'USD' ? p.usd : p.php}</span>
                        <span className="text-xs text-zinc-400">{p.period}</span>
                      </div>
                      <ul className="mt-3 space-y-1.5 text-xs text-zinc-600 dark:text-zinc-400">
                        {p.perks.map((perk) => (
                          <li key={perk} className="flex items-center gap-2">
                            <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            <span>{perk}</span>
                          </li>
                        ))}
                      </ul>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between">
                <button onClick={() => goTo(1)} className="text-sm text-zinc-500 flex items-center gap-1.5">
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
                <button
                  onClick={handlePlanContinue}
                  disabled={busy}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-60"
                >
                  <span>
                    {busy ? 'Working...' : plan === 'free' ? 'Continue with Free' : 'Continue'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </section>
          )}

          {step === 3 && (
            <section className="space-y-5">
              <div>
                <h1 className="text-xl font-bold">How should we alert you?</h1>
                <p className="text-sm text-zinc-500 mt-1">
                  Telegram is the fastest. You&apos;ll also get email alerts on the address you signed up with.
                </p>
              </div>

              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold flex items-center gap-2">
                    <Send className="w-4 h-4 text-sky-500" /> Telegram
                    {telegramLinked && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600">
                        Connected
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-500 mt-1">
                    Open the bot and press Start to link your account. You can do this later in Settings.
                  </p>
                </div>
                {!telegramLinked && telegramUrl && (
                  <a
                    href={telegramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-white text-xs font-semibold"
                  >
                    Connect
                  </a>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1.5">Your timezone</label>
                  <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className={inputClass}>
                    {Array.from(new Set([timezone, ...TIMEZONES])).map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1.5">Quiet hours</label>
                  <label className="flex items-center gap-2 text-sm py-2.5">
                    <input type="checkbox" checked={quietOn} onChange={(e) => setQuietOn(e.target.checked)} />
                    <span>Pause alerts overnight</span>
                  </label>
                </div>
              </div>

              {quietOn && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1.5">From</label>
                    <input type="time" value={quietStart} onChange={(e) => setQuietStart(e.target.value)} className={inputClass} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1.5">Until</label>
                    <input type="time" value={quietEnd} onChange={(e) => setQuietEnd(e.target.value)} className={inputClass} />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between">
                <button onClick={() => goTo(2)} className="text-sm text-zinc-500 flex items-center gap-1.5">
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
                <button
                  onClick={finish}
                  disabled={busy}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-60"
                >
                  <span>{busy ? 'Finishing...' : 'Finish & see my jobs'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </section>
          )}
        </div>

        <p className="text-center text-xs text-zinc-400 mt-5">
          Step {step + 1} of {STEPS.length} ·{' '}
          <Link href="/radar" className="hover:underline">
            I&apos;ll do this later
          </Link>
        </p>
      </main>
    </div>
  );
}
