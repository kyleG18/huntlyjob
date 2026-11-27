'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { useCurrency } from '@/components/Providers';
import { useToast } from '@/components/Toast';
import { ScoreRing, CompanyMonogram } from '@/components/ScoreRing';
import { formatSalary } from '@/lib/utils';
import {
  Clock,
  X,
  Mic,
  ArrowRight,
  Terminal,
  Sparkles,
  ExternalLink,
  ChevronRight,
} from 'lucide-react';

interface KanbanJob {
  id: string;
  title: string;
  company: string;
  location: string;
  workSetup: string;
  salaryMinUsd?: number;
  salaryDisplay?: string;
  sourceName: string;
  applyUrl: string;
  cleanDescription: string;
  status: 'saved' | 'applied' | 'interview' | 'offer';
  appliedAt?: string | null;
  score: number;
}

export default function TrackerPage() {
  const { currency } = useCurrency();
  const { showToast } = useToast();
  const [jobs, setJobs] = useState<KanbanJob[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [coachModalJob, setCoachModalJob] = useState<KanbanJob | null>(null);
  const [coachQuestions, setCoachQuestions] = useState<any[]>([]);
  const [activeQuestionIdx, setActiveQuestionIdx] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [isGrading, setIsGrading] = useState(false);
  const [gradeResult, setGradeResult] = useState<any>(null);
  const [isRecording, setIsRecording] = useState(false);

  const fetchKanbanJobs = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/jobs');
      const data = await res.json();
      if (data.jobs) {
        const trackerJobs = data.jobs.filter((j: any) =>
          ['saved', 'applied', 'interview', 'offer'].includes(j.status)
        );
        setJobs(trackerJobs);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchKanbanJobs();
  }, []);

  const moveCard = async (jobId: string, newStatus: 'saved' | 'applied' | 'interview' | 'offer') => {
    const targetJob = jobs.find((j) => j.id === jobId);
    const oldStatus = targetJob?.status;

    try {
      const res = await fetch('/api/feed/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId, status: newStatus }),
      });
      const data = await res.json();

      if (data.error) {
        showToast({ type: 'error', title: 'Action Failed', message: data.error });
        return;
      }

      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, status: newStatus } : j))
      );

      showToast({
        type: newStatus === 'interview' ? 'success' : 'info',
        title: newStatus === 'interview' ? '🎉 Interview Scheduled!' : `Moved to ${newStatus.charAt(0).toUpperCase() + newStatus.slice(1)}`,
        message: newStatus === 'interview'
          ? `Congrats on your interview at ${targetJob?.company}! Practice likely STAR questions.`
          : `${targetJob?.company || 'Position'} is now in ${newStatus}.`,
        undoLabel: oldStatus ? 'Undo' : undefined,
        undoAction: oldStatus ? () => moveCard(jobId, oldStatus) : undefined,
      });

      if (data.autoTriggerCoach) {
        const movedJob = jobs.find((j) => j.id === jobId);
        if (movedJob) {
          setCoachModalJob(movedJob);
          loadInterviewQuestions(movedJob.id);
        }
      }
    } catch (err) {
      console.error(err);
      showToast({ type: 'error', title: 'Update Failed', message: 'Could not sync with database.' });
    }
  };

  const loadInterviewQuestions = async (jobId: string) => {
    try {
      const res = await fetch(`/api/ai/interview-coach?jobId=${jobId}`);
      const data = await res.json();
      if (data.questions) {
        setCoachQuestions(data.questions);
        setActiveQuestionIdx(0);
        setUserAnswer('');
        setGradeResult(null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleGradeAnswer = async () => {
    if (!coachModalJob || !userAnswer.trim()) return;
    const currentQ = coachQuestions[activeQuestionIdx];
    if (!currentQ) return;

    setIsGrading(true);
    try {
      const res = await fetch('/api/ai/interview-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobId: coachModalJob.id,
          questionId: currentQ.id,
          userAnswer,
        }),
      });
      const data = await res.json();
      if (data.grade) {
        setGradeResult(data.grade);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsGrading(false);
    }
  };

  const toggleVoiceRecording = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert('Speech Recognition is not supported by this browser.');
      return;
    }

    if (isRecording) {
      setIsRecording(false);
      return;
    }

    try {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => setIsRecording(true);
      recognition.onend = () => setIsRecording(false);
      recognition.onerror = () => setIsRecording(false);

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setUserAnswer((prev) => (prev ? `${prev} ${transcript}` : transcript));
      };

      recognition.start();
    } catch (err) {
      setIsRecording(false);
    }
  };

  const columns = [
    { id: 'saved', title: 'Saved', dot: 'bg-zinc-400' },
    { id: 'applied', title: 'Applied', dot: 'bg-indigo-400' },
    { id: 'interview', title: 'Interview', dot: 'bg-amber-500' },
    { id: 'offer', title: 'Offer', dot: 'bg-emerald-500' },
  ];

  return (
    <div className="min-h-screen bg-canvas-light dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100 flex flex-col">
      <Navbar />

      <main className="max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-6 flex-1 flex flex-col">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-zinc-200/80 dark:border-zinc-800/80">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
              Application Pipeline
            </div>
            <h1 className="text-xl font-semibold tracking-[-0.02em] text-zinc-950 dark:text-zinc-50 mt-0.5">
              Active Opportunities
            </h1>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="h-8 px-3 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111113] flex items-center gap-1.5 text-zinc-500">
              <span>Pipeline:</span>
              <span className="text-zinc-900 dark:text-zinc-100 font-medium">{jobs.length} / 15</span>
            </span>
          </div>
        </div>

        {/* Celebratory Interview Banner */}
        {jobs.some((j) => j.status === 'interview') && (
          <div className="mt-4 p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 dark:bg-amber-500/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-500 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                  🎉 Interview Stage Active!
                </h4>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-0.5">
                  Prepare for your conversation with {jobs.find((j) => j.status === 'interview')?.company}. Practice 8 company-specific STAR questions.
                </p>
              </div>
            </div>

            <Link
              href={`/interview/${jobs.find((j) => j.status === 'interview')?.id}`}
              className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-medium text-xs flex items-center gap-1.5 transition-colors shadow-sm shrink-0"
            >
              <span>Launch AI Studio</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* 4-COLUMN LINEAR-STYLE BOARD */}
        <div className="mt-6 flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pb-4">
          {columns.map((col) => {
            const columnJobs = jobs.filter((j) => j.status === col.id);

            return (
              <div
                key={col.id}
                className="rounded-xl border border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/40 dark:bg-[#0C0C0E] p-3 flex flex-col min-h-[540px]"
              >
                <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-zinc-200/70 dark:border-zinc-800/70 px-1">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${col.dot}`} />
                    <h3 className="font-mono text-xs uppercase tracking-wider text-zinc-700 dark:text-zinc-300 font-medium">
                      {col.title}
                    </h3>
                  </div>
                  <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                    {columnJobs.length}
                  </span>
                </div>

                <div className="flex-1 space-y-2.5">
                  {columnJobs.length === 0 ? (
                    <div className="py-12 text-center text-[11px] font-mono text-zinc-400 dark:text-zinc-600">
                      Empty stage
                    </div>
                  ) : (
                    columnJobs.map((job) => (
                      <div
                        key={job.id}
                        className="surface-card rounded-lg p-3.5 space-y-3 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <CompanyMonogram company={job.company} size="sm" />
                            <div className="min-w-0">
                              <h4 className="font-medium text-xs text-zinc-900 dark:text-zinc-100 truncate">
                                {job.title}
                              </h4>
                              <div className="text-[11px] font-mono text-zinc-500 truncate mt-0.5">
                                {job.company} · {formatSalary(job.salaryMinUsd, currency)}
                              </div>
                            </div>
                          </div>
                          <ScoreRing score={job.score} size={28} strokeWidth={2} />
                        </div>

                        {job.status === 'applied' && (
                          <div className="px-2 py-1 rounded bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/60 dark:border-zinc-800 text-[10px] font-mono text-zinc-500 flex items-center gap-1.5">
                            <Clock className="w-3 h-3 text-amber-500 shrink-0" />
                            <span>Follow-up recommended (7d)</span>
                          </div>
                        )}

                        {job.status === 'interview' && (
                          <div className="flex items-center gap-1.5">
                            <Link
                              href={`/interview/${job.id}`}
                              className="flex-1 py-1.5 px-2.5 rounded-md bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-mono font-medium flex items-center justify-between transition-colors shadow-sm"
                            >
                              <div className="flex items-center gap-1.5">
                                <Sparkles className="w-3 h-3" />
                                <span>AI Coach Studio</span>
                              </div>
                              <ArrowRight className="w-3 h-3" />
                            </Link>
                            <button
                              onClick={() => {
                                setCoachModalJob(job);
                                loadInterviewQuestions(job.id);
                              }}
                              className="p-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500"
                              title="Quick modal"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          </div>
                        )}

                        {/* Stage Transition Controls */}
                        <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between text-[10px] font-mono text-zinc-400">
                          <span>Stage</span>
                          <div className="flex items-center gap-1">
                            {(['saved', 'applied', 'interview', 'offer'] as const)
                              .filter((s) => s !== job.status)
                              .map((targetStage) => (
                                <button
                                  key={targetStage}
                                  onClick={() => moveCard(job.id, targetStage)}
                                  className="px-1.5 py-0.5 rounded border border-zinc-200/80 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 capitalize transition-colors"
                                >
                                  {targetStage}
                                </button>
                              ))}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* INTERVIEW DEFENSE MODAL */}
      {coachModalJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="relative w-full max-w-2xl rounded-xl bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-800 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="px-5 py-4 border-b border-zinc-200/80 dark:border-zinc-800/80 flex items-center justify-between bg-zinc-50/50 dark:bg-zinc-900/40">
              <div className="flex items-center gap-2.5">
                <Terminal className="w-4 h-4 text-emerald-500" />
                <div>
                  <h3 className="font-semibold text-sm text-zinc-900 dark:text-zinc-50">
                    Technical &amp; Skill-Gap Interview Defense
                  </h3>
                  <p className="text-[11px] text-zinc-500 font-mono">
                    {coachModalJob.title} · {coachModalJob.company}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setCoachModalJob(null)}
                className="p-1 rounded-md text-zinc-400 hover:text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {coachQuestions.length > 0 ? (
              <div className="p-5 space-y-5">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-zinc-100 dark:border-zinc-800">
                  {coachQuestions.map((q, idx) => (
                    <button
                      key={q.id}
                      onClick={() => {
                        setActiveQuestionIdx(idx);
                        setUserAnswer(q.userAnswer || '');
                        setGradeResult(
                          q.starScore !== undefined
                            ? {
                                starScore: q.starScore,
                                aiFeedback: q.aiFeedback,
                                improvedAnswer: q.improvedAnswer,
                              }
                            : null
                        );
                      }}
                      className={`px-2.5 py-1 rounded text-xs font-mono whitespace-nowrap transition-colors ${
                        activeQuestionIdx === idx
                          ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 font-medium'
                          : 'text-zinc-500 hover:text-zinc-200'
                      }`}
                    >
                      0{idx + 1} · {q.category.split(' ')[0]}
                    </button>
                  ))}
                </div>

                {coachQuestions[activeQuestionIdx] && (
                  <div className="space-y-4">
                    <div className="p-4 rounded-lg border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="text-zinc-500 uppercase">
                          {coachQuestions[activeQuestionIdx].category}
                        </span>
                        <span className="text-amber-500">
                          {coachQuestions[activeQuestionIdx].gapContext}
                        </span>
                      </div>
                      <h4 className="font-medium text-sm text-zinc-900 dark:text-zinc-100 leading-relaxed">
                        {coachQuestions[activeQuestionIdx].question}
                      </h4>
                      <p className="text-[11px] font-mono text-zinc-400">
                        Framework: {coachQuestions[activeQuestionIdx].idealFramework}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                          Candidate Response
                        </label>
                        <button
                          type="button"
                          onClick={toggleVoiceRecording}
                          className={`h-6 px-2 rounded text-[11px] font-mono flex items-center gap-1.5 transition-colors ${
                            isRecording
                              ? 'bg-rose-500 text-white'
                              : 'border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300'
                          }`}
                        >
                          <Mic className="w-3 h-3" />
                          <span>{isRecording ? 'Recording...' : 'Dictate'}</span>
                        </button>
                      </div>

                      <textarea
                        value={userAnswer}
                        onChange={(e) => setUserAnswer(e.target.value)}
                        placeholder="Structure response using Situation, Task, Action, and quantifiable Result..."
                        rows={4}
                        className="w-full p-3 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none font-mono"
                      />

                      <button
                        onClick={handleGradeAnswer}
                        disabled={isGrading || !userAnswer.trim()}
                        className="w-full h-9 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 disabled:opacity-40 font-medium text-xs transition-opacity"
                      >
                        {isGrading ? 'Evaluating STAR Alignment...' : 'Evaluate Response'}
                      </button>
                    </div>

                    {gradeResult && (
                      <div className="p-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 space-y-3 font-mono text-xs">
                        <div className="flex items-center justify-between border-b border-zinc-200/80 dark:border-zinc-800 pb-2">
                          <span className="font-semibold text-emerald-500">
                            STAR Evaluation: {gradeResult.starScore} / 10
                          </span>
                          <span className="text-[10px] text-zinc-400">VERIFIED CRITIQUE</span>
                        </div>
                        <div>
                          <div className="text-[10px] uppercase text-zinc-400 mb-1">Critique</div>
                          <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed">
                            {gradeResult.aiFeedback}
                          </p>
                        </div>
                        <div>
                          <div className="text-[10px] uppercase text-emerald-500 mb-1">
                            Reference 10/10 Response
                          </div>
                          <p className="text-zinc-800 dark:text-zinc-200 leading-relaxed">
                            {gradeResult.improvedAnswer}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="py-16 text-center text-xs font-mono text-zinc-400">
                Synthesizing role-specific questions...
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
