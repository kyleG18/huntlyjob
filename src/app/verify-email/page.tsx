'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Check, AlertTriangle, Loader2, ArrowRight } from 'lucide-react';

export default function VerifyEmailPage() {
  const { update } = useSession();
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [message, setMessage] = useState('Verifying your email address...');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');

    if (!token) {
      setStatus('error');
      setMessage('Missing verification token. Please use the link from your email.');
      return;
    }

    (async () => {
      try {
        const res = await fetch('/api/auth/verify-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setStatus('error');
          setMessage(data.error || 'This verification link is invalid or has expired.');
          return;
        }
        await update().catch(() => undefined);
        setStatus('success');
        setMessage('Your email address is now verified.');
      } catch {
        setStatus('error');
        setMessage('Unable to verify email right now. Please try again.');
      }
    })();
  }, [update]);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] p-7 text-center shadow-sm space-y-4">
        <div className="w-11 h-11 rounded-2xl mx-auto flex items-center justify-center bg-zinc-100 dark:bg-zinc-900">
          {status === 'verifying' && <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />}
          {status === 'success' && <Check className="w-5 h-5 text-emerald-500" />}
          {status === 'error' && <AlertTriangle className="w-5 h-5 text-amber-500" />}
        </div>

        <div>
          <h1 className="text-lg font-bold">
            {status === 'verifying'
              ? 'Verifying email...'
              : status === 'success'
                ? 'Email verified'
                : 'Verification failed'}
          </h1>
          <p className="text-sm text-zinc-500 mt-1">{message}</p>
        </div>

        {status !== 'verifying' && (
          <div className="pt-2">
            <Link
              href={status === 'success' ? '/radar' : '/?auth=signin'}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
            >
              <span>{status === 'success' ? 'Continue to Huntly' : 'Back to Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
