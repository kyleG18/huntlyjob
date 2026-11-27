'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { useToast } from '@/components/Toast';
import { getSafeHref } from '@/lib/utils';
import {
  Bot,
  ArrowLeft,
  Sparkles,
  Mic,
  MicOff,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ChevronRight,
  ChevronLeft,
  ExternalLink,
  Award,
} from 'lucide-react';

export default function InterviewDetailPage() {
  const params = useParams();
  const router = useRouter();
  const jobId = params.jobId as string;
  const { showToast } = useToast();

  const [job, setJob] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [isGrading, setIsGrading] = useState(false);
  const [gradeResult, setGradeResult] = useState<any>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [overallScore, setOverallScore] = useState<number | null>(null);

  useEffect(() => {
    if (!jobId) return;

    const loadSession = async () => {
      try {
        const res = await fetch(`/api/ai/interview-coach?jobId=${jobId}`);
        const data = await res.json();
        if (data.job) setJob(data.job);
        if (data.questions) {
          setQuestions(data.questions);
          setOverallScore(data.overallScore);
          if (data.questions[0]) {
            setUserAnswer(data.questions[0].userAnswer || '');
            if (data.questions[0].starScore !== undefined) {
              setGradeResult({
                starScore: data.questions[0].starScore,
                aiFeedback: data.questions[0].aiFeedback,
                improvedAnswer: data.questions[0].improvedAnswer,
              });
            }
          }
        }
      } catch (err) {
        console.error(err);
      }
    };

    loadSession();
  }, [jobId]);

  const selectQuestion = (idx: number) => {
    if (idx < 0 || idx >= questions.length) return;
    setActiveIdx(idx);
    const q = questions[idx];
    setUserAnswer(q.userAnswer || '');
    if (q.starScore !== undefined) {
      setGradeResult({
        starScore: q.starScore,
        aiFeedback: q.aiFeedback,
        improvedAnswer: q.improvedAnswer,
      });
    } else {
      setGradeResult(null);
    }
  };

  const handleGrade = async () => {
    const currentQ = questions[activeIdx];
    if (!currentQ || !userAnswer.trim()) return;

    setIsGrading(true);
    try {
      const res = await fetch('/api/ai/interview-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobId,
          questionId: currentQ.id,
          userAnswer,
        }),
      });
      const data = await res.json();
      if (data.grade) {
        setGradeResult(data.grade);
        setOverallScore(data.overallScore);
        setQuestions((prev) =>
          prev.map((q, idx) =>
            idx === activeIdx
              ? {
                  ...q,
                  userAnswer,
                  starScore: data.grade.starScore,
                  aiFeedback: data.grade.aiFeedback,
                  improvedAnswer: data.grade.improvedAnswer,
                }
              : q
          )
        );
        showToast({
          type: 'success',
          title: `STAR Graded: ${data.grade.starScore}/10`,
          message: 'Constructive feedback & sample answer generated.',
        });
      }
    } catch (err) {
      console.error(err);
      showToast({
        type: 'error',
        title: 'Grading Error',
        message: 'Could not connect to Gemini AI evaluator.',
      });
    } finally {
      setIsGrading(false);
    }
  };

  const toggleRecording = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      showToast({
        type: 'warning',
        title: 'Speech Not Supported',
        message: 'Your browser does not support Web Speech dictation. Please type your response.',
      });
      return;
    }

    if (isRecording) {
      setIsRecording(false);
      showToast({
        type: 'info',
        title: 'Dictation Stopped',
        message: 'Speech captured into your response.',
      });
      return;
    }

    try {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        setIsRecording(true);
        showToast({
          type: 'info',
          title: 'Listening...',
          message: 'Speak clearly into your microphone using the STAR method.',
        });
      };
      recognition.onend = () => setIsRecording(false);
      recognition.onerror = () => setIsRecording(false);

      recognition.onresult = (e: any) => {
        const text = e.results[0][0].transcript;
        setUserAnswer((prev) => (prev ? `${prev} ${text}` : text));
      };

      recognition.start();
    } catch (err) {
      setIsRecording(false);
    }
  };

  const currentQ = questions[activeIdx];

  return (
    <div className="min-h-screen bg-canvas-light dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100 flex flex-col">
      <Navbar />

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 flex-1">
        {/* Back Link */}
        <Link
          href="/tracker"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-emerald-500 font-mono mb-6 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Application Pipeline</span>
        </Link>

        {/* Header */}
        <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                AI Interview Coach Studio
              </h1>
              {overallScore && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 text-xs font-mono font-bold">
                  Overall Score: {overallScore}/10
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono mt-1">
              {job ? `${job.title} at ${job.company}` : 'Loading role...'}
            </p>
          </div>

          <a
            href={getSafeHref(job?.applyUrl)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <span>View Job Posting</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Question Selector Bar */}
        <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-2">
          {questions.map((q, idx) => (
            <button
              key={q.id}
              onClick={() => selectQuestion(idx)}
              className={`px-3 py-2 rounded-xl text-xs font-mono whitespace-nowrap transition-all flex items-center gap-2 ${
                activeIdx === idx
                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/40 font-bold shadow-sm'
                  : 'border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
              }`}
            >
              <span>Q{idx + 1}</span>
              {q.starScore !== undefined && (
                <span className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-500 flex items-center justify-center text-[10px] font-bold">
                  {q.starScore}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Active Question Player */}
        {currentQ ? (
          <div className="mt-6 space-y-6">
            <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] space-y-3">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="px-2.5 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold border border-amber-500/20">
                  {currentQ.category}
                </span>
                <span className="text-zinc-400">Context: {currentQ.gapContext}</span>
              </div>
              <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-50 leading-snug">
                &quot;{currentQ.question}&quot;
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 italic">
                💡 Recommended Angle: {currentQ.idealFramework}
              </p>
            </div>

            {/* Answer Input Area */}
            <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#121215] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <label className="text-xs font-mono font-semibold uppercase text-zinc-500 block">
                    Your Response (STAR Method)
                  </label>
                  <span className="text-[10px] text-zinc-400 font-mono">
                    Situation &bull; Task &bull; Action &bull; Result
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {/* Waveform indicator while listening */}
                  {isRecording && (
                    <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-500 text-[11px] font-mono">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping mr-0.5" />
                      <span>Recording</span>
                      <div className="flex items-end gap-0.5 h-3 ml-1">
                        <span className="w-0.5 bg-rose-500 rounded-full animate-pulse h-2" />
                        <span className="w-0.5 bg-rose-500 rounded-full animate-pulse h-3" />
                        <span className="w-0.5 bg-rose-500 rounded-full animate-pulse h-1.5" />
                        <span className="w-0.5 bg-rose-500 rounded-full animate-pulse h-2.5" />
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={toggleRecording}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono transition-colors ${
                      isRecording
                        ? 'bg-rose-500 text-white shadow-md'
                        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                    }`}
                  >
                    {isRecording ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    <span>{isRecording ? 'Stop Recording' : 'Voice Dictation'}</span>
                  </button>
                </div>
              </div>

              {/* STAR Framework Quick Help Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                {[
                  { tag: 'S - Situation', tip: 'Set the context and the problem you faced' },
                  { tag: 'T - Task', tip: 'Explain your specific goal and responsibility' },
                  { tag: 'A - Action', tip: 'Describe technologies used and choices made' },
                  { tag: 'R - Result', tip: 'Share quantifiable outcomes (% speedup, users, revenue)' },
                ].map((s) => (
                  <div key={s.tag} className="p-2 rounded-lg bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200/60 dark:border-zinc-800/60">
                    <span className="text-[10px] font-mono font-bold text-zinc-700 dark:text-zinc-300 block">
                      {s.tag}
                    </span>
                    <span className="text-[9.5px] text-zinc-400 block leading-tight mt-0.5">
                      {s.tip}
                    </span>
                  </div>
                ))}
              </div>

              <textarea
                value={userAnswer}
                onChange={(e) => setUserAnswer(e.target.value)}
                placeholder="Structure your answer with Situation, Task, Action, and quantitative Result..."
                rows={6}
                className="w-full p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/80 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-amber-500 font-mono leading-relaxed"
              />

              <button
                onClick={handleGrade}
                disabled={isGrading || !userAnswer.trim()}
                className="w-full py-3 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white font-semibold text-xs shadow-md transition-all flex items-center justify-center gap-2"
              >
                {isGrading ? (
                  <span>Evaluating Response with Gemini AI...</span>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Submit Answer for AI STAR Grading &amp; Feedback</span>
                  </>
                )}
              </button>
            </div>

            {/* Grading Output */}
            {gradeResult && (
              <div className="p-6 rounded-2xl border border-amber-500/30 bg-amber-500/5 dark:bg-amber-500/10 space-y-4 font-mono text-xs animate-in fade-in">
                <div className="flex items-center justify-between border-b border-amber-500/20 pb-3">
                  <div className="flex items-center gap-2">
                    <Award className="w-5 h-5 text-amber-500" />
                    <span className="font-bold text-sm text-amber-600 dark:text-amber-400">
                      STAR Method Score: {gradeResult.starScore} / 10
                    </span>
                  </div>
                  <span className="text-[11px] text-zinc-400 font-normal">
                    Situation &bull; Task &bull; Action &bull; Result
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-semibold text-zinc-500 dark:text-zinc-400">
                    Constructive Coaching Feedback:
                  </span>
                  <p className="text-zinc-800 dark:text-zinc-200 leading-relaxed text-xs">
                    {gradeResult.aiFeedback}
                  </p>
                </div>
                <div className="space-y-1 pt-2">
                  <span className="text-[10px] uppercase font-semibold text-emerald-500 dark:text-emerald-400">
                    Polished 10/10 Model Response:
                  </span>
                  <p className="text-zinc-900 dark:text-zinc-100 italic leading-relaxed text-xs bg-emerald-500/5 p-3 rounded-lg border border-emerald-500/15">
                    &quot;{gradeResult.improvedAnswer}&quot;
                  </p>
                </div>
              </div>
            )}

            {/* Stepper Navigation */}
            <div className="flex items-center justify-between pt-2">
              <button
                disabled={activeIdx === 0}
                onClick={() => selectQuestion(activeIdx - 1)}
                className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30 text-xs font-mono transition-colors flex items-center gap-1.5"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Previous Question</span>
              </button>

              <span className="text-xs font-mono text-zinc-400">
                Question {activeIdx + 1} of {questions.length}
              </span>

              <button
                disabled={activeIdx >= questions.length - 1}
                onClick={() => selectQuestion(activeIdx + 1)}
                className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30 text-xs font-mono transition-colors flex items-center gap-1.5"
              >
                <span>Next Question</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="py-20 text-center text-xs text-zinc-400 font-mono">
            Loading interview questions...
          </div>
        )}
      </main>
    </div>
  );
}
