'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession, signIn } from 'next-auth/react';
import { X, ArrowRight, Check, Terminal } from 'lucide-react';

interface AlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultRole?: string;
  defaultSetup?: string;
}

export function AlertModal({
  isOpen,
  onClose,
  defaultRole = 'Senior Full Stack Engineer',
  defaultSetup = 'remote_global',
}: AlertModalProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const [role, setRole] = useState(defaultRole);
  const [workSetup, setWorkSetup] = useState(defaultSetup);
  const [destination, setDestination] = useState('');
  const [minSalary, setMinSalary] = useState('100000');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (session?.user?.email && !destination) {
      setDestination(session.user.email);
    }
  }, [session, destination]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (!session) {
        const email = destination.includes('@') ? destination : 'alex.morgan@example.com';
        await signIn('dev-login', { email, redirect: false });
      }

      const keywords = role.split(/[\s,]+/).filter((k) => k.length > 2);
      await fetch('/api/scouts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `${role} Watcher`,
          includeKeywords: keywords,
          workSetup,
          minSalaryUsd: parseInt(minSalary, 10),
          channels: {
            telegram: !destination.includes('@'),
            email: destination.includes('@'),
            push: true,
          },
        }),
      });

      setIsSuccess(true);
      setTimeout(() => {
        onClose();
        router.push('/radar');
      }, 1000);
    } catch (err) {
      console.error(err);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-2xl bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden">
        {/* Top Modal Header */}
        <div className="px-5 py-4 border-b border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between bg-zinc-50/70 dark:bg-zinc-900/40">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-emerald-600" />
            <h3 className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
              Create Free Job Alert
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isSuccess ? (
          <div className="p-8 text-center space-y-2">
            <div className="w-10 h-10 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center mx-auto">
              <Check className="w-5 h-5" />
            </div>
            <h4 className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
              Job Alert Active!
            </h4>
            <p className="text-xs text-zinc-500">
              Taking you to your live job matches...
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Target Role &amp; Skills
              </label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Senior Full Stack, Next.js, TypeScript"
                required
                className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
              />
              {/* Quick Pick Chips */}
              <div className="flex flex-wrap gap-1.5 mt-2">
                {[
                  'React',
                  'Next.js',
                  'TypeScript',
                  'Node.js',
                  'Python / AI',
                  'Product Designer',
                  'Virtual Assistant',
                ].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => {
                      if (!role.includes(chip)) {
                        setRole((prev) => (prev ? `${prev}, ${chip}` : chip));
                      }
                    }}
                    className="px-2.5 py-1 rounded-full text-[11px] font-medium border border-zinc-200 dark:border-zinc-800 hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400 bg-zinc-100/70 dark:bg-zinc-800/60 text-zinc-600 dark:text-zinc-300 transition-colors"
                  >
                    + {chip}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Work Location
                </label>
                <select
                  value={workSetup}
                  onChange={(e) => setWorkSetup(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none"
                >
                  <option value="remote_global">Remote Worldwide</option>
                  <option value="remote_regional">Remote APAC / PH</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="any">Any Location</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Minimum Salary
                </label>
                <select
                  value={minSalary}
                  onChange={(e) => setMinSalary(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none"
                >
                  <option value="75000">$75,000 / yr</option>
                  <option value="100000">$100,000 / yr</option>
                  <option value="120000">$120,000 / yr</option>
                  <option value="150000">$150,000+ / yr</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                Where should we send alerts?
              </label>
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="@telegram_username or your@email.com"
                className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
              />
              <p className="text-[11px] text-zinc-500 mt-1.5">
                Free plan includes up to 10 instant job alerts per day.
              </p>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <span>{isSubmitting ? 'Creating Alert...' : 'Start Free Job Alerts'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
