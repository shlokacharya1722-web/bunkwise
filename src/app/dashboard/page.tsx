'use client';

import { useMemo, useState } from 'react';
import {
  Check,
  MapPin,
  Plus,
  RotateCcw,
  Slash,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ProgressBar } from '@/components/ProgressBar';
import { QuickLogReminder } from '@/components/QuickLogReminder';
import { StatusBadge } from '@/components/StatusBadge';
import { useBunkWise } from '@/lib/store';
import type { AttendanceStatus } from '@/lib/types';
import {
  formatReadableDate,
  formatTime12h,
  getEndTime,
  getLocalDateString,
} from '@/lib/utils';

export default function DashboardPage() {
  const {
    state,
    activeSemester,
    activeSubjects,
    activeSlots,
    activeHolidays,
    subjectStats,
    aggregateStats,
    logAttendance,
    lastUndo,
    undoLastLog,
    clearUndo,
  } = useBunkWise();

  const today = getLocalDateString();
  const todayWeekday = new Date().getDay();
  const holidayToday = activeHolidays.find((h) => h.date === today);

  const [showExtra, setShowExtra] = useState(false);
  const [extraSubjectId, setExtraSubjectId] = useState('');
  const [extraWeight, setExtraWeight] = useState(1);
  const [extraStatus, setExtraStatus] = useState<AttendanceStatus>('present');

  const todaySlots = useMemo(() => {
    return activeSlots
      .filter((sl) => sl.weekday === todayWeekday)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [activeSlots, todayWeekday]);

  const extraLogsToday = useMemo(
    () => state.logs.filter((l) => l.logDate === today && l.slotId === null),
    [state.logs, today]
  );

  const threshold = activeSemester?.threshold ?? 75;

  const handleAddExtra = (e: React.FormEvent) => {
    e.preventDefault();
    const subjectId = extraSubjectId || activeSubjects[0]?.id;
    if (!subjectId) return;
    logAttendance({
      subjectId,
      slotId: null,
      logDate: today,
      status: extraStatus,
      weight: extraWeight,
      source: 'extra',
      note: 'Extra / makeup class',
    });
    setShowExtra(false);
  };

  return (
    <AppShell
      title="Today"
      subtitle={formatReadableDate(today)}
      action={
        <button
          type="button"
          onClick={() => {
            setExtraSubjectId(activeSubjects[0]?.id ?? '');
            setShowExtra(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Extra class</span>
        </button>
      }
    >
      <QuickLogReminder />

      {/* Overall health bar + smart advisory */}
      <section className="mb-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
              Semester {activeSemester?.number ?? 1} · Target {threshold}% ({activeSemester?.enforcementRule === 'aggregate' ? 'Aggregate rule' : 'Subject-wise rule'})
            </p>
            <div className="mt-1 flex items-baseline gap-3">
              <span className="text-3xl font-extrabold tracking-tight">
                {aggregateStats.percentage === null ? '—' : `${aggregateStats.percentage.toFixed(1)}%`}
              </span>
              <span className="text-sm text-[var(--text-muted)]">
                {aggregateStats.attended}/{aggregateStats.held} classes
              </span>
            </div>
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
        <p className="mt-3 text-sm text-[var(--text-muted)]">{aggregateStats.advisory}</p>
      </section>

      {/* Undo toast banner */}
      {lastUndo && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-900 px-4 py-3 text-sm text-white dark:border-slate-700 dark:bg-slate-800">
          <span>{lastUndo.label}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={undoLastLog}
              className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-3 py-1 text-xs font-semibold hover:bg-white/25"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Undo
            </button>
            <button
              type="button"
              onClick={clearUndo}
              className="rounded-lg p-1 text-white/70 hover:text-white"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Holiday notice */}
      {holidayToday && (
        <div className="mb-5 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-900 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200">
          <strong>College Holiday today:</strong> {holidayToday.label}. No classes count toward your attendance today.
        </div>
      )}

      {/* Today's classes */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-[var(--text-muted)]">
          Today’s schedule ({todaySlots.length} class{todaySlots.length === 1 ? '' : 'es'})
        </h2>

        {todaySlots.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
            <p className="text-sm font-medium">No scheduled classes today.</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Enjoy the breather, or log an extra/makeup class if one was added.
            </p>
          </div>
        ) : (
          todaySlots.map((slot) => {
            const subStats = subjectStats.find((s) => s.subject.id === slot.subjectId);
            if (!subStats) return null;
            const log = state.logs.find(
              (l) => l.slotId === slot.id && l.logDate === today
            );
            const endTime = getEndTime(slot.startTime, slot.durationMin);

            return (
              <div
                key={slot.id}
                className="flex flex-col gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold">{subStats.subject.name}</h3>
                    <StatusBadge status={subStats.stats.status} compact />
                    {slot.countsAs > 1 && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        Counts as {slot.countsAs}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-muted)]">
                    <span>
                      {formatTime12h(slot.startTime)} – {formatTime12h(endTime)}
                    </span>
                    {slot.room && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" /> {slot.room}
                      </span>
                    )}
                    <span className="font-medium text-[var(--text)]">
                      {subStats.stats.percentage === null
                        ? 'No classes yet'
                        : `${subStats.stats.percentage.toFixed(1)}% (${subStats.stats.attended}/${subStats.stats.held})`}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">{subStats.stats.message}</p>
                </div>

                <div className="grid grid-cols-3 gap-2 sm:flex sm:shrink-0">
                  {(
                    [
                      { status: 'present', label: 'Present', Icon: Check, active: 'bg-emerald-600 text-white border-emerald-600' },
                      { status: 'absent', label: 'Absent', Icon: X, active: 'bg-rose-600 text-white border-rose-600' },
                      { status: 'cancelled', label: 'Cancelled', Icon: Slash, active: 'bg-slate-700 text-white border-slate-700' },
                    ] as const
                  ).map(({ status, label, Icon, active }) => {
                    const selected = log?.status === status;
                    return (
                      <button
                        key={status}
                        type="button"
                        onClick={() =>
                          logAttendance({
                            subjectId: subStats.subject.id,
                            slotId: slot.id,
                            logDate: today,
                            status,
                            weight: slot.countsAs,
                            source: 'app',
                          })
                        }
                        aria-pressed={selected}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                          selected
                            ? active
                            : 'border-[var(--border)] bg-[var(--bg)] text-[var(--text)] hover:bg-[var(--surface-muted)]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}

        {extraLogsToday.length > 0 && (
          <div className="pt-4 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Extra / makeup classes logged today
            </h3>
            {extraLogsToday.map((log) => {
              const sub = activeSubjects.find((s) => s.id === log.subjectId);
              return (
                <div
                  key={log.id}
                  className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm"
                >
                  <span className="font-medium">{sub?.name ?? 'Subject'}</span>
                  <span className="text-xs capitalize text-[var(--text-muted)]">
                    {log.status} · weight {log.weight}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Extra class modal */}
      {showExtra && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleAddExtra}
            className="w-full max-w-md space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Add extra / makeup class</h2>
              <button
                type="button"
                onClick={() => setShowExtra(false)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-muted)]"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="text-sm font-medium">Subject</label>
              <select
                value={extraSubjectId}
                onChange={(e) => setExtraSubjectId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
              >
                {activeSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium">Status</label>
                <select
                  value={extraStatus}
                  onChange={(e) => setExtraStatus(e.target.value as AttendanceStatus)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                >
                  <option value="present">Present</option>
                  <option value="absent">Absent</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">Counts as</label>
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={extraWeight}
                  onChange={(e) => setExtraWeight(Math.max(1, Number(e.target.value) || 1))}
                  className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowExtra(false)}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-semibold hover:bg-[var(--surface-muted)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
              >
                Log class
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
