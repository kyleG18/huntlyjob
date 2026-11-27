'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession, signIn, signOut } from 'next-auth/react';
import { useCurrency } from './Providers';
import { AuthModal } from './AuthModal';
import {
  Briefcase,
  Bell,
  Kanban,
  FileText,
  Settings,
  Sun,
  Moon,
  ChevronDown,
  ArrowRight,
  LogOut,
  Check,
  User,
  LogIn,
} from 'lucide-react';

interface NavbarProps {
  onOpenAuth?: (mode: 'signin' | 'signup') => void;
}

export function Navbar({ onOpenAuth }: NavbarProps = {}) {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const { currency, setCurrency } = useCurrency();
  const [isDark, setIsDark] = useState(false);
  const [devMenuOpen, setDevMenuOpen] = useState(false);
  const [isLocalDev, setIsLocalDev] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [resendingVerify, setResendingVerify] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState<string | null>(null);
  const [devVerifyLink, setDevVerifyLink] = useState<string | null>(null);

  const handleResendVerify = async () => {
    setResendingVerify(true);
    setVerifyNotice(null);
    try {
      const res = await fetch('/api/auth/verify-email', { method: 'PUT' });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setVerifyNotice(data.simulated ? 'Verification link ready (local dev):' : 'Verification email sent!');
        if (data.devPreviewUrl) setDevVerifyLink(data.devPreviewUrl);
      } else {
        setVerifyNotice(data.error || 'Could not send verification email.');
      }
    } catch {
      setVerifyNotice('Could not send verification email.');
    } finally {
      setResendingVerify(false);
    }
  };

  const openAuth = (mode: 'signin' | 'signup') => {
    if (onOpenAuth) {
      onOpenAuth(mode);
    } else {
      setAuthMode(mode);
      setIsAuthOpen(true);
    }
  };

  const handleNavClick = (e: React.MouseEvent, href: string) => {
    if (!session && href !== '/radar' && href !== '/') {
      e.preventDefault();
      openAuth('signin');
    }
  };

  const isWorkspace = pathname !== '/';

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:5000';
    const host = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : 'localhost';
    const isLocalHost =
      process.env.NODE_ENV === 'development' &&
      (host === 'localhost' ||
        host === '127.0.0.1' ||
        host.endsWith('.test') ||
        appUrl.includes('localhost') ||
        appUrl.includes('127.0.0.1') ||
        appUrl.includes('.test'));

    setIsLocalDev(isLocalHost);
  }, []);

  const toggleTheme = () => {
    if (document.documentElement.classList.contains('dark')) {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('huntly_theme', 'light');
      setIsDark(false);
    } else {
      document.documentElement.classList.add('dark');
      localStorage.setItem('huntly_theme', 'dark');
      setIsDark(true);
    }
  };

  const handleDevLogin = async (email: string) => {
    if (!isLocalDev) return;
    setDevMenuOpen(false);
    await signIn('dev-login', { email, redirect: false });
    window.location.reload();
  };

  const navLinks = [
    { href: '/radar', label: 'Jobs', icon: Briefcase },
    { href: '/scouts', label: 'Job Alerts', icon: Bell },
    { href: '/tracker', label: 'Applications', icon: Kanban },
    { href: '/resume', label: 'Resume', icon: FileText },
    { href: '/settings', label: 'Settings', icon: Settings },
  ];

  const currentUserEmail = session?.user?.email || '';
  const currentUserName = session?.user?.name || (session?.user?.email ? session.user.email.split('@')[0] : 'Guest');
  const currentPlan = (session?.user as any)?.planTier || 'free';

  return (
    <header className="sticky top-0 z-50 w-full border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/95 dark:bg-[#09090B]/95 backdrop-blur-md">
      <div className="h-14 max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
        {/* Left: Brand Logo */}
        <Link href={session ? '/radar' : '/'} className="flex items-center gap-2.5 group shrink-0">
          <div className="w-8 h-8 rounded-xl bg-emerald-600 flex items-center justify-center shadow-sm shadow-emerald-600/20">
            <svg width="18" height="18" viewBox="0 0 16 16" fill="none" className="text-white">
              <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.45" />
              <circle cx="8" cy="8" r="3" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="8" cy="8" r="1.2" fill="currentColor" />
            </svg>
          </div>
          <span className="font-bold text-base tracking-tight text-zinc-900 dark:text-zinc-50">
            Huntly
          </span>
        </Link>

        {/* Center: Clean Everyday Navigation */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100/70 dark:hover:bg-zinc-800/60'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right: Currency, Theme & Account */}
        <div className="flex items-center gap-2.5">
          {/* Currency Pill */}
          <div className="inline-flex items-center p-0.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-900 text-xs font-medium">
            <button
              onClick={() => setCurrency('USD')}
              className={`px-2.5 py-1 rounded-md transition-all ${
                currency === 'USD'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300'
              }`}
            >
              $ USD
            </button>
            <button
              onClick={() => setCurrency('PHP')}
              className={`px-2.5 py-1 rounded-md transition-all ${
                currency === 'PHP'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300'
              }`}
            >
              ₱ PHP
            </button>
          </div>

          {/* Theme Switcher */}
          <button
            onClick={toggleTheme}
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 transition-colors"
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Profile / Account Switcher if logged in, or Log In / Sign Up buttons if guest */}
          {session ? (
            <div className="relative">
            <button
              onClick={() => setDevMenuOpen(!devMenuOpen)}
              className="h-8 flex items-center gap-2 pl-2 pr-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800/80 text-sm transition-colors"
            >
              <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[11px] font-semibold">
                {currentUserName[0]}
              </div>
              <span className="font-medium text-xs text-zinc-800 dark:text-zinc-200 hidden sm:inline">
                {currentUserName.split(' ')[0]}
              </span>
              <span
                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                  currentPlan === 'free'
                    ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                    : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {currentPlan === 'free' ? 'Free' : 'Pro'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
            </button>

            {devMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setDevMenuOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-64 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] shadow-xl p-2 z-50">
                  {isLocalDev ? (
                    <>
                      <div className="px-2.5 py-1.5 border-b border-zinc-100 dark:border-zinc-800/80 mb-1.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
                          <User className="w-3.5 h-3.5" />
                          <span>Switch Test Account</span>
                        </div>
                      </div>

                      <button
                        onClick={() => handleDevLogin('alex.morgan@example.com')}
                        className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800/70 flex items-center justify-between text-xs transition-colors"
                      >
                        <div>
                          <div className="font-medium text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                            <span>Alex Morgan</span>
                            {currentUserEmail === 'alex.morgan@example.com' && (
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                            )}
                          </div>
                          <div className="text-[11px] text-zinc-500 mt-0.5">
                            Free Plan · 8/10 daily alerts
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                          Free
                        </span>
                      </button>

                      <button
                        onClick={() => handleDevLogin('sarah.chen@example.com')}
                        className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800/70 flex items-center justify-between text-xs transition-colors mt-0.5"
                      >
                        <div>
                          <div className="font-medium text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                            <span>Sarah Chen</span>
                            {currentUserEmail === 'sarah.chen@example.com' && (
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                            )}
                          </div>
                          <div className="text-[11px] text-zinc-500 mt-0.5">
                            Pro Monthly · Unlimited
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                          Pro
                        </span>
                      </button>
                    </>
                  ) : (
                    <div className="px-2.5 py-2 border-b border-zinc-100 dark:border-zinc-800/80 mb-1">
                      <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        {currentUserName}
                      </div>
                      <div className="text-xs text-zinc-500 truncate">
                        {session?.user?.email || 'Not signed in'}
                      </div>
                    </div>
                  )}

                  <div className="mt-1.5 pt-1.5 border-t border-zinc-100 dark:border-zinc-800/80">
                    <button
                      onClick={() => signOut()}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-zinc-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 flex items-center gap-2 transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              onClick={() => openAuth('signin')}
              className="text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white px-2.5 sm:px-3 py-1.5 rounded-lg transition-colors"
            >
              Log In
            </button>
            <button
              onClick={() => openAuth('signup')}
              className="h-8 px-3 sm:px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors shadow-sm shadow-emerald-600/20"
            >
              Sign Up
            </button>
          </div>
        )}

          {!isWorkspace && (
            <Link
              href="/radar"
              className="hidden sm:inline-flex h-8 items-center gap-1.5 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors shadow-sm"
            >
              <span>Browse Jobs</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>

      {session && !(session.user as any)?.onboardingCompletedAt && (
        <div className="bg-emerald-50 dark:bg-emerald-500/10 border-b border-emerald-200/70 dark:border-emerald-500/20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-1.5 flex items-center justify-between gap-3 text-xs">
            <span className="text-emerald-800 dark:text-emerald-300">
              Finish setting up Huntly: pick your plan and alert preferences.
            </span>
            <Link
              href="/onboarding"
              className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              Finish setup →
            </Link>
          </div>
        </div>
      )}

      {session &&
        Boolean((session.user as any)?.onboardingCompletedAt) &&
        !(session.user as any)?.emailVerifiedAt && (
          <div className="bg-amber-50 dark:bg-amber-500/10 border-b border-amber-200/70 dark:border-amber-500/20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-amber-800 dark:text-amber-300">
                {verifyNotice || 'Verify your email address to enable email job alerts and secure your account.'}
                {devVerifyLink && (
                  <>
                    {' '}
                    <a
                      href={devVerifyLink}
                      className="underline font-semibold text-amber-900 dark:text-amber-200"
                    >
                      Open verification link →
                    </a>
                  </>
                )}
              </span>
              <button
                type="button"
                disabled={resendingVerify}
                onClick={handleResendVerify}
                className="font-semibold text-amber-800 dark:text-amber-300 hover:underline whitespace-nowrap disabled:opacity-60"
              >
                {resendingVerify ? 'Sending...' : 'Resend link'}
              </button>
            </div>
          </div>
        )}

      {/* Mobile Navigation Bar */}
      <nav className="md:hidden border-t border-zinc-200/70 dark:border-zinc-800/70 px-3 py-1.5 flex items-center gap-1 overflow-x-auto bg-zinc-50/70 dark:bg-zinc-900/50">
        {navLinks.map((link) => {
          const Icon = link.icon;
          const isActive = pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <Link
              key={link.href}
              href={link.href}
              onClick={(e) => handleNavClick(e, link.href)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                isActive
                  ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{link.label}</span>
            </Link>
          );
        })}
      </nav>

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        initialMode={authMode}
      />
    </header>
  );
}
