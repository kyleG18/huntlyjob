'use client';

import React from 'react';

interface ScoreRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
}

export function ScoreRing({ score, size = 34, strokeWidth = 2.5 }: ScoreRingProps) {
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;

  const isHigh = clamped >= 80;
  const isMid = clamped >= 65 && clamped < 80;

  const strokeColor = isHigh
    ? 'stroke-emerald-500'
    : isMid
    ? 'stroke-amber-500'
    : 'stroke-zinc-400 dark:stroke-zinc-500';

  const textColor = isHigh
    ? 'text-emerald-600 dark:text-emerald-400'
    : isMid
    ? 'text-amber-600 dark:text-amber-400'
    : 'text-zinc-500 dark:text-zinc-400';

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0 select-none"
      style={{ width: size, height: size }}
      title={`ATS Match Score: ${clamped}%`}
    >
      <svg className="w-full h-full -rotate-90" viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-zinc-200 dark:stroke-zinc-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={`${strokeColor} transition-all duration-500`}
        />
      </svg>
      <span className={`absolute font-mono text-[10px] font-semibold tabular-nums tracking-tighter ${textColor}`}>
        {clamped}
      </span>
    </div>
  );
}

interface CompanyMonogramProps {
  company: string;
  size?: 'sm' | 'md' | 'lg';
}

export function CompanyMonogram({ company, size = 'md' }: CompanyMonogramProps) {
  // Deterministic subtle color tint based on company name
  const initials = company
    .split(/[\s-]+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  const sizeClasses = {
    sm: 'w-7 h-7 text-[10px] rounded-md',
    md: 'w-8 h-8 text-[11px] rounded-lg',
    lg: 'w-10 h-10 text-xs rounded-lg',
  }[size];

  return (
    <div
      className={`${sizeClasses} bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 font-mono font-semibold flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]`}
    >
      {initials}
    </div>
  );
}
