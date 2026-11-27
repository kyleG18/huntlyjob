'use client';

import React, { useRef, useState } from 'react';

const AMBIENT_PLATFORMS = [
  // Left & upper-left hero flank
  { name: 'LinkedIn', x: 6, y: 10, delay: '0s' },
  { name: 'Greenhouse', x: 16, y: 5, delay: '0.9s' },
  { name: 'Kalibrr PH', x: 4, y: 19, delay: '1.8s' },
  { name: 'We Work Remotely', x: 12, y: 26, delay: '2.6s' },
  { name: 'Himalayas', x: 5, y: 33, delay: '3.4s' },
  { name: 'Freelancer', x: 16, y: 38, delay: '1.3s' },
  // Right & upper-right hero flank
  { name: 'Indeed', x: 86, y: 10, delay: '0.5s' },
  { name: 'Ashby', x: 76, y: 5, delay: '1.5s' },
  { name: 'RemoteOK', x: 88, y: 19, delay: '2.2s' },
  { name: 'Lever', x: 80, y: 26, delay: '3.0s' },
  { name: 'Remotive', x: 87, y: 33, delay: '3.8s' },
  { name: 'Jobicy', x: 76, y: 38, delay: '0.8s' },
];

const MARQUEE_PLATFORMS = [
  'LinkedIn',
  'Indeed',
  'Kalibrr',
  'Greenhouse',
  'Ashby',
  'Lever',
  'We Work Remotely',
  'Remotive',
  'RemoteOK',
  'Himalayas',
  'Jobicy',
  'Arbeitnow',
  'Freelancer',
  'Working Nomads',
  'NoDesk',
  'Djinni',
  'LaraJobs',
  'Landing.jobs',
];

/**
 * Interactive Vercel-inspired architectural grid + Huntly signature
 * glowing Radar Beacon, rotating sweep beam, and orbital signal nodes.
 */
