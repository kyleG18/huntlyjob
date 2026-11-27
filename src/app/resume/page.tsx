'use client';

import React, { useState, useEffect } from 'react';
import { Navbar } from '@/components/Navbar';
import { useToast } from '@/components/Toast';
import {
  Upload,
  Check,
  FileText,
  Sparkles,
  Layers,
} from 'lucide-react';

export default function ResumePage() {
  const { showToast } = useToast();
  const [profile, setProfile] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [skills, setSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState('');
  const [roles, setRoles] = useState<string[]>([]);
  const [newRole, setNewRole] = useState('');
  const [dealbreakers, setDealbreakers] = useState<string[]>([]);
  const [newDealbreaker, setNewDealbreaker] = useState('');
  const [yearsExp, setYearsExp] = useState(5);

  const fetchProfile = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/resume/update-skills');
      const data = await res.json();
      if (data.profile) {
        setProfile(data.profile);
        const comp = data.profile.compressedJson || {};
        setSkills(comp.skills || []);
        setRoles(comp.roles || []);
        setDealbreakers(comp.dealbreakers || []);
        setYearsExp(comp.years_exp || 5);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/resume/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (data.profile) {
        setProfile(data.profile);
        const comp = data.profile.compressedJson || {};
        setSkills(comp.skills || []);
        setRoles(comp.roles || []);
        setDealbreakers(comp.dealbreakers || []);
        setYearsExp(comp.years_exp || 5);
        showToast({
          type: 'success',
          title: 'Resume Parsed & Compressed',
          message: `Extracted ${comp.skills?.length || 0} skills and ${comp.years_exp || 5} years experience with Gemini AI.`,
        });
      } else if (data.error) {
        showToast({ type: 'error', title: 'Upload Failed', message: data.error });
      }
    } catch (err) {
      console.error(err);
      showToast({ type: 'error', title: 'Upload Failed', message: 'Could not parse resume file.' });
    } finally {
      setIsUploading(false);
    }
  };

  const handleSavePills = async () => {
    setIsSaving(true);
    try {
      const res = await fetch('/api/resume/update-skills', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skills,
          roles,
          dealbreakers,
          years_exp: yearsExp,
        }),
      });
      const data = await res.json();
      if (data.profile) {
        setProfile(data.profile);
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 2000);
        showToast({
          type: 'success',
          title: 'Profile Updated',
          message: 'Saved updated skills and matching preferences to your candidate vector.',
        });
      }
    } catch (err) {
      console.error(err);
      showToast({ type: 'error', title: 'Save Failed', message: 'Could not save profile changes.' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas-light dark:bg-[#09090B] text-zinc-900 dark:text-zinc-100 flex flex-col">
      <Navbar />

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 flex-1 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-zinc-200/80 dark:border-zinc-800/80">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
              Candidate Vector Profile
            </div>
            <h1 className="text-xl font-semibold tracking-[-0.02em] text-zinc-950 dark:text-zinc-50 mt-0.5">
              Resume &amp; Compressed Schema
            </h1>
          </div>

          <button
            onClick={handleSavePills}
            disabled={isSaving}
            className="h-8 px-3.5 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 hover:opacity-90 disabled:opacity-50 text-xs font-medium flex items-center gap-1.5 transition-opacity"
          >
            {saveSuccess ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : null}
            <span>{saveSuccess ? 'Saved Schema' : isSaving ? 'Saving...' : 'Commit Changes'}</span>
          </button>
        </div>

        {/* Upload Bar */}
        <div className="surface-card rounded-xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-9 h-9 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center text-zinc-600 dark:text-zinc-300 shrink-0">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                {profile?.rawFilename || 'No resume uploaded yet'}
              </div>
              <div className="text-[11px] font-mono text-zinc-500 mt-0.5">
                {profile?.resumeVersionHash
                  ? `SHA-256: ${profile.resumeVersionHash.slice(0, 20)} · ~150-token compressed JSON`
                  : 'Upload a PDF, DOCX, or TXT file to enable AI match scoring'}
              </div>
            </div>
          </div>

          <div>
            <input
              type="file"
              id="resumeFileInput"
              accept=".pdf,.docx,.txt"
              onChange={handleFileUpload}
              className="hidden"
            />
            <label
              htmlFor="resumeFileInput"
              className="h-8 px-3 rounded-md border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-mono cursor-pointer inline-flex items-center transition-colors"
            >
              {isUploading ? 'Parsing Document...' : 'Replace Document (.PDF/.DOCX)'}
            </label>
          </div>
        </div>

        {/* Two-Column Schema Editor */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Technical Capabilities */}
          <div className="surface-card rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                Indexed Capabilities
              </span>
              <span className="text-[10px] font-mono text-zinc-500">{skills.length} tokens</span>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (newSkill.trim() && !skills.includes(newSkill.trim())) {
                      setSkills([...skills, newSkill.trim()]);
                      setNewSkill('');
                    }
                  }
                }}
                placeholder="Append capability (e.g. GraphQL)..."
                className="flex-1 px-3 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-xs font-mono focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (newSkill.trim() && !skills.includes(newSkill.trim())) {
                    setSkills([...skills, newSkill.trim()]);
                    setNewSkill('');
                  }
                }}
                className="px-3 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 text-xs font-mono"
              >
                Add
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {skills.map((s) => (
                <span
                  key={s}
                  className="px-2 py-0.5 rounded text-xs font-mono bg-zinc-100 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 border border-zinc-200/70 dark:border-zinc-800 flex items-center gap-1.5"
                >
                  {s}
                  <button
                    type="button"
                    onClick={() => setSkills(skills.filter((x) => x !== s))}
                    className="text-zinc-400 hover:text-rose-500"
                  >
                    &times;
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Roles & Exclusions */}
          <div className="space-y-4">
            <div className="surface-card rounded-xl p-5 space-y-3">
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">
                Target Role Classifications
              </span>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (newRole.trim()) {
                        setRoles([...roles, newRole.trim()]);
                        setNewRole('');
                      }
                    }
                  }}
                  placeholder="Append role..."
                  className="flex-1 px-3 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-xs font-mono focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newRole.trim()) {
                      setRoles([...roles, newRole.trim()]);
                      setNewRole('');
                    }
                  }}
                  className="px-3 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 text-xs font-mono"
                >
                  Add
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {roles.map((r) => (
                  <span
                    key={r}
                    className="px-2 py-0.5 rounded text-xs font-mono bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-zinc-200/70 dark:border-zinc-800 flex items-center gap-1.5"
                  >
                    {r}
                    <button
                      type="button"
                      onClick={() => setRoles(roles.filter((x) => x !== r))}
                      className="text-zinc-400 hover:text-rose-500"
                    >
                      &times;
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="surface-card rounded-xl p-5 space-y-3">
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">
                Hard Dealbreakers
              </span>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={newDealbreaker}
                  onChange={(e) => setNewDealbreaker(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (newDealbreaker.trim()) {
                        setDealbreakers([...dealbreakers, newDealbreaker.trim()]);
                        setNewDealbreaker('');
                      }
                    }
                  }}
                  placeholder="Append dealbreaker..."
                  className="flex-1 px-3 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-xs font-mono focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (newDealbreaker.trim()) {
                      setDealbreakers([...dealbreakers, newDealbreaker.trim()]);
                      setNewDealbreaker('');
                    }
                  }}
                  className="px-3 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 text-xs font-mono"
                >
                  Add
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {dealbreakers.map((d) => (
                  <span
                    key={d}
                    className="px-2 py-0.5 rounded text-xs font-mono bg-rose-500/10 text-rose-500 border border-rose-500/20 flex items-center gap-1.5"
                  >
                    {d}
                    <button
                      type="button"
                      onClick={() => setDealbreakers(dealbreakers.filter((x) => x !== d))}
                    >
                      &times;
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Raw Corpus */}
        {profile?.rawResumeText && (
          <div className="surface-card rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-900/40 flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-zinc-400">
              <span>Extracted Plaintext Corpus</span>
              <span>{profile.rawResumeText.length} bytes</span>
            </div>
            <pre className="p-4 text-[11px] font-mono text-zinc-600 dark:text-zinc-400 max-h-60 overflow-y-auto whitespace-pre-wrap leading-relaxed">
              {profile.rawResumeText}
            </pre>
          </div>
        )}
      </main>
    </div>
  );
}
