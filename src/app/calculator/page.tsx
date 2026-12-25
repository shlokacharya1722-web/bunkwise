'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckSquare, Plus, Trash2 } from 'lucide-react';
import {
  computeAttendanceStats,
  computeWhatIfSkip,
  MAX_THRESHOLD,
  MIN_THRESHOLD,
} from '@/lib/calc/engine';
import { StatusBadge } from '@/components/StatusBadge';
import { ProgressBar } from '@/components/ProgressBar';

interface CalcRow {
  id: string;
  name: string;
  attended: number;
  held: number;
}

export default function QuickCalculatorPage() {
  const [threshold, setThreshold] = useState(75);
  const [attended, setAttended] = useState(18);
  const [held, setHeld] = useState(24);
  const [skipNext, setSkipNext] = useState(0);
  const [multiMode, setMultiMode] = useState(false);
  const [rows, setRows] = useState<CalcRow[]>([
    { id: 'r1', name: 'Subject 1', attended: 18, held: 24 },
    { id: 'r2', name: 'Subject 2', attended: 14, held: 20 },
  ]);

  const singleStats = useMemo(
    () => computeAttendanceStats(attended, Math.max(attended, held), threshold),
    [attended, held, threshold]
  );

  const whatIf = useMemo(
    () => computeWhatIfSkip(attended, Math.max(attended, held), skipNext, threshold),
    [attended, held, skipNext, threshold]
  );

  const aggregateStats = useMemo(() => {
    const totalA = rows.reduce((s, r) => s + Math.max(0, r.attended), 0);
    const totalT = rows.reduce((s, r) => s + Math.max(r.attended, r.held), 0);
    return computeAttendanceStats(totalA, totalT, threshold);
  }, [rows, threshold]);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-lg border border-[var(--border)] p-2 text-[var(--text-muted)] hover:bg-[var(--surface-muted)]"
              aria-label="Back to home"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
                <CheckSquare className="h-4 w-4" />
              </div>
              <div>
                <h1 className="text-base font-bold leading-tight">Quick Calculator</h1>
                <p className="text-xs text-[var(--text-muted)]">No login required</p>
              </div>
            </div>
          </div>
          <Link
            href="/onboarding"
            className="rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 sm:text-sm"
          >
            Track full timetable
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        {/* Controls */}
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <label htmlFor="threshold-slider" className="text-sm font-semibold">
                Minimum attendance threshold: <span className="text-teal-700 dark:text-teal-300">{threshold}%</span>
              </label>
              <p className="text-xs text-[var(--text-muted)]">
                Allowed range {MIN_THRESHOLD}%–{MAX_THRESHOLD}% (Green ≥ {threshold + 5}%, Caution {threshold}–{Math.min(100, threshold + 5)}%)
              </p>
            </div>
            <div className="flex rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setMultiMode(false)}
                className={`rounded-lg px-3 py-1.5 ${!multiMode ? 'bg-[var(--surface)] shadow-sm' : 'text-[var(--text-muted)]'}`}
              >
                Single subject
              </button>
              <button
                type="button"
                onClick={() => setMultiMode(true)}
                className={`rounded-lg px-3 py-1.5 ${multiMode ? 'bg-[var(--surface)] shadow-sm' : 'text-[var(--text-muted)]'}`}
              >
                Multi-subject
              </button>
            </div>
          </div>

          <input
            id="threshold-slider"
            type="range"
            min={MIN_THRESHOLD}
            max={MAX_THRESHOLD}
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            className="mt-4 w-full accent-teal-700"
          />
        </section>

        {!multiMode ? (
          <section className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
              <h2 className="text-base font-semibold">Your numbers</h2>
              <div>
                <label htmlFor="calc-attended" className="text-sm font-medium">
                  Classes attended (A)
                </label>
                <input
                  id="calc-attended"
                  type="number"
                  min={0}
                  value={attended}
                  onChange={(e) => {
                    const nextA = Math.max(0, Number(e.target.value) || 0);
                    setAttended(nextA);
                    if (nextA > held) setHeld(nextA);
                  }}
                  className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="calc-held" className="text-sm font-medium">
                  Classes held (T)
                </label>
                <input
                  id="calc-held"
                  type="number"
                  min={0}
                  value={held}
                  onChange={(e) => {
                    const nextT = Math.max(0, Number(e.target.value) || 0);
                    setHeld(nextT);
                    if (attended > nextT) setAttended(nextT);
                  }}
                  className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="pt-2">
                <label htmlFor="skip-slider" className="text-sm font-medium">
                  What if I skip the next <strong>{skipNext}</strong> class{skipNext === 1 ? '' : 'es'}?
                </label>
                <input
                  id="skip-slider"
                  type="range"
                  min={0}
                  max={20}
                  value={skipNext}
                  onChange={(e) => setSkipNext(Number(e.target.value))}
                  className="mt-2 w-full accent-teal-700"
                />
                <div className="mt-2 flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span>
                    Projected: {whatIf.projectedPercentage === null ? '—' : `${whatIf.projectedPercentage.toFixed(2)}%`} ({whatIf.projectedAttended}/{whatIf.projectedHeld})
                  </span>
                  <StatusBadge status={whatIf.status} compact />
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[var(--text-muted)]">Current attendance</span>
                  <StatusBadge status={singleStats.status} />
                </div>
                <p className="mt-3 text-5xl font-extrabold tracking-tight">
                  {singleStats.percentage === null ? '—' : `${singleStats.percentage.toFixed(2)}%`}
                </p>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  {singleStats.attended} attended of {singleStats.held} held
                </p>
                <div className="mt-5">
                  <ProgressBar
                    percentage={singleStats.percentage}
                    threshold={threshold}
                    status={singleStats.status}
                  />
                </div>
              </div>
              <div className="mt-6 rounded-xl bg-[var(--surface-muted)] p-4 text-sm font-medium">
                {singleStats.message}
              </div>
            </div>
          </section>
        ) : (
          <section className="space-y-4">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm text-[var(--text-muted)]">Aggregate attendance</p>
                  <p className="text-4xl font-extrabold tracking-tight">
                    {aggregateStats.percentage === null ? '—' : `${aggregateStats.percentage.toFixed(2)}%`}
                  </p>
                </div>
                <StatusBadge status={aggregateStats.status} />
              </div>
              <div className="mt-4">
                <ProgressBar
                  percentage={aggregateStats.percentage}
                  threshold={threshold}
                  status={aggregateStats.status}
                />
              </div>
              <p className="mt-3 text-sm font-medium">{aggregateStats.message}</p>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Subjects</h2>
                <button
                  type="button"
                  onClick={() =>
                    setRows((prev) => [
                      ...prev,
                      { id: `r_${Date.now()}`, name: `Subject ${prev.length + 1}`, attended: 0, held: 0 },
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  <Plus className="h-3.5 w-3.5" /> Add row
                </button>
              </div>
              {rows.map((row) => {
                const st = computeAttendanceStats(row.attended, Math.max(row.attended, row.held), threshold);
                return (
                  <div
                    key={row.id}
                    className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border)] p-3 sm:grid-cols-12 sm:items-center"
                  >
                    <input
                      type="text"
                      value={row.name}
                      onChange={(e) =>
                        setRows((prev) =>
                          prev.map((r) => (r.id === row.id ? { ...r, name: e.target.value } : r))
                        )
                      }
                      className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm sm:col-span-4"
                      aria-label="Subject name"
                    />
                    <input
                      type="number"
                      min={0}
                      value={row.attended}
                      onChange={(e) => {
                        const a = Math.max(0, Number(e.target.value) || 0);
                        setRows((prev) =>
                          prev.map((r) =>
                            r.id === row.id ? { ...r, attended: a, held: Math.max(a, r.held) } : r
                          )
                        );
                      }}
                      className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm sm:col-span-2"
                      aria-label="Attended"
                    />
                    <input
                      type="number"
                      min={0}
                      value={row.held}
                      onChange={(e) => {
                        const t = Math.max(0, Number(e.target.value) || 0);
                        setRows((prev) =>
                          prev.map((r) =>
                            r.id === row.id ? { ...r, held: t, attended: Math.min(r.attended, t) } : r
                          )
                        );
                      }}
                      className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm sm:col-span-2"
                      aria-label="Held"
                    />
                    <div className="flex items-center justify-between gap-2 sm:col-span-3">
                      <span className="text-sm font-semibold">
                        {st.percentage === null ? '—' : `${st.percentage.toFixed(1)}%`}
                      </span>
                      <StatusBadge status={st.status} compact />
                    </div>
                    <button
                      type="button"
                      onClick={() => setRows((prev) => prev.filter((r) => r.id !== row.id))}
                      className="justify-self-end rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600 sm:col-span-1"
                      aria-label={`Remove ${row.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
