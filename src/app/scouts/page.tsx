'use client';

import React, { useState, useEffect } from 'react';
import { Navbar } from '@/components/Navbar';
import { useToast } from '@/components/Toast';
import {
  SlidersHorizontal,
  Plus,
  Trash2,
  X,
  Bell,
  Mail,
  Lock,
  Check,
  Building,
} from 'lucide-react';

interface ScoutRule {
  id: string;
  title: string;
  includeKeywords: string[];
  excludeKeywords: string[];
  workSetup: string;
  minSalaryUsd: number | null;
  directAtsOnly: boolean;
  channels: {
    telegram: boolean;
    email: boolean;
    push: boolean;
  };
  isActive: boolean;
  _count?: {
    userJobFeeds: number;
  };
}

export default function ScoutsPage() {
  const { showToast } = useToast();
  const [scouts, setScouts] = useState<ScoutRule[]>([]);
  const [planTier, setPlanTier] = useState('free');
  const [maxScouts, setMaxScouts] = useState(2);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [keywordInput, setKeywordInput] = useState('');
  const [includeKeywords, setIncludeKeywords] = useState<string[]>([]);
  const [excludeKeywordInput, setExcludeKeywordInput] = useState('');
  const [excludeKeywords, setExcludeKeywords] = useState<string[]>([]);
  const [workSetup, setWorkSetup] = useState('remote_global');
  const [minSalaryUsd, setMinSalaryUsd] = useState('100000');
  const [directAtsOnly, setDirectAtsOnly] = useState(false);
  const [channels, setChannels] = useState({ telegram: true, email: true, push: false });

  const fetchScouts = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/scouts');
      const data = await res.json();
      if (data.scouts) {
        setScouts(data.scouts);
        setPlanTier(data.planTier);
        setMaxScouts(data.maxScouts);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchScouts();
  }, []);

  const handleToggleActive = async (id: string, current: boolean) => {
    try {
      await fetch('/api/scouts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, isActive: !current }),
      });
      setScouts((prev) =>
        prev.map((s) => (s.id === id ? { ...s, isActive: !current } : s))
      );
      showToast({
        type: 'info',
        title: !current ? 'Watcher Activated' : 'Watcher Paused',
        message: !current ? 'Alerts will resume monitoring ATS jobs.' : 'Alerts paused for this watcher.',
      });
    } catch (err) {
      console.error(err);
      showToast({ type: 'error', title: 'Update Failed', message: 'Could not toggle watcher.' });
    }
  };

  const handleDeleteScout = async (id: string) => {
    if (!confirm('Delete this watcher rule?')) return;
    try {
      await fetch(`/api/scouts?id=${id}`, { method: 'DELETE' });
      setScouts((prev) => prev.filter((s) => s.id !== id));
      showToast({
        type: 'warning',
        title: 'Watcher Deleted',
        message: 'The alert rule has been removed from your radar.',
      });
    } catch (err) {
      console.error(err);
      showToast({ type: 'error', title: 'Deletion Failed', message: 'Could not delete watcher.' });
    }
  };

  const handleAddIncludeKeyword = () => {
    if (keywordInput.trim() && !includeKeywords.includes(keywordInput.trim())) {
      setIncludeKeywords([...includeKeywords, keywordInput.trim()]);
      setKeywordInput('');
    }
  };

  const handleAddExcludeKeyword = () => {
    if (excludeKeywordInput.trim() && !excludeKeywords.includes(excludeKeywordInput.trim())) {
      setExcludeKeywords([...excludeKeywords, excludeKeywordInput.trim()]);
      setExcludeKeywordInput('');
    }
  };

  const handleCreateScout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (includeKeywords.length === 0 && keywordInput.trim()) {
      includeKeywords.push(keywordInput.trim());
    }

    try {
      const res = await fetch('/api/scouts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          includeKeywords,
          excludeKeywords,
          workSetup,
          minSalaryUsd: parseInt(minSalaryUsd, 10),
          directAtsOnly,
          channels,
        }),
      });

      const data = await res.json();
      if (data.scout) {
        setIsModalOpen(false);
        setTitle('');
        setIncludeKeywords([]);
        setExcludeKeywords([]);
        fetchScouts();
        showToast({
          type: 'success',
          title: 'Watcher Created!',
          message: `Monitoring ${title || 'new role'} across direct ATS feeds.`,
        });
      } else if (data.error) {
        showToast({ type: 'error', title: 'Error', message: data.error });
      }
    } catch (err) {
      console.error(err);
      showToast({ type: 'error', title: 'Failed to create watcher' });
    }
  };

  return (
    <div className="min-h-screen bg-canvas-light dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100 flex flex-col">
      <Navbar />

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 flex-1">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-zinc-200/80 dark:border-zinc-800/80">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              Job Alerts
            </h1>
            <p className="text-sm text-zinc-500 mt-1">
              Get notified immediately when new jobs match your target roles and salary.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] flex items-center gap-1.5 text-xs text-zinc-500">
              <span>Alerts Used:</span>
              <span className="text-zinc-900 dark:text-zinc-100 font-semibold">
                {scouts.length} / {maxScouts === 999 ? 'Unlimited' : maxScouts}
              </span>
            </span>
            <button
              onClick={() => setIsModalOpen(true)}
              disabled={planTier === 'free' && scouts.length >= maxScouts}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-40 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Create Job Alert</span>
            </button>
          </div>
        </div>

        {/* Watchers Grid */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {isLoading ? (
            <div className="col-span-2 py-20 text-center text-xs font-mono text-zinc-400">
              Loading watcher configurations...
            </div>
          ) : scouts.length === 0 ? (
            <div className="col-span-2 surface-card rounded-xl py-16 text-center text-xs font-mono text-zinc-400">
              No active watchers configured.
            </div>
          ) : (
            scouts.map((scout) => (
              <div
                key={scout.id}
                className={`surface-card rounded-xl p-5 flex flex-col justify-between transition-opacity ${
                  scout.isActive ? '' : 'opacity-60'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            scout.isActive ? 'bg-emerald-500 status-dot-live' : 'bg-zinc-400'
                          }`}
                        />
                        <h3 className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                          {scout.title}
                        </h3>
                        {scout.directAtsOnly && (
                          <span className="px-1.5 py-0.5 rounded text-[9.5px] font-mono uppercase bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border border-zinc-200/80 dark:border-zinc-700">
                            Direct Company Page
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-mono text-zinc-500 mt-1">
                        {scout.workSetup === 'remote_global' ? 'Remote Worldwide' : 'Remote APAC'} · Floor: $
                        {scout.minSalaryUsd?.toLocaleString() || 'Any'}/yr
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleToggleActive(scout.id, scout.isActive)}
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                          scout.isActive ? 'bg-emerald-500' : 'bg-zinc-300 dark:bg-zinc-800'
                        }`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                            scout.isActive ? 'translate-x-4' : 'translate-x-1'
                          }`}
                        />
                      </button>
                      <button
                        onClick={() => handleDeleteScout(scout.id)}
                        className="p-1 rounded text-zinc-400 hover:text-rose-500 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Positive Keywords */}
                  <div className="mt-4">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                      Match Tokens
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(scout.includeKeywords || []).map((k) => (
                        <span
                          key={k}
                          className="px-2 py-0.5 rounded text-[11px] font-mono bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-zinc-200/60 dark:border-zinc-800"
                        >
                          {k}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Negative Exclusions */}
                  {(scout.excludeKeywords || []).length > 0 && (
                    <div className="mt-3">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                        Excluded Tokens
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {scout.excludeKeywords.map((k) => (
                          <span
                            key={k}
                            className="px-2 py-0.5 rounded text-[11px] font-mono bg-rose-500/10 text-rose-500 border border-rose-500/20"
                          >
                            -{k}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Telemetry Footer */}
                <div className="mt-5 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between text-[11px] font-mono text-zinc-400">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex items-center gap-1 ${
                        scout.channels?.telegram ? 'text-zinc-700 dark:text-zinc-300' : 'opacity-40'
                      }`}
                    >
                      <Bell className="w-3 h-3" /> Telegram
                    </span>
                    <span
                      className={`flex items-center gap-1 ${
                        scout.channels?.email ? 'text-zinc-700 dark:text-zinc-300' : 'opacity-40'
                      }`}
                    >
                      <Mail className="w-3 h-3" /> Email
                    </span>
                  </div>
                  <span>{scout._count?.userJobFeeds || 0} signals matched</span>
                </div>
              </div>
            ))
          )}
        </div>
      </main>

      {/* CREATE WATCHER MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-2xl bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between bg-zinc-50/70 dark:bg-zinc-900/40">
              <h3 className="font-semibold text-sm text-zinc-900 dark:text-zinc-100">
                New Job Alert
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateScout} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Alert Name
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Senior Full Stack Global"
                  required
                  className="w-full px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                  Required Keywords (Press Enter to add)
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={keywordInput}
                    onChange={(e) => setKeywordInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddIncludeKeyword();
                      }
                    }}
                    placeholder="Next.js, TypeScript"
                    className="flex-1 px-3 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-xs focus:outline-none font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleAddIncludeKeyword}
                    className="px-3 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 text-xs font-mono"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {includeKeywords.map((k) => (
                    <span
                      key={k}
                      className="px-2 py-0.5 rounded text-[11px] font-mono bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 flex items-center gap-1"
                    >
                      {k}
                      <button
                        type="button"
                        onClick={() => setIncludeKeywords(includeKeywords.filter((x) => x !== k))}
                      >
                        &times;
                      </button>
                    </span>
                  ))}
                </div>

                {/* Popular Keyword Suggestions */}
                <div className="mt-2.5">
                  <span className="text-[10px] font-mono text-zinc-400 block mb-1">
                    Quick add popular skills:
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {[
                      'React',
                      'Next.js',
                      'TypeScript',
                      'Node.js',
                      'Python',
                      'Tailwind',
                      'AI / LLM',
                      'Product Designer',
                      'Virtual Assistant',
                    ].map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => {
                          if (!includeKeywords.includes(chip)) {
                            setIncludeKeywords([...includeKeywords, chip]);
                          }
                        }}
                        className="px-1.5 py-0.5 rounded text-[10px] font-mono border border-zinc-200 dark:border-zinc-800 hover:border-emerald-500 hover:text-emerald-500 bg-zinc-100/60 dark:bg-zinc-800/60 text-zinc-600 dark:text-zinc-400 transition-colors"
                      >
                        + {chip}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Keywords to Exclude
                  </label>
                  {planTier === 'free' && (
                    <span className="text-[11px] font-medium text-zinc-400 flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Pro
                    </span>
                  )}
                </div>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={excludeKeywordInput}
                    onChange={(e) => setExcludeKeywordInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddExcludeKeyword();
                      }
                    }}
                    disabled={planTier === 'free'}
                    placeholder="-Intern, -Unpaid"
                    className="flex-1 px-3 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-xs disabled:opacity-40 font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleAddExcludeKeyword}
                    disabled={planTier === 'free'}
                    className="px-3 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 text-xs font-mono disabled:opacity-40"
                  >
                    Add
                  </button>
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
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-sm"
                  >
                    <option value="remote_global">Remote Worldwide</option>
                    <option value="remote_regional">Remote APAC</option>
                    <option value="hybrid">Hybrid</option>
                    <option value="any">Any</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Minimum Salary (USD)
                  </label>
                  <input
                    type="number"
                    value={minSalaryUsd}
                    onChange={(e) => setMinSalaryUsd(e.target.value)}
                    step="10000"
                    className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40">
                <div>
                  <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200 block">
                    Direct Company Pages Only
                  </span>
                  <span className="text-[10px] text-zinc-400 font-mono">
                    Skip job board aggregators; monitor company career pages (Greenhouse, Lever)
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={directAtsOnly}
                  onChange={(e) => setDirectAtsOnly(e.target.checked)}
                  className="rounded border-zinc-300 dark:border-zinc-700 h-4 w-4"
                />
              </div>

              <button
                type="submit"
                className="w-full h-9 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 font-medium text-xs transition-opacity hover:opacity-90"
              >
                Save Watcher
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
