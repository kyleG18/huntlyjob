'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Navbar } from '@/components/Navbar';
import { HeroBackground } from '@/components/HeroBackground';
import { AlertModal } from '@/components/AlertModal';
import { AuthModal } from '@/components/AuthModal';
import { useCurrency } from '@/components/Providers';
import { ScoreRing, CompanyMonogram } from '@/components/ScoreRing';
import { formatSalary } from '@/lib/utils';
import {
  ArrowRight,
  Search,
  Check,
  Bell,
  FileText,
  Sparkles,
  Share2,
  MapPin,
  AlertTriangle,
} from 'lucide-react';

interface PreviewJob {
  id: string;
  title: string;
  company: string;
  companyLogoUrl?: string;
  location: string;
  workSetup: string;
  salaryDisplay?: string;
  salaryMinUsd?: number;
  sourceName: string;
  sourceType: string;
  repostCount60d: number;
  previewScore: number;
  matchedSkills: string[];
}

export default function LandingPage() {
  const { currency, setCurrency } = useCurrency();
  const [roleInput, setRoleInput] = useState('Full Stack');
  const [setupFilter, setSetupFilter] = useState('all');
  const [previewJobs, setPreviewJobs] = useState<PreviewJob[]>([]);
  const { data: session } = useSession();
  const [isLoadingJobs, setIsLoadingJobs] = useState(false);
  const [isAlertModalOpen, setIsAlertModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup'>('signup');

  const handleCreateAlertClick = () => {
    if (!session) {
      setAuthModalMode('signup');
      setIsAuthModalOpen(true);
    } else {
      setIsAlertModalOpen(true);
    }
  };

  const fetchPreviewJobs = async (role = roleInput, setup = setupFilter) => {
    setIsLoadingJobs(true);
    try {
      const res = await fetch(
        `/api/public/preview-jobs?role=${encodeURIComponent(role)}&setup=${
          setup === 'all' ? '' : setup
        }`
      );
      const data = await res.json();
      if (data.jobs) {
        setPreviewJobs(data.jobs);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingJobs(false);
    }
  };

  useEffect(() => {
    fetchPreviewJobs();

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const authParam = params.get('auth');
      if (authParam === 'signin' || authParam === 'signup') {
        setAuthModalMode(authParam);
        setIsAuthModalOpen(true);
      }
    }
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchPreviewJobs(roleInput, setupFilter);
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100 flex flex-col">
      <Navbar />

      {/* HERO SECTION WITH INTERACTIVE RADAR PRISM BACKGROUND */}
      <HeroBackground>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-xs font-medium text-emerald-700 dark:text-emerald-400 mb-6">
            <span className="w-2 h-2 rounded-full bg-emerald-500 status-dot-live" />
            <span>Get the Latest Job Listing With Huntly</span>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-zinc-900 dark:text-white max-w-3xl mx-auto leading-[1.1]">
            Stop refreshing job boards.{' '}
            <span className="text-emerald-600 dark:text-emerald-400">
              Let Huntly alert you first.
            </span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-zinc-600 dark:text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            We check company career pages directly, score matches against your resume, flag
            reposted ghost jobs, and send instant Telegram alerts so you can apply early.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={handleCreateAlertClick}
              className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm flex items-center gap-2 shadow-sm shadow-emerald-600/20 transition-colors"
            >
              <span>Create Free Job Alert</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <Link
              href="/radar"
              className="px-6 py-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-semibold text-sm transition-colors"
            >
              Browse Live Jobs
            </Link>
          </div>
        </div>

        {/* LIVE JOB PREVIEW */}
        <div className="mt-14 max-w-5xl mx-auto px-4 sm:px-6">
          <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#111113] p-4 sm:p-6 shadow-sm">
            <form
              onSubmit={handleSearchSubmit}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-6"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={roleInput}
                  onChange={(e) => setRoleInput(e.target.value)}
                  placeholder="Try: Full Stack, React, Python, AI..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              <select
                value={setupFilter}
                onChange={(e) => {
                  setSetupFilter(e.target.value);
                  fetchPreviewJobs(roleInput, e.target.value);
                }}
                className="px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm text-zinc-700 dark:text-zinc-200 focus:outline-none"
              >
                <option value="all">All Remote Regions</option>
                <option value="remote_global">Remote Worldwide</option>
                <option value="remote_regional">Remote Regional / APAC</option>
              </select>

              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-semibold text-sm hover:opacity-90 transition-opacity"
              >
                Search Jobs
              </button>
            </form>

            {isLoadingJobs ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-28 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 animate-pulse"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {previewJobs.slice(0, 4).map((job) => (
                  <Link
                    key={job.id}
                    href="/radar"
                    className="p-4 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 hover:border-emerald-500/60 transition-all flex items-start justify-between gap-3 group"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <CompanyMonogram company={job.company} size="md" />
                      <div className="min-w-0">
                        <h3 className="font-semibold text-sm text-zinc-900 dark:text-zinc-100 group-hover:text-emerald-600 transition-colors truncate">
                          {job.title}
                        </h3>
                        <p className="text-xs text-zinc-500 mt-0.5 flex items-center gap-1.5 truncate">
                          <span className="font-medium text-zinc-700 dark:text-zinc-300">
                            {job.company}
                          </span>
                          <span>·</span>
                          <span className="flex items-center gap-0.5 truncate">
                            <MapPin className="w-3 h-3 shrink-0" />
                            {job.location}
                          </span>
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                            {formatSalary(job.salaryMinUsd, currency)}
                          </span>
                          {job.repostCount60d >= 3 && (
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" />
                              Reposted {job.repostCount60d}x
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0">
                      <ScoreRing score={job.previewScore} size={36} />
                    </div>
                  </Link>
                ))}
              </div>
            )}

            <div className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-zinc-200/70 dark:border-zinc-800">
              <span className="text-xs text-zinc-500">
                Showing live sample matches. Create an alert to get notified on Telegram automatically.
              </span>
              <button
                onClick={handleCreateAlertClick}
                className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
              >
                <span>Activate alerts in 1 click</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </HeroBackground>

      {/* HOW HUNTLY WORKS (3 SIMPLE STEPS) */}
      <section className="py-16 border-b border-zinc-200/80 dark:border-zinc-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-white">
              Everything you need to land your next role
            </h2>
            <p className="text-sm text-zinc-500 mt-2">
              Simple tools that guide you from finding the right opening to acing the interview.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-white dark:bg-[#111113] border border-zinc-200/80 dark:border-zinc-800 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <Bell className="w-5 h-5" />
              </div>
              <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                1. Instant Job Alerts
              </h3>
              <p className="text-sm text-zinc-500 leading-relaxed">
                Get pinged on Telegram within minutes when companies post matching roles—and skip
                recycled ghost jobs automatically.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white dark:bg-[#111113] border border-zinc-200/80 dark:border-zinc-800 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                2. 1-Click Resume Tailor
              </h3>
              <p className="text-sm text-zinc-500 leading-relaxed">
                Customize your summary and bullet points for any job description in one click,
                highlighting your real matching experience.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-white dark:bg-[#111113] border border-zinc-200/80 dark:border-zinc-800 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                3. AI Interview Coach
              </h3>
              <p className="text-sm text-zinc-500 leading-relaxed">
                Move a job to Interview in your tracker to practice 8 tailored questions with voice
                dictation and instant STAR feedback.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SIMPLE DUAL-CURRENCY PRICING */}
      <section className="py-16 bg-white dark:bg-[#09090B]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-white">
                Simple, flexible pricing
              </h2>
              <p className="text-sm text-zinc-500 mt-1">
                Start free forever, or unlock unlimited alerts while you&apos;re actively interviewing.
              </p>
            </div>

            <div className="inline-flex items-center p-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 text-xs font-medium self-start">
              <button
                onClick={() => setCurrency('USD')}
                className={`px-3.5 py-1.5 rounded-lg transition-all ${
                  currency === 'USD'
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-sm'
                    : 'text-zinc-500'
                }`}
              >
                USD ($)
              </button>
              <button
                onClick={() => setCurrency('PHP')}
                className={`px-3.5 py-1.5 rounded-lg transition-all ${
                  currency === 'PHP'
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-sm'
                    : 'text-zinc-500'
                }`}
              >
                PHP (₱)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Free */}
            <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between">
              <div>
                <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Free</div>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-3xl font-bold">{currency === 'USD' ? '$0' : '₱0'}</span>
                  <span className="text-xs text-zinc-400">/ forever</span>
                </div>
                <ul className="mt-5 space-y-2.5 text-xs text-zinc-600 dark:text-zinc-400">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-zinc-400 shrink-0" />
                    <span>10 job alerts per day</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-zinc-400 shrink-0" />
                    <span>2 active alert rules</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-zinc-400 shrink-0" />
                    <span>1 tailored resume / month</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-zinc-400 shrink-0" />
                    <span>Track up to 15 jobs</span>
                  </li>
                </ul>
              </div>
              <button
                onClick={handleCreateAlertClick}
                className="mt-6 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-semibold text-center transition-colors"
              >
                Get Started Free
              </button>
            </div>

            {/* 7-Day Sprint */}
            <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    7-Day Sprint
                  </span>
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                    One-time
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-3xl font-bold">{currency === 'USD' ? '$7' : '₱199'}</span>
                  <span className="text-xs text-zinc-400">/ 7 days</span>
                </div>
                <ul className="mt-5 space-y-2.5 text-xs text-zinc-600 dark:text-zinc-400">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Unlimited alerts for 7 days</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>10 tailored resumes</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>3 AI interview sessions</span>
                  </li>
                </ul>
              </div>
              <Link
                href="/settings"
                className="mt-6 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-semibold text-center transition-colors"
              >
                Start 7-Day Sprint
              </Link>
            </div>

            {/* Pro Monthly */}
            <div className="p-5 rounded-2xl border-2 border-emerald-500 bg-emerald-50/30 dark:bg-emerald-500/5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    Pro Monthly
                  </span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                    Popular
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-3xl font-bold">{currency === 'USD' ? '$19' : '₱499'}</span>
                  <span className="text-xs text-zinc-400">/ month</span>
                </div>
                <ul className="mt-5 space-y-2.5 text-xs text-zinc-700 dark:text-zinc-300">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Unlimited instant alerts</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Direct company page filters</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Unlimited tailored resumes</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Unlimited AI interview prep</span>
                  </li>
                </ul>
              </div>
              <Link
                href="/settings"
                className="mt-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold text-center transition-colors"
              >
                Go Pro Monthly
              </Link>
            </div>

            {/* 90-Day Bundle */}
            <div className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    3-Month Pass
                  </span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300">
                    Save 32%
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-3xl font-bold">{currency === 'USD' ? '$39' : '₱999'}</span>
                  <span className="text-xs text-zinc-400">/ 90 days</span>
                </div>
                <ul className="mt-5 space-y-2.5 text-xs text-zinc-600 dark:text-zinc-400">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>All Pro features included</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Single one-time payment</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>No auto-renewal surprises</span>
                  </li>
                </ul>
              </div>
              <Link
                href="/settings"
                className="mt-6 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-semibold text-center transition-colors"
              >
                Get 3-Month Pass
              </Link>
            </div>
          </div>

          {/* Friendly Referral Banner */}
          <div className="mt-8 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-[#111113] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <Share2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Invite 2 friends, get 14 days of Pro free
                </div>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Share your referral link from Settings to unlock unlimited alerts automatically.
                </p>
              </div>
            </div>
            <Link
              href="/settings"
              className="px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors"
            >
              <span>Get Invite Link</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* SIMPLE FOOTER */}
      <footer className="mt-auto py-8 px-4 sm:px-6 border-t border-zinc-200/80 dark:border-zinc-800 text-xs text-zinc-500">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="font-semibold text-zinc-800 dark:text-zinc-200">
            Huntly · gethuntly.com
          </div>
          <div className="flex items-center gap-4">
            <span>Telegram: @HuntlyJobsBot</span>
            <span>·</span>
            <span>alerts@gethuntly.com</span>
          </div>
        </div>
      </footer>

      <AlertModal
        isOpen={isAlertModalOpen}
        onClose={() => setIsAlertModalOpen(false)}
        defaultRole={roleInput}
        defaultSetup={setupFilter === 'all' ? 'remote_global' : setupFilter}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        initialMode={authModalMode}
      />
    </div>
  );
}
