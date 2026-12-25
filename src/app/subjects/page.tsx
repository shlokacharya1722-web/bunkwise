'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ProgressBar } from '@/components/ProgressBar';
import { StatusBadge } from '@/components/StatusBadge';
import { computeWhatIfSkip } from '@/lib/calc/engine';
import { useBunkWise } from '@/lib/store';
import type { SubjectType } from '@/lib/types';

export default function SubjectsPage() {
  const { activeSemester, subjectStats, addSubject, deleteSubject } = useBunkWise();
  const threshold = activeSemester?.threshold ?? 75;

  const [skipMap, setSkipMap] = useState<Record<string, number>>({});
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<SubjectType>('core');
  const [baseA, setBaseA] = useState(0);
  const [baseT, setBaseT] = useState(0);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addSubject({
      name: name.trim(),
      type,
      baselineAttended: baseA,
      baselineHeld: Math.max(baseA, baseT),
    });
    setName('');
    setBaseA(0);
    setBaseT(0);
    setShowAdd(false);
  };

  return (
    <AppShell
      title="Subjects"
      subtitle={`Subject-wise attendance against ${threshold}% target`}
      action={
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Add subject</span>
        </button>
      }
    >
      {showAdd && (
        <form
          onSubmit={handleAdd}
          className="mb-6 grid gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:grid-cols-12 sm:items-end"
        >
          <div className="sm:col-span-5">
            <label className="text-xs font-medium">Subject name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Macro Economics"
              className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium">Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as SubjectType)}
              className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
            >
              <option value="core">Core</option>
              <option value="elective">Elective</option>
              <option value="lab">Lab</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium">Baseline A</label>
            <input
              type="number"
              min={0}
              value={baseA}
              onChange={(e) => {
                const v = Math.max(0, Number(e.target.value) || 0);
                setBaseA(v);
                if (v > baseT) setBaseT(v);
              }}
              className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium">Baseline T</label>
            <input
              type="number"
              min={0}
              value={baseT}
              onChange={(e) => {
                const v = Math.max(0, Number(e.target.value) || 0);
                setBaseT(v);
                if (baseA > v) setBaseA(v);
              }}
              className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 sm:col-span-1"
          >
            Save
          </button>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {subjectStats.map(({ subject, stats, bunksTaken }) => {
          const skipN = skipMap[subject.id] ?? 0;
          const whatIf = computeWhatIfSkip(stats.attended, stats.held, skipN, threshold);

          return (
            <div
              key={subject.id}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-semibold">{subject.name}</h2>
                    <span className="rounded-md bg-[var(--surface-muted)] px-1.5 py-0.5 text-[11px] font-medium uppercase text-[var(--text-muted)]">
                      {subject.type}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    {stats.attended} attended · {stats.held} held · {bunksTaken} bunked
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={stats.status} compact />
                  <button
                    type="button"
                    onClick={() => deleteSubject(subject.id)}
                    className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600"
                    aria-label={`Delete ${subject.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold tracking-tight">
                  {stats.percentage === null ? '—' : `${stats.percentage.toFixed(1)}%`}
                </span>
              </div>

              <ProgressBar
                percentage={stats.percentage}
                threshold={threshold}
                status={stats.status}
              />

              <p className="text-sm font-medium">{stats.message}</p>

              <div className="rounded-xl bg-[var(--surface-muted)] p-3">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor={`whatif-${subject.id}`} className="font-medium">
                    What if I skip next <strong>{skipN}</strong> class{skipN === 1 ? '' : 'es'}?
                  </label>
                  <span className="font-semibold">
                    {whatIf.projectedPercentage === null
                      ? '—'
                      : `${whatIf.projectedPercentage.toFixed(1)}%`}
                  </span>
                </div>
                <input
                  id={`whatif-${subject.id}`}
                  type="range"
                  min={0}
                  max={10}
                  value={skipN}
                  onChange={(e) =>
                    setSkipMap((prev) => ({ ...prev, [subject.id]: Number(e.target.value) }))
                  }
                  className="mt-2 w-full accent-teal-700"
                />
              </div>
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}
