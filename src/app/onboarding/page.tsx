'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { MAX_THRESHOLD, MIN_THRESHOLD } from '@/lib/calc/engine';
import { useBunkWise } from '@/lib/store';
import type { EnforcementRule, OcrSlotDraft, SubjectType } from '@/lib/types';
import { uid, WEEKDAYS_SHORT } from '@/lib/utils';

interface DraftSubject {
  tempId: string;
  name: string;
  type: SubjectType;
  baselineAttended: number;
  baselineHeld: number;
}

interface DraftSlot {
  id: string;
  subjectTempId: string;
  weekday: number;
  startTime: string;
  durationMin: number;
  countsAs: number;
  room: string;
  confidence?: number;
}

export default function OnboardingPage() {
  const router = useRouter();
  const { completeOnboarding } = useBunkWise();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fullName, setFullName] = useState('');
  const [course, setCourse] = useState('');
  const [semesterNumber, setSemesterNumber] = useState(1);
  const [threshold, setThreshold] = useState(75);
  const [enforcementRule, setEnforcementRule] = useState<EnforcementRule>('subject');

  const [subjects, setSubjects] = useState<DraftSubject[]>([
    { tempId: 's1', name: 'Financial Accounting', type: 'core', baselineAttended: 0, baselineHeld: 0 },
  ]);
  const [slots, setSlots] = useState<DraftSlot[]>([
    { id: 'sl1', subjectTempId: 's1', weekday: new Date().getDay(), startTime: '09:00', durationMin: 60, countsAs: 1, room: 'Room 201' },
  ]);

  const [ocrStatus, setOcrStatus] = useState<string | null>(null);
  const [ocrLoading, setOcrLoading] = useState(false);

  const handleOcrUpload = async (file: File) => {
    setOcrLoading(true);
    setOcrStatus(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/ocr/timetable', { method: 'POST', body: formData });
      const data = await res.json();

      if (!data.slots || data.slots.length === 0) {
        setOcrStatus(data.reason || 'Could not detect classes. Please add them manually below.');
        return;
      }

      const detected = data.slots as OcrSlotDraft[];
      const subMap = new Map<string, DraftSubject>();
      const nextSlots: DraftSlot[] = [];

      for (const item of detected) {
        const key = item.subjectName.toLowerCase();
        let sub = subMap.get(key);
        if (!sub) {
          sub = {
            tempId: uid('s'),
            name: item.subjectName,
            type: item.type,
            baselineAttended: 0,
            baselineHeld: 0,
          };
          subMap.set(key, sub);
        }
        nextSlots.push({
          id: uid('sl'),
          subjectTempId: sub.tempId,
          weekday: item.weekday,
          startTime: item.startTime,
          durationMin: item.durationMin,
          countsAs: item.countsAs,
          room: item.room,
          confidence: item.confidence,
        });
      }

      setSubjects(Array.from(subMap.values()));
      setSlots(nextSlots);
      setOcrStatus(
        data.lowConfidence
          ? data.reason
          : `Detected ${subMap.size} subjects and ${nextSlots.length} weekly slots. Review carefully before saving.`
      );
      setStep(3);
    } catch {
      setOcrStatus('OCR request failed. Please enter your timetable manually.');
    } finally {
      setOcrLoading(false);
    }
  };

  const handleFinish = () => {
    const validSubjects = subjects.filter((s) => s.name.trim().length > 0);
    if (validSubjects.length === 0) return;
    completeOnboarding({
      fullName: fullName || 'Student',
      course: course || 'My Course',
      semesterNumber,
      threshold,
      enforcementRule,
      subjects: validSubjects,
      slots,
    });
    router.push('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] px-4 py-8 text-[var(--text)]">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--text)]">
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
          <div className="flex items-center gap-2 text-xs font-semibold">
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                className={`rounded-full px-3 py-1 ${
                  step === n
                    ? 'bg-teal-700 text-white'
                    : step > n
                      ? 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-200'
                      : 'bg-[var(--surface-muted)] text-[var(--text-muted)]'
                }`}
              >
                {n}. {n === 1 ? 'Profile' : n === 2 ? 'Timetable' : 'Review'}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-xl font-bold">Profile & Semester Setup</h1>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  Takes under 2 minutes. Everything attaches to your active semester.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-sm font-medium">Full name</label>
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Ananya Sharma"
                    className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Course / Class</label>
                  <input
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                    placeholder="e.g. B.Tech CSE"
                    className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Current semester number</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={semesterNumber}
                    onChange={(e) => setSemesterNumber(Math.max(1, Number(e.target.value) || 1))}
                    className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">
                    Minimum attendance threshold: {threshold}%
                  </label>
                  <input
                    type="range"
                    min={MIN_THRESHOLD}
                    max={MAX_THRESHOLD}
                    value={threshold}
                    onChange={(e) => setThreshold(Number(e.target.value))}
                    className="mt-3 w-full accent-teal-700"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium">College attendance rule</label>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  {[
                    { id: 'subject' as const, title: 'Subject-wise', desc: 'Every subject must meet the threshold.' },
                    { id: 'aggregate' as const, title: 'Aggregate', desc: 'Overall combined percentage matters most.' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setEnforcementRule(opt.id)}
                      className={`rounded-xl border p-3.5 text-left ${
                        enforcementRule === opt.id
                          ? 'border-teal-600 bg-teal-50/60 dark:bg-teal-950/40'
                          : 'border-[var(--border)] hover:bg-[var(--surface-muted)]'
                      }`}
                    >
                      <p className="text-sm font-semibold">{opt.title}</p>
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">{opt.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                >
                  Next: Timetable <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl font-bold">Add your timetable</h1>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  Upload a photo/PDF for OCR extraction, or build your schedule manually.
                </p>
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--bg)] p-8 text-center hover:border-teal-600">
                <Upload className="h-8 w-8 text-teal-700 dark:text-teal-300" />
                <span className="mt-3 text-sm font-semibold">
                  {ocrLoading ? 'Analyzing timetable...' : 'Upload timetable photo, screenshot, or PDF'}
                </span>
                <span className="mt-1 text-xs text-[var(--text-muted)]">
                  PNG, JPG, WEBP, or PDF up to 5 MB · Powered by server-side Gemini Vision
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleOcrUpload(f);
                  }}
                />
              </label>

              {ocrStatus && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{ocrStatus}</span>
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-semibold hover:bg-[var(--surface-muted)]"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                >
                  Build manually / Review <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl font-bold">Review & confirm</h1>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  Rename subjects, remove non-class entries, set lab weights (“counts as N classes”), and enter mid-semester baselines if applicable (A ≤ T).
                </p>
              </div>

              {ocrStatus && (
                <div className="rounded-xl bg-[var(--surface-muted)] p-3 text-xs text-[var(--text-muted)]">
                  {ocrStatus}
                </div>
              )}

              {/* Subjects */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold">Subjects</h2>
                  <button
                    type="button"
                    onClick={() =>
                      setSubjects((prev) => [
                        ...prev,
                        { tempId: uid('s'), name: '', type: 'core', baselineAttended: 0, baselineHeld: 0 },
                      ])
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--surface-muted)]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add subject
                  </button>
                </div>
                {subjects.map((sub) => (
                  <div
                    key={sub.tempId}
                    className="grid grid-cols-1 gap-2 rounded-xl border border-[var(--border)] p-3 sm:grid-cols-12 sm:items-center"
                  >
                    <input
                      value={sub.name}
                      onChange={(e) =>
                        setSubjects((prev) =>
                          prev.map((x) => (x.tempId === sub.tempId ? { ...x, name: e.target.value } : x))
                        )
                      }
                      placeholder="Subject name"
                      className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm sm:col-span-5"
                    />
                    <select
                      value={sub.type}
                      onChange={(e) =>
                        setSubjects((prev) =>
                          prev.map((x) =>
                            x.tempId === sub.tempId ? { ...x, type: e.target.value as SubjectType } : x
                          )
                        )
                      }
                      className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-sm sm:col-span-2"
                    >
                      <option value="core">Core</option>
                      <option value="elective">Elective</option>
                      <option value="lab">Lab</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      value={sub.baselineAttended}
                      onChange={(e) => {
                        const a = Math.max(0, Number(e.target.value) || 0);
                        setSubjects((prev) =>
                          prev.map((x) =>
                            x.tempId === sub.tempId
                              ? { ...x, baselineAttended: a, baselineHeld: Math.max(a, x.baselineHeld) }
                              : x
                          )
                        );
                      }}
                      title="Baseline attended (A)"
                      placeholder="A"
                      className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-sm sm:col-span-2"
                    />
                    <input
                      type="number"
                      min={0}
                      value={sub.baselineHeld}
                      onChange={(e) => {
                        const t = Math.max(0, Number(e.target.value) || 0);
                        setSubjects((prev) =>
                          prev.map((x) =>
                            x.tempId === sub.tempId
                              ? { ...x, baselineHeld: t, baselineAttended: Math.min(x.baselineAttended, t) }
                              : x
                          )
                        );
                      }}
                      title="Baseline held (T)"
                      placeholder="T"
                      className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-sm sm:col-span-2"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setSubjects((prev) => prev.filter((x) => x.tempId !== sub.tempId));
                        setSlots((prev) => prev.filter((sl) => sl.subjectTempId !== sub.tempId));
                      }}
                      className="justify-self-end rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600 sm:col-span-1"
                      aria-label="Remove subject"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Weekly slots */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold">Weekly class slots</h2>
                  <button
                    type="button"
                    onClick={() => {
                      if (subjects.length === 0) return;
                      setSlots((prev) => [
                        ...prev,
                        {
                          id: uid('sl'),
                          subjectTempId: subjects[0].tempId,
                          weekday: 1,
                          startTime: '10:00',
                          durationMin: 60,
                          countsAs: 1,
                          room: '',
                        },
                      ]);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--surface-muted)]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add slot
                  </button>
                </div>
                {slots.map((sl) => (
                  <div
                    key={sl.id}
                    className="grid grid-cols-2 gap-2 rounded-xl border border-[var(--border)] p-3 sm:grid-cols-12 sm:items-center"
                  >
                    <select
                      value={sl.subjectTempId}
                      onChange={(e) =>
                        setSlots((prev) =>
                          prev.map((x) => (x.id === sl.id ? { ...x, subjectTempId: e.target.value } : x))
                        )
                      }
                      className="col-span-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-sm sm:col-span-3"
                    >
                      {subjects.map((sub) => (
                        <option key={sub.tempId} value={sub.tempId}>
                          {sub.name || 'Untitled'}
                        </option>
                      ))}
                    </select>
                    <select
                      value={sl.weekday}
                      onChange={(e) =>
                        setSlots((prev) =>
                          prev.map((x) => (x.id === sl.id ? { ...x, weekday: Number(e.target.value) } : x))
                        )
                      }
                      className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-1.5 text-sm sm:col-span-2"
                    >
                      {WEEKDAYS_SHORT.map((d, i) => (
                        <option key={d} value={i}>
                          {d}
                        </option>
                      ))}
                    </select>
                    <input
                      type="time"
                      value={sl.startTime}
                      onChange={(e) =>
                        setSlots((prev) =>
                          prev.map((x) => (x.id === sl.id ? { ...x, startTime: e.target.value } : x))
                        )
                      }
                      className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-1.5 text-sm sm:col-span-2"
                    />
                    <input
                      type="number"
                      min={1}
                      max={6}
                      value={sl.countsAs}
                      onChange={(e) =>
                        setSlots((prev) =>
                          prev.map((x) =>
                            x.id === sl.id ? { ...x, countsAs: Math.max(1, Number(e.target.value) || 1) } : x
                          )
                        )
                      }
                      title="Counts as N classes"
                      className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-1.5 text-sm sm:col-span-1"
                    />
                    <input
                      value={sl.room}
                      onChange={(e) =>
                        setSlots((prev) =>
                          prev.map((x) => (x.id === sl.id ? { ...x, room: e.target.value } : x))
                        )
                      }
                      placeholder="Room"
                      className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-sm sm:col-span-3"
                    />
                    <button
                      type="button"
                      onClick={() => setSlots((prev) => prev.filter((x) => x.id !== sl.id))}
                      className="justify-self-end rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600 sm:col-span-1"
                      aria-label="Remove slot"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-semibold hover:bg-[var(--surface-muted)]"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleFinish}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                >
                  <Check className="h-4 w-4" /> Start tracking
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
