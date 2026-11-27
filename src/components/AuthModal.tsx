'use client';

import React, { useState } from 'react';
import { signIn } from 'next-auth/react';
import { X, Mail, Lock, Eye, EyeOff, ArrowRight, ShieldCheck, User } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'signin' | 'signup';
}

// After any successful sign-in, always go through /onboarding. The middleware sends users
// who already finished setup straight on to /radar. Hard navigation so the new cookie is seen.
const POST_AUTH_URL = '/onboarding';

export function AuthModal({
  isOpen,
  onClose,
  initialMode = 'signup',
}: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [forgotMode, setForgotMode] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);

  if (!isOpen) return null;

  const isLocalDev =
    typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1'].includes(window.location.hostname);

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setAuthError(null);
    try {
      await signIn('google', { callbackUrl: POST_AUTH_URL });
    } catch (err: any) {
      setAuthError(err?.message || 'Failed to connect to Google');
      setIsLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    if (password.length < 8) {
      setAuthError('Password must be at least 8 characters');
      return;
    }

    setIsLoading(true);
    setAuthError(null);

    try {
      const cleanEmail = email.trim().toLowerCase();

      if (mode === 'signup') {
        const reg = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: name.trim() || undefined, email: cleanEmail, password }),
        });
        const regData = await reg.json().catch(() => ({}));
        if (!reg.ok) {
          setAuthError(regData.error || 'Could not create your account');
          setIsLoading(false);
          return;
        }
      }

      const res = await signIn('credentials', {
        email: cleanEmail,
        password,
        redirect: false,
      });

      if (!res || res.error) {
        setAuthError('Invalid email or password');
        setIsLoading(false);
        return;
      }

      window.location.href = POST_AUTH_URL;
    } catch (err: any) {
      setAuthError(err?.message || 'Sign in failed');
      setIsLoading(false);
    }
  };

  const handleQuickDevLogin = async (targetEmail: string) => {
    if (!isLocalDev) return;
    setIsLoading(true);
    setAuthError(null);
    try {
      await signIn('dev-login', {
        email: targetEmail,
        redirect: false,
      });
      window.location.href = POST_AUTH_URL;
    } catch (err: any) {
      setAuthError(err?.message || 'Dev login failed');
      setIsLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setIsLoading(true);
    setAuthError(null);
    setResetMessage(null);
    setDevResetUrl(null);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(data.error || 'Unable to send reset link.');
      } else {
        setResetMessage(
          data.message || 'If an account exists for that email, a password reset link has been sent.'
        );
        if (data.devPreviewUrl) setDevResetUrl(data.devPreviewUrl);
      }
    } catch {
      setAuthError('Unable to send reset link right now.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md rounded-2xl bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 pt-6 pb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-600 flex items-center justify-center shadow-sm shadow-emerald-600/25">
              <svg width="18" height="18" viewBox="0 0 16 16" fill="none" className="text-white">
                <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.45" />
                <circle cx="8" cy="8" r="3" stroke="currentColor" strokeWidth="1.5" />
                <circle cx="8" cy="8" r="1.2" fill="currentColor" />
              </svg>
            </div>
            <div>
              <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-50">
                {mode === 'signup' ? 'Create your Huntly account' : 'Welcome back to Huntly'}
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {mode === 'signup'
                  ? 'Get early alerts before jobs flood on LinkedIn'
                  : 'Access your saved jobs, alerts, and tracker'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Auth Mode Tabs */}
        <div className="px-6 pt-1 pb-3">
          <div className="grid grid-cols-2 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setAuthError(null);
              }}
              className={`py-1.5 rounded-lg transition-all ${
                mode === 'signup'
                  ? 'bg-white dark:bg-[#18181B] text-zinc-900 dark:text-white shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'
              }`}
            >
              Sign Up
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setAuthError(null);
              }}
              className={`py-1.5 rounded-lg transition-all ${
                mode === 'signin'
                  ? 'bg-white dark:bg-[#18181B] text-zinc-900 dark:text-white shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'
              }`}
            >
              Log In
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="px-6 pb-6 space-y-4">
          {authError && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs">
              {authError}
            </div>
          )}

          {/* 1. TOP: Credentials Form or Forgot Password Request */}
          {forgotMode ? (
            <form onSubmit={handleForgotSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Account Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {resetMessage && (
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs space-y-1.5">
                  <p>{resetMessage}</p>
                  {devResetUrl && (
                    <a
                      href={devResetUrl}
                      className="inline-block font-semibold underline text-emerald-600 dark:text-emerald-400"
                    >
                      Open local reset link →
                    </a>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm shadow-emerald-600/25"
              >
                <span>{isLoading ? 'Sending link...' : 'Send Reset Link'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setForgotMode(false);
                  setAuthError(null);
                  setResetMessage(null);
                  setDevResetUrl(null);
                }}
                className="w-full text-center text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 pt-1"
              >
                ← Back to Log In
              </button>
            </form>
          ) : (
            <form onSubmit={handleEmailSubmit} className="space-y-3">
              {mode === 'signup' && (
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Alex Morgan"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Work Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Password
                  </label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setForgotMode(true);
                        setAuthError(null);
                        setResetMessage(null);
                        setDevResetUrl(null);
                      }}
                      className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? 'Create a password (min. 8 chars)' : '••••••••'}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm shadow-emerald-600/25 mt-2"
              >
                <span>
                  {isLoading
                    ? 'Signing in...'
                    : mode === 'signup'
                      ? 'Create Free Account'
                      : 'Sign In to Huntly'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* 2. DIVIDER */}
          <div className="relative flex items-center justify-center pt-1">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-zinc-200 dark:border-zinc-800" />
            </div>
            <span className="relative px-3 bg-white dark:bg-[#111113] text-[11px] font-mono uppercase tracking-wider text-zinc-400">
              or continue with
            </span>
          </div>

          {/* 3. BOTTOM: Google Auth Button */}
          <button
            type="button"
            disabled={isLoading}
            onClick={handleGoogleSignIn}
            className="w-full h-11 px-4 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800/80 text-zinc-800 dark:text-zinc-200 font-semibold text-sm flex items-center justify-center gap-3 transition-colors shadow-sm"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3h3.86c2.26-2.09 3.68-5.17 3.68-9.1z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.34 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.13-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          {/* Developer Quick Fast Login (localhost only) */}
          {isLocalDev && (
            <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
              <div className="flex items-center justify-between text-[11px] text-zinc-500">
                <span className="font-mono">⚡ Test accounts:</span>
                <div className="flex items-center gap-2 font-medium">
                  <button
                    type="button"
                    onClick={() => handleQuickDevLogin('alex.morgan@example.com')}
                    className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                  >
                    Alex (Free)
                  </button>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => handleQuickDevLogin('sarah.chen@example.com')}
                    className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                  >
                    Sarah (Pro)
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Trust badge */}
          <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Passwords are stored as one-way hashes</span>
          </div>
        </div>
      </div>
    </div>
  );
}
