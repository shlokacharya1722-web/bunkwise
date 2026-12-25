'use client';

import { useMemo, useState } from 'react';
import { CalendarOff, Plane, SlidersHorizontal } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { VerdictBadge, StatusBadge } from '@/components/StatusBadge';
import { computeHolidayPlan, computeWhatIfSkip } from '@/lib/calc/engine';
import { useBunkWise } from '@/lib/store';
import { addDays, formatReadableDate, getLocalDateString } from '@/lib/utils';

export default function HolidayPlannerPage() {
  const { activeSemester, activeSlots, activeHolidays, subjectStats } = useBunkWise();
  const threshold = activeSemester?.threshold ?? 75;

  const today = getLocalDateString();
  const [startDate, setStartDate] = useState(addDays(today, 2));
  const [endDate, setEndDate] = useState(addDays(today, 8));

  const [selectedSubId, setSelectedSubId] = useState('');
  const [skipN, setSkipN] = useState(2);

  const plan = useMemo(
    () =>
      computeHolidayPlan(
        subjectStats,
        activeSlots,
        activeHolidays,
        startDate,
        endDate,
        threshold
      ),
    [subjectStats, activeSlots, activeHolidays, startDate, endDate, threshold]
  );

  const whatIfSubject =
    subjectStats.find((s) => s.subject.id === selectedSubId) ?? subjectStats[0] ?? null;

  const whatIf = useMemo(() => {
    if (!whatIfSubject) return null;
    return computeWhatIfSkip(
      whatIfSubject.stats.attended,
      whatIfSubject.stats.held,
      skipN,
      threshold
    );
  }, [whatIfSubject, skipN, threshold]);

  return (
    <AppShell
      title="Holiday Planner"
      subtitle="See how a planned trip or leave affects every subject before you go"
    >
      {/* Date range picker */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label htmlFor="trip-start" className="text-xs font-semibold text-[var(--text-muted)]">
              Trip starts
            </label>
            <input
              id="trip-start"
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                if (e.target.value > endDate) setEndDate(e.target.value);
              }}
              className="mt-1 block rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="trip-end" className="text-xs font-semibold text-[var(--text-muted)]">
              Trip ends
            </label>
            <input
              id="trip-end"
              type="date"
              value={endDate}
              min={startDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1 block rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm"
            />
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-[var(--surface-muted)] px-3.5 py-2.5 text-xs text-[var(--text-muted)]">
            <CalendarOff className="h-4 w-4 text-teal-700 dark:text-teal-300" />
            <span>
              {plan.skippedHolidays.length} college holiday
              {plan.skippedHolidays.length === 1 ? '' : 's'} automatically excluded
            </span>
          </div>
        </div>

        {plan.skippedHolidays.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {plan.skippedHolidays.map((h) => (
              <span
                key={h.id}
                className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200"
              >
                {formatReadableDate(h.date)} · {h.label}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Aggregate impact */}
      <section className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-teal-50 p-2.5 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
              <Plane className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Overall aggregate impact</h2>
              <p className="text-xs text-[var(--text-muted)]">
                {plan.aggregate.classesInRange} class{plan.aggregate.classesInRange === 1 ? '' : 'es'} fall in this range
              </p>
            </div>
          </div>
          <VerdictBadge verdict={plan.aggregate.verdict} />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-[var(--surface-muted)] p-3.5">
            <p className="text-xs text-[var(--text-muted)]">Worst-case % (miss all)</p>
            <p className="mt-1 text-2xl font-bold">
              {plan.aggregate.worstCasePercentage === null
                ? '—'
                : `${plan.aggregate.worstCasePercentage.toFixed(1)}%`}
            </p>
          </div>
          <div className="rounded-xl bg-[var(--surface-muted)] p-3.5">
            <p className="text-xs text-[var(--text-muted)]">Min classes to attend</p>
            <p className="mt-1 text-2xl font-bold">
              {plan.aggregate.minToAttend} / {plan.aggregate.classesInRange}
            </p>
          </div>
          <div className="col-span-2 rounded-xl bg-[var(--surface-muted)] p-3.5 sm:col-span-1">
            <p className="text-xs text-[var(--text-muted)]">Target threshold</p>
            <p className="mt-1 text-2xl font-bold">{threshold}%</p>
          </div>
        </div>
      </section>

      {/* Urgency-ranked subjects */}
      <section className="mt-6 space-y-3">
        <h2 className="text-sm font-semibold text-[var(--text-muted)]">
          Subject impact (ranked by urgency — prioritize from top to bottom)
        </h2>
        {plan.subjects.map((item, idx) => (
          <div
            key={item.subjectId}
            className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-xs font-bold text-[var(--text-muted)]">
                  #{idx + 1}
                </span>
                <h3 className="text-base font-semibold">{item.subjectName}</h3>
                <VerdictBadge verdict={item.verdict} />
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Current:{' '}
                {item.currentPercentage === null ? 'No classes' : `${item.currentPercentage.toFixed(1)}%`}{' '}
                ({item.currentAttended}/{item.currentHeld}) ·{' '}
                <strong>{item.classesInRange}</strong> class
                {item.classesInRange === 1 ? '' : 'es'} during trip
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm sm:flex sm:items-center sm:gap-6">
              <div>
                <p className="text-[11px] uppercase tracking-wide text-[var(--text-muted)]">
                  Worst case
                </p>
                <p className="font-bold">
                  {item.worstCasePercentage === null
                    ? '—'
                    : `${item.worstCasePercentage.toFixed(1)}%`}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-[var(--text-muted)]">
                  Attend at least
                </p>
                <p className="font-bold">
                  {item.minToAttend > item.classesInRange
                    ? `Impossible (${item.minToAttend}/${item.classesInRange})`
                    : `${item.minToAttend} / ${item.classesInRange}`}
                </p>
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* What-if skip slider */}
      {whatIfSubject && whatIf && (
        <section className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-teal-700 dark:text-teal-300" />
            <h2 className="text-base font-bold">“What if I skip the next N classes?”</h2>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 sm:items-center">
            <div className="space-y-3">
              <select
                value={whatIfSubject.subject.id}
                onChange={(e) => setSelectedSubId(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm"
              >
                {subjectStats.map((s) => (
                  <option key={s.subject.id} value={s.subject.id}>
                    {s.subject.name}
                  </option>
                ))}
              </select>
              <div>
                <label htmlFor="planner-skip" className="text-sm font-medium">
                  Skip next <strong>{skipN}</strong> class{skipN === 1 ? '' : 'es'}
                </label>
                <input
                  id="planner-skip"
                  type="range"
                  min={0}
                  max={15}
                  value={skipN}
                  onChange={(e) => setSkipN(Number(e.target.value))}
                  className="mt-2 w-full accent-teal-700"
                />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[var(--surface-muted)] p-4">
              <div>
                <p className="text-xs text-[var(--text-muted)]">Projected attendance</p>
                <p className="text-3xl font-extrabold">
                  {whatIf.projectedPercentage === null
                    ? '—'
                    : `${whatIf.projectedPercentage.toFixed(1)}%`}
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  {whatIf.projectedAttended}/{whatIf.projectedHeld} classes
                </p>
              </div>
              <StatusBadge status={whatIf.status} />
            </div>
          </div>
        </section>
      )}
    </AppShell>
  );
}
