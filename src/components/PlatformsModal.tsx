'use client';

import React, { useState } from 'react';
import { JOB_PLATFORMS, PlatformCategory } from '@/lib/platforms';
import { getSafeHref } from '@/lib/utils';
import { X, ExternalLink, Search, Radio, Globe } from 'lucide-react';

interface PlatformsModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultQuery?: string;
}

const CATEGORIES: Array<{ id: PlatformCategory; title: string }> = [
  { id: 'remote_boards', title: 'Dedicated Remote Job Boards' },
  { id: 'filipino_remote', title: 'Direct-Hire for Filipino Remote Workers' },
  { id: 'freelance_gig', title: 'Freelance & Gig Marketplaces' },
  { id: 'major_boards', title: 'Major Job Boards (Remote Filter)' },
];

export function PlatformsModal({ isOpen, onClose, defaultQuery = '' }: PlatformsModalProps) {
  const [query, setQuery] = useState(defaultQuery || 'React Next.js');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="relative w-full max-w-3xl rounded-2xl bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 shadow-2xl max-h-[88vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/70 dark:bg-zinc-900/40">
          <div className="flex items-center gap-2.5">
            <Globe className="w-5 h-5 text-emerald-600" />
            <div>
              <h3 className="font-semibold text-base text-zinc-900 dark:text-zinc-50">
                Search Across All 20 Job Platforms
              </h3>
              <p className="text-xs text-zinc-500">
                Platforms marked Live Synced stream directly into Huntly; others open with remote
                filters pre-applied.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Shared Query Input */}
        <div className="px-6 py-3.5 border-b border-zinc-200/70 dark:border-zinc-800 bg-white dark:bg-[#111113]">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter role or skill (e.g. Full Stack, Virtual Assistant, React)..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-sm focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {/* Categorized Platforms Grid */}
        <div className="p-6 overflow-y-auto space-y-6">
          {CATEGORIES.map((cat) => {
            const platforms = JOB_PLATFORMS.filter((p) => p.category === cat.id);
            return (
              <div key={cat.id} className="space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  {cat.title}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {platforms.map((platform) => {
                    const url = getSafeHref(platform.buildSearchUrl(query.trim() || 'remote'));
                    const isLive = platform.integrationMode === 'live_feed';

                    return (
                      <a
                        key={platform.id}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800 hover:border-emerald-500/60 bg-zinc-50/40 dark:bg-zinc-900/40 flex items-center justify-between gap-3 transition-all group"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm text-zinc-900 dark:text-zinc-100 group-hover:text-emerald-600 transition-colors">
                              {platform.name}
                            </span>
                            {isLive && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                                <Radio className="w-2.5 h-2.5" />
                                Live Synced
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                            {platform.statusNote}
                          </p>
                        </div>

                        <ExternalLink className="w-4 h-4 text-zinc-400 group-hover:text-emerald-600 shrink-0" />
                      </a>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
