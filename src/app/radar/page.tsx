'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Navbar } from '@/components/Navbar';
import { AuthModal } from '@/components/AuthModal';
import { useCurrency } from '@/components/Providers';
import { useToast } from '@/components/Toast';
import { ScoreRing, CompanyMonogram } from '@/components/ScoreRing';
import { PlatformsModal } from '@/components/PlatformsModal';
import { formatRelativeTime, formatSalary, getSafeHref } from '@/lib/utils';
import {
  Search,
  Bookmark,
  Check,
  Copy,
  Download,
  AlertTriangle,
  Lock,
  ArrowUpRight,
  Sparkles,
  FileText,
  Mail,
  RefreshCw,
  MapPin,
  Building2,
  Clock,
  SlidersHorizontal,
  Globe,
} from 'lucide-react';

interface JobItem {
  id: string;
  dedupHash: string;
  title: string;
  company: string;
  companyLogoUrl?: string;
  location: string;
  workSetup: string;
  salaryDisplay?: string;
  salaryMinUsd?: number;
  sourceName: string;
  sourceType: string;
  applyUrl: string;
  cleanDescription: string;
  repostCount60d: number;
  postedAt: string;
  score: number;
  status: string;
  isLocal?: boolean;
  isLockedOverflow: boolean;
  matchedSkills: string[];
  missingSkills: string[];
  pitchAngle: string;
  redFlagSummary?: string | null;
}

