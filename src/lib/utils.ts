import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import crypto from 'crypto';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function sha256(text: string): string {
  return crypto.createHash('sha256').update(text).digest('hex');
}

export function generateToken(byteLength = 24): string {
  return crypto.randomBytes(byteLength).toString('hex');
}

export function isLocalPhJob(job: {
  location?: string | null;
  title?: string | null;
  salaryDisplay?: string | null;
  sourceName?: string | null;
}): boolean {
  const combined = `${job.location || ''} ${job.title || ''} ${job.salaryDisplay || ''} ${job.sourceName || ''}`.toLowerCase();
  const phRegex =
    /\b(philippines|manila|metro manila|makati|bgc|bonifacio global city|taguig|ortigas|pasig|quezon city|cebu|davao|ph|php)\b|₱/i;
  return phRegex.test(combined);
}

export function formatSalary(amountUsd: number | null | undefined, currency: 'USD' | 'PHP' = 'USD'): string {
  if (!amountUsd) return 'Competitive';
  
  if (currency === 'PHP') {
    const phpAmount = Math.round((amountUsd * 56) / 1000) * 1000;
    if (phpAmount >= 1000000) {
      return `₱${(phpAmount / 1000000).toFixed(1)}M/yr`;
    }
    return `₱${phpAmount.toLocaleString()}/yr`;
  }
  
  if (amountUsd >= 1000) {
    return `$${Math.round(amountUsd / 1000)}k/yr`;
  }
  return `$${amountUsd.toLocaleString()}/yr`;
}

export function formatRelativeTime(dateInput: Date | string): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  const now = new Date();
  const diffInMinutes = Math.max(1, Math.floor((now.getTime() - date.getTime()) / 60000));

  if (diffInMinutes < 60) return `${diffInMinutes}m`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h`;
  const diffInDays = Math.floor(diffInHours / 24);
  return `${diffInDays}d`;
}

export function getSafeHref(url: string | null | undefined, fallback = '#'): string {
  if (!url || typeof url !== 'string') return fallback;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function getScoreBadgeStyle(score: number) {
  if (score >= 80) {
    return {
      bg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
      text: 'text-emerald-600 dark:text-emerald-400',
      ring: '#10B981',
      label: 'Optimal Fit',
    };
  }
  if (score >= 65) {
    return {
      bg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25',
      text: 'text-amber-600 dark:text-amber-400',
      ring: '#F59E0B',
      label: 'Partial Fit',
    };
  }
  return {
    bg: 'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/25',
    text: 'text-zinc-600 dark:text-zinc-400',
    ring: '#71717A',
    label: 'Low Fit',
  };
}