export function HeroBackground({ children }: { children: React.ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mousePos, setMousePos] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 35,
    active: false,
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setMousePos({ x, y, active: true });
  };

  const handleMouseLeave = () => {
    setMousePos((prev) => ({ ...prev, active: false }));
  };

  return (
    <section
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative overflow-hidden pt-16 pb-16 md:pt-20 md:pb-20 bg-white dark:bg-[#09090B] border-b border-zinc-200/80 dark:border-zinc-800"
    >
      {/* 1. Architectural Grid with Smooth Radial Vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-grid-pattern opacity-90 dark:opacity-100"
        style={{
          maskImage: 'radial-gradient(ellipse 80% 70% at 50% 30%, black 35%, transparent 90%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 80% 70% at 50% 30%, black 35%, transparent 90%)',
        }}
      />

      {/* 2. Interactive Cursor Spotlight Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          opacity: mousePos.active ? 1 : 0.65,
          background: `radial-gradient(650px circle at ${mousePos.x}% ${mousePos.y}%, rgba(16, 185, 129, 0.11), rgba(99, 102, 241, 0.05) 42%, transparent 72%)`,
        }}
      />

      {/* 3. Centered Volumetric Beacon + Concentric Radar Orbits (Huntly Signature) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[220px] -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] sm:w-[740px] sm:h-[740px] flex items-center justify-center select-none"
      >
        {/* Soft Volumetric Aura */}
        <div className="absolute w-[340px] h-[340px] sm:w-[440px] sm:h-[440px] rounded-full bg-gradient-to-tr from-emerald-500/20 via-teal-400/10 to-indigo-500/15 dark:from-emerald-500/25 dark:via-emerald-400/10 dark:to-indigo-500/20 blur-3xl" />

        {/* Subtle Rotating Radar Sweep Beam */}
        <div
          className="absolute w-[460px] h-[460px] sm:w-[620px] sm:h-[620px] rounded-full animate-radar-spin opacity-55 dark:opacity-75"
          style={{
            background:
              'conic-gradient(from 0deg at 50% 50%, rgba(16, 185, 129, 0.20) 0deg, rgba(16, 185, 129, 0.03) 48deg, transparent 90deg, transparent 360deg)',
            maskImage: 'radial-gradient(circle, transparent 18%, black 32%, transparent 70%)',
            WebkitMaskImage:
              'radial-gradient(circle, transparent 18%, black 32%, transparent 70%)',
          }}
        />

        {/* Outer Dashed Orbital Ring */}
        <div className="absolute w-[480px] h-[480px] sm:w-[640px] sm:h-[640px] rounded-full border border-dashed border-emerald-500/20 dark:border-emerald-400/15 animate-radar-spin-reverse">
          <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-emerald-500/70 shadow-[0_0_12px_rgba(16,185,129,0.8)]" />
          <span className="absolute bottom-14 right-14 w-1.5 h-1.5 rounded-full bg-indigo-400/70 shadow-[0_0_10px_rgba(99,102,241,0.7)]" />
        </div>

        {/* Middle Precision Orbital Ring */}
        <div className="absolute w-[330px] h-[330px] sm:w-[440px] sm:h-[440px] rounded-full border border-zinc-300/60 dark:border-zinc-700/50 animate-radar-spin">
          <span className="absolute top-1/2 -right-1 -translate-y-1/2 w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.9)]" />
        </div>

        {/* Inner Translucent Geometric Prism Ring */}
        <div className="absolute w-[200px] h-[200px] sm:w-[250px] sm:h-[250px] rounded-full border border-emerald-500/25 dark:border-emerald-400/25 bg-gradient-to-b from-emerald-500/[0.06] to-transparent backdrop-blur-[1px]" />

        {/* Ambient Floating Signal Nodes */}
        <div
          className="hidden md:flex absolute top-24 left-12 items-center gap-1.5 px-2.5 py-1 rounded-full border border-zinc-200/80 dark:border-zinc-800/80 bg-white/75 dark:bg-zinc-900/75 backdrop-blur-md shadow-sm text-[11px] font-medium text-zinc-600 dark:text-zinc-300 animate-float-slow"
          style={{ animationDelay: '0s' }}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span>96% Match</span>
        </div>

        <div
          className="hidden md:flex absolute top-32 right-8 items-center gap-1.5 px-2.5 py-1 rounded-full border border-zinc-200/80 dark:border-zinc-800/80 bg-white/75 dark:bg-zinc-900/75 backdrop-blur-md shadow-sm text-[11px] font-medium text-zinc-600 dark:text-zinc-300 animate-float-slow"
          style={{ animationDelay: '2.2s' }}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
          <span>Posted 3m ago</span>
        </div>
      </div>

      {/* 4. Interactive Floating Platform Nodes (Parallax + Proximity Reaction) */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute inset-0 select-none overflow-hidden"
      >
        {AMBIENT_PLATFORMS.map((item) => {
          const dist = Math.hypot(mousePos.x - item.x, mousePos.y - item.y);
          const proximity = mousePos.active ? Math.max(0, 1 - dist / 14) : 0;
          const dx = proximity > 0 ? (item.x - mousePos.x) * proximity * 1.6 : 0;
          const dy = proximity > 0 ? (item.y - mousePos.y) * proximity * 1.6 : 0;
          const scale = 1 + proximity * 0.16;

          return (
            <div
              key={item.name}
              className="absolute transition-transform duration-300 ease-out"
              style={{
                left: `${item.x}%`,
                top: `${item.y}%`,
                transform: `translate3d(${dx}px, ${dy}px, 0) scale(${scale})`,
              }}
            >
              <div
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border backdrop-blur-sm text-[11px] font-mono tracking-wide transition-all duration-300 animate-float-slow"
                style={{
                  animationDelay: item.delay,
                  opacity: 0.48 + proximity * 0.52,
                  borderColor:
                    proximity > 0.05
                      ? `rgba(16, 185, 129, ${0.28 + proximity * 0.55})`
                      : 'rgba(161, 161, 170, 0.2)',
                  backgroundColor:
                    proximity > 0.05
                      ? `rgba(16, 185, 129, ${0.07 + proximity * 0.1})`
                      : 'rgba(161, 161, 170, 0.04)',
                  boxShadow:
                    proximity > 0.05
                      ? `0 0 ${14 + proximity * 16}px rgba(16, 185, 129, ${proximity * 0.34})`
                      : 'none',
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full transition-colors duration-300"
                  style={{
                    backgroundColor:
                      proximity > 0.05 ? 'rgb(16, 185, 129)' : 'rgba(161, 161, 170, 0.55)',
                  }}
                />
                <span className="text-zinc-600 dark:text-zinc-300 font-medium">{item.name}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Foreground Hero Content */}
      <div className="relative z-10">{children}</div>

      {/* 5. Vercel-Inspired Moving & Interactive Platform Strip */}
      <div className="relative z-10 mt-14 max-w-5xl mx-auto px-4 sm:px-6">
        <p className="text-center text-[11px] font-mono uppercase tracking-[0.2em] text-zinc-500/90 dark:text-zinc-400/90 mb-5">
          Live-synced across 40+ boards &amp; direct career pages
        </p>
        <div
          className="overflow-hidden py-1"
          style={{
            maskImage: 'linear-gradient(to right, transparent, black 8%, black 92%, transparent)',
            WebkitMaskImage:
              'linear-gradient(to right, transparent, black 8%, black 92%, transparent)',
          }}
        >
          <div className="animate-marquee items-center gap-6">
            {[...MARQUEE_PLATFORMS, ...MARQUEE_PLATFORMS].map((platform, idx) => (
              <span
                key={`${platform}-${idx}`}
                className="group inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-zinc-200/70 dark:border-zinc-800/80 bg-white/50 dark:bg-zinc-900/50 text-xs sm:text-[13px] font-semibold tracking-tight text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:border-emerald-500/40 hover:bg-emerald-500/[0.06] hover:-translate-y-0.5 hover:shadow-[0_0_16px_rgba(16,185,129,0.18)] transition-all duration-200 select-none whitespace-nowrap cursor-default"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-zinc-400/60 dark:bg-zinc-600 group-hover:bg-emerald-500 transition-colors" />
                <span>{platform}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