export default function RadarPage() {
  const { currency } = useCurrency();
  const { showToast } = useToast();

  const { data: session } = useSession();
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [selectedJob, setSelectedJob] = useState<JobItem | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'tailor' | 'pitch'>('overview');
  const [filterType, setFilterType] = useState<string>('all');
  const [regionFilter, setRegionFilter] = useState<'all' | 'local' | 'international'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoadingJobs] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup'>('signup');

  const candidateName = session?.user?.name?.trim() || 'Your Name';

  const [quota, setQuota] = useState({
    dailyAlertsSent: 0,
    maxDailyAlerts: 10,
    planTier: 'free',
    referralCount: 0,
    referralCode: '',
  });

  const [isTailoring, setIsTailoring] = useState(false);
  const [tailoredResumeData, setTailoredResumeData] = useState<any>(null);
  const [copyPitchSuccess, setCopyPitchSuccess] = useState(false);
  const [isPlatformsOpen, setIsPlatformsOpen] = useState(false);

  const fetchJobs = useCallback(async () => {
    setIsLoadingJobs(true);
    try {
      const apiFilter = filterType === 'saved' ? 'all' : filterType;
      const res = await fetch(
        `/api/jobs?filter=${apiFilter}&region=${regionFilter}&q=${encodeURIComponent(searchQuery)}`
      );

      if (res.status === 401) {
        // Guest mode fallback
        const guestRes = await fetch(
          `/api/public/preview-jobs?role=${encodeURIComponent(searchQuery || 'engineer')}&setup=${
            regionFilter === 'local' ? 'remote_regional' : ''
          }`
        );
        const guestData = await guestRes.json();
        if (guestData.jobs) {
          const guestList = guestData.jobs.map((j: any) => ({
            ...j,
            status: 'new',
            matchedSkills: j.matchedSkills || [],
            missingSkills: [],
            pitchAngle: `Highlights relevant engineering background for ${j.company}.`,
          }));
          setJobs(guestList);
          if (guestList.length > 0) {
            setSelectedJob(guestList[0]);
          }
        }
        return;
      }

      const data = await res.json();
      if (data.jobs) {
        const list =
          filterType === 'saved'
            ? data.jobs.filter((j: JobItem) => j.status === 'saved')
            : data.jobs;
        setJobs(list);
        if (list.length > 0 && !selectedJob) {
          setSelectedJob(list[0]);
        } else if (list.length > 0 && selectedJob && !list.find((j: JobItem) => j.id === selectedJob.id)) {
          setSelectedJob(list[0]);
        } else if (list.length === 0) {
          setSelectedJob(null);
        }
      }
      if (data.userQuota) {
        setQuota(data.userQuota);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingJobs(false);
    }
  }, [filterType, regionFilter, searchQuery]);

  const getDisplaySalary = (job: JobItem, full = false) => {
    const isLocal = regionFilter === 'local' || Boolean(job.isLocal);
    const effectiveCurrency: 'USD' | 'PHP' = isLocal ? 'PHP' : currency;

    if (effectiveCurrency === 'PHP') {
      if (job.salaryDisplay && job.salaryDisplay.includes('₱')) {
        // Extract just the ₱ range if both USD and PHP are present
        const phpPart = job.salaryDisplay.match(/₱[\d,.\s-]+(\/\s*(mo|yr|month|year))?/i);
        return phpPart ? phpPart[0].trim() : job.salaryDisplay;
      }
      return formatSalary(job.salaryMinUsd, 'PHP');
    }

    if (full && job.salaryDisplay && !job.salaryDisplay.includes('₱')) {
      return job.salaryDisplay;
    }
    return formatSalary(job.salaryMinUsd, currency);
  };

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  useEffect(() => {
    if (!selectedJob) return;
    const fetchJobDetails = async () => {
      try {
        const res = await fetch(`/api/jobs/${selectedJob.id}`);
        const data = await res.json();
        if (data.tailoredResume) {
          setTailoredResumeData(data.tailoredResume);
        } else {
          setTailoredResumeData(null);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchJobDetails();
  }, [selectedJob]);

  const handleUnsaveJob = async (jobId: string) => {
    try {
      await fetch('/api/feed/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId, status: 'new' }),
      });
      setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, status: 'new' } : j)));
      if (selectedJob?.id === jobId) {
        setSelectedJob((prev) => (prev ? { ...prev, status: 'new' } : null));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveJob = async (jobId: string) => {
    if (!session) {
      setAuthModalMode('signup');
      setIsAuthModalOpen(true);
      return;
    }
    try {
      const res = await fetch('/api/feed/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId, status: 'saved' }),
      });
      const data = await res.json();
      if (data.error) {
        showToast({ type: 'error', title: 'Could not save job', message: data.error });
        return;
      }

      setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, status: 'saved' } : j)));
      if (selectedJob?.id === jobId) {
        setSelectedJob((prev) => (prev ? { ...prev, status: 'saved' } : null));
      }
      showToast({
        type: 'success',
        title: 'Saved to My Applications',
        message: `${selectedJob?.company || 'Job'} has been added to your tracker.`,
        undoLabel: 'Undo',
        undoAction: () => handleUnsaveJob(jobId),
      });
    } catch {
      showToast({ type: 'error', title: 'Could not save job' });
    }
  };

  const handleTailorResume = async () => {
    if (!selectedJob) return;
    if (!session) {
      setAuthModalMode('signup');
      setIsAuthModalOpen(true);
      return;
    }
    setIsTailoring(true);
    try {
      const res = await fetch('/api/ai/tailor-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId: selectedJob.id }),
      });
      const data = await res.json();
      if (data.tailoredResume) {
        setTailoredResumeData(data.tailoredResume);
        showToast({
          type: 'success',
          title: 'Resume Tailored!',
          message: 'Your summary and bullet points are now customized for this role.',
        });
      } else if (data.error) {
        showToast({ type: 'error', title: 'Tailoring Limit', message: data.error });
      }
    } catch {
      showToast({ type: 'error', title: 'Could not tailor resume' });
    } finally {
      setIsTailoring(false);
    }
  };

  const handleCopyPitch = () => {
    if (!selectedJob) return;
    const pitchText = `Hi ${selectedJob.company} Hiring Team,

I am writing to apply for the ${selectedJob.title} position. With my hands-on experience in ${selectedJob.matchedSkills.slice(0, 3).join(', ') || 'modern software engineering'}, I'm excited about how my background aligns with your team's needs.

${selectedJob.pitchAngle}

Best regards,
${candidateName}`;

    navigator.clipboard.writeText(pitchText);
    setCopyPitchSuccess(true);
    setTimeout(() => setCopyPitchSuccess(false), 2000);
    showToast({
      type: 'success',
      title: 'Cover Note Copied',
      message: 'Ready to paste into your application or email.',
    });
  };

  const handleDownloadResume = () => {
    if (!selectedJob) return;
    const safeFileNamePrefix = candidateName.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '') || 'Candidate';
    const content = `${candidateName.toUpperCase()} — ${selectedJob.title.toUpperCase()}
Tailored Resume for ${selectedJob.company} (${selectedJob.title})
Matching Skills: ${selectedJob.matchedSkills.join(', ')}

SUMMARY
${tailoredResumeData?.tailoredSummary || `Experienced professional tailored for ${selectedJob.title} at ${selectedJob.company}.`}

KEY EXPERIENCE HIGHLIGHTS
${tailoredResumeData?.rewrittenBullets?.map((b: any) => `• ${b.tailored}`).join('\n\n') || '• Delivered production features and measurable outcomes.'}
`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeFileNamePrefix}_${selectedJob.company.replace(/\s+/g, '_')}_Resume.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast({
      type: 'success',
      title: 'Tailored Resume Downloaded',
      message: `Saved resume for ${selectedJob.company}.`,
    });
  };

  const filterTabs = [
    { id: 'all', label: 'All Jobs' },
    { id: 'match80', label: 'Best Matches (80%+)' },
    { id: 'direct_ats', label: 'Direct Company Pages' },
    { id: 'saved', label: 'Saved' },
    { id: 'reposts', label: 'Repost Warnings' },
  ];

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100 flex flex-col">
      <Navbar />

      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex-1 flex flex-col gap-5">
        {/* Clean Top Search & Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-[#111113] p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by job title, company, or skill..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              {/* Local vs International Scope Toggle */}
              <div className="inline-flex items-center p-0.5 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200/70 dark:border-zinc-700/70 mr-1 shrink-0">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'local', label: 'Local (PH ₱)' },
                  { id: 'international', label: 'International' },
                ].map((r) => (
                  <button
                    key={r.id}
                    onClick={() => setRegionFilter(r.id as any)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-all ${
                      regionFilter === r.id
                        ? 'bg-white dark:bg-zinc-900 text-emerald-700 dark:text-emerald-400 shadow-sm'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              {filterTabs.map((tab) => {
                const isActive = filterType === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setFilterType(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Simple Daily Quota & Alert Link */}
          <div className="flex items-center justify-between lg:justify-end gap-2.5 pt-2 lg:pt-0 border-t lg:border-t-0 border-zinc-100 dark:border-zinc-800">
            <div className="text-xs text-zinc-500 dark:text-zinc-400 mr-1">
              Daily Alerts:{' '}
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {quota.dailyAlertsSent} / {quota.maxDailyAlerts === 999 ? 'Unlimited' : quota.maxDailyAlerts}
              </span>
            </div>
            <button
              onClick={() => setIsPlatformsOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 text-xs font-semibold text-emerald-700 dark:text-emerald-400 transition-colors"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>All 20 Boards</span>
            </button>
            <Link
              href="/scouts"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-200 transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Edit Alerts</span>
            </Link>
          </div>
        </div>

        {/* Clean 2-Column Split: Job List + Job Details */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start flex-1">
          {/* LEFT COLUMN: Job Cards */}
          <div className="lg:col-span-5 space-y-3 lg:max-h-[calc(100vh-190px)] lg:overflow-y-auto pr-0.5">
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="p-4 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#111113] animate-pulse space-y-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-zinc-200 dark:bg-zinc-800" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 w-3/4 rounded bg-zinc-200 dark:bg-zinc-800" />
                        <div className="h-3 w-1/2 rounded bg-zinc-200 dark:bg-zinc-800" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : jobs.length === 0 ? (
              <div className="p-10 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#111113] text-center space-y-3">
                <Search className="w-8 h-8 text-zinc-300 dark:text-zinc-600 mx-auto" />
                <div>
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    No jobs found
                  </h3>
                  <p className="text-xs text-zinc-500 mt-1">
                    Try clearing your search or switching to All Jobs.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setFilterType('all');
                    setRegionFilter('all');
                    setSearchQuery('');
                  }}
                  className="px-4 py-2 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              jobs.map((job) => {
                const isSelected = selectedJob?.id === job.id;
                return (
                  <div
                    key={job.id}
                    onClick={() => setSelectedJob(job)}
                    className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'border-emerald-500 bg-white dark:bg-[#141418] shadow-md ring-2 ring-emerald-500/15'
                        : 'border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-[#111113] hover:border-zinc-300 dark:hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <CompanyMonogram company={job.company} size="md" />
                        <div className="min-w-0">
                          <h3 className="font-semibold text-sm text-zinc-900 dark:text-zinc-50 truncate">
                            {job.title}
                          </h3>
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
                            {job.company} · {job.location}
                          </p>
                        </div>
                      </div>

                      {job.isLockedOverflow ? (
                        <div
                          className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-400 shrink-0"
                          title="Daily free limit reached"
                        >
                          <Lock className="w-4 h-4" />
                        </div>
                      ) : (
                        <ScoreRing score={job.score} size={36} />
                      )}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                          {getDisplaySalary(job)}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[11px] bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                          {job.isLocal ? 'Local (PH)' : job.workSetup === 'remote_global' ? 'Remote Worldwide' : 'International'}
                        </span>
                        {job.repostCount60d >= 3 && (
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400">
                            Reposted {job.repostCount60d}x
                          </span>
                        )}
                        {job.status === 'saved' && (
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                            Saved
                          </span>
                        )}
                      </div>

                      <span className="text-[11px] text-zinc-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatRelativeTime(job.postedAt)} ago
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* RIGHT COLUMN: Job Details & AI Tools */}
          <div className="lg:col-span-7 bg-white dark:bg-[#111113] rounded-2xl border border-zinc-200/80 dark:border-zinc-800 shadow-sm overflow-hidden">
            {selectedJob ? (
              <div>
                {/* Job Header */}
                <div className="p-6 border-b border-zinc-200/80 dark:border-zinc-800 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <CompanyMonogram company={selectedJob.company} size="lg" />
                      <div>
                        <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                          {selectedJob.title}
                        </h1>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
                          <span className="font-medium text-zinc-900 dark:text-zinc-200 flex items-center gap-1">
                            <Building2 className="w-3.5 h-3.5 text-zinc-400" />
                            {selectedJob.company}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-zinc-400" />
                            {selectedJob.location}
                          </span>
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            {getDisplaySalary(selectedJob, true)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 self-start">
                      <div className="text-right hidden sm:block">
                        <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          {selectedJob.score}% Match
                        </div>
                        <div className="text-[11px] text-zinc-400">
                          {selectedJob.sourceType === 'direct_ats'
                            ? 'Direct Company Page'
                            : selectedJob.sourceName}
                        </div>
                      </div>
                      <ScoreRing score={selectedJob.score} size={44} strokeWidth={3.5} />
                    </div>
                  </div>

                  {/* Primary Action Buttons */}
                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href={getSafeHref(selectedJob.applyUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold shadow-sm transition-colors"
                    >
                      <span>Apply Now</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </a>

                    <button
                      onClick={() => handleSaveJob(selectedJob.id)}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                        selectedJob.status === 'saved'
                          ? 'border-indigo-500/40 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400'
                          : 'border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200'
                      }`}
                    >
                      <Bookmark className="w-4 h-4" />
                      <span>
                        {selectedJob.status === 'saved' ? 'Saved in Applications' : 'Save Job'}
                      </span>
                    </button>
                  </div>

                  {/* Simple 3-Tab Switcher */}
                  <div className="flex items-center gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
                    {[
                      { id: 'overview', label: 'Overview', icon: FileText },
                      { id: 'tailor', label: 'Tailor Resume', icon: Sparkles },
                      { id: 'pitch', label: 'Cover Note', icon: Mail },
                    ].map((tab) => {
                      const Icon = tab.icon;
                      const isActive = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          onClick={() => setActiveTab(tab.id as any)}
                          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                            isActive
                              ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                              : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Tab Content */}
                <div className="p-6 space-y-6">
                  {activeTab === 'overview' && (
                    <div className="space-y-6">
                      {selectedJob.repostCount60d >= 3 && (
                        <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 flex items-start gap-3">
                          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                          <div className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                            <strong>Heads up:</strong> This job has been reposted{' '}
                            {selectedJob.repostCount60d} times in the last 60 days. Consider sending
                            a short message to the hiring team directly alongside your application.
                          </div>
                        </div>
                      )}

                      {/* Why You Fit */}
                      <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-500/5 border border-emerald-200/70 dark:border-emerald-500/20">
                        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-400 mb-1.5">
                          <Sparkles className="w-4 h-4" />
                          <span>Why You&apos;re a Great Fit</span>
                        </div>
                        <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                          {selectedJob.pitchAngle}
                        </p>
                      </div>

                      {/* Matching & Missing Skills */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800">
                          <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-3">
                            Your Matching Skills ({selectedJob.matchedSkills.length})
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {selectedJob.matchedSkills.map((s) => (
                              <span
                                key={s}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                              >
                                <Check className="w-3 h-3" />
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800">
                          <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 mb-3">
                            Skills to Highlight ({selectedJob.missingSkills.length})
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {selectedJob.missingSkills.map((s) => (
                              <span
                                key={s}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400"
                              >
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Job Description */}
                      <div>
                        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
                          Job Description
                        </h3>
                        <div className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
                          {selectedJob.cleanDescription}
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'tailor' && (
                    <div className="space-y-5">
                      <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                            Customize Your Resume for {selectedJob.company}
                          </h3>
                          <p className="text-xs text-zinc-500 mt-1">
                            Rewrites your summary and key bullet points to highlight relevant skills
                            without inventing fake experience.
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={handleTailorResume}
                            disabled={isTailoring}
                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-2 transition-colors"
                          >
                            <RefreshCw
                              className={`w-3.5 h-3.5 ${isTailoring ? 'animate-spin' : ''}`}
                            />
                            <span>
                              {isTailoring ? 'Tailoring...' : 'Tailor My Resume'}
                            </span>
                          </button>

                          {tailoredResumeData && (
                            <button
                              onClick={handleDownloadResume}
                              className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-white dark:hover:bg-zinc-800 text-xs font-medium flex items-center gap-1.5 transition-colors"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {tailoredResumeData ? (
                        <div className="space-y-4">
                          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 flex items-center justify-between">
                            <span className="text-xs font-medium text-emerald-900 dark:text-emerald-300">
                              Estimated Match Score Improvement
                            </span>
                            <div className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                              {tailoredResumeData.baselineScore || 84}% &rarr;{' '}
                              {tailoredResumeData.projectedScore || 96}%
                            </div>
                          </div>

                          <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-2">
                            <div className="text-xs font-semibold text-zinc-500">
                              Tailored Professional Summary
                            </div>
                            <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed">
                              {tailoredResumeData.tailoredSummary}
                            </p>
                          </div>

                          <div className="space-y-3">
                            <div className="text-xs font-semibold text-zinc-500">
                              Suggested Bullet Point Improvements
                            </div>
                            {tailoredResumeData.rewrittenBullets?.map((b: any, idx: number) => (
                              <div
                                key={idx}
                                className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-2.5 text-sm"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-medium text-zinc-400">
                                    Bullet #{idx + 1}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                                    Added: {b.keywordAdded}
                                  </span>
                                </div>
                                <div className="text-xs text-zinc-400 line-through">
                                  Before: {b.original}
                                </div>
                                <div className="text-sm text-zinc-900 dark:text-zinc-100 font-medium">
                                  After: {b.tailored}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="py-12 text-center border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl space-y-2">
                          <Sparkles className="w-7 h-7 text-zinc-300 dark:text-zinc-600 mx-auto" />
                          <div className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                            Ready to customize your resume
                          </div>
                          <p className="text-xs text-zinc-500 max-w-sm mx-auto">
                            Click &quot;Tailor My Resume&quot; above to generate a custom summary and
                            experience bullets for {selectedJob.company}.
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === 'pitch' && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                            Short Intro Message for {selectedJob.company}
                          </h3>
                          <p className="text-xs text-zinc-500">
                            Use this when applying or messaging the recruiter on LinkedIn.
                          </p>
                        </div>

                        <button
                          onClick={handleCopyPitch}
                          className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                        >
                          {copyPitchSuccess ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                              <span className="text-emerald-600">Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy Message</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="p-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/50 text-sm text-zinc-700 dark:text-zinc-200 leading-relaxed whitespace-pre-line">
{`Hi ${selectedJob.company} Hiring Team,

I am writing to apply for the ${selectedJob.title} position. With my hands-on experience in ${selectedJob.matchedSkills.slice(0, 3).join(', ') || 'modern software engineering'}, I'm excited about how my background aligns with your team's needs.

${selectedJob.pitchAngle}

Best regards,
${candidateName}`}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="py-24 text-center text-sm text-zinc-400">
                Select a job on the left to view full details.
              </div>
            )}
          </div>
        </div>
      </div>

      <PlatformsModal
        isOpen={isPlatformsOpen}
        onClose={() => setIsPlatformsOpen(false)}
        defaultQuery={searchQuery || 'React Next.js'}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        initialMode={authModalMode}
      />
    </div>
  );
}
