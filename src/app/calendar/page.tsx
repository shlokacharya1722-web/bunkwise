'use client';

import { useMemo, useState } from 'react';
import { CalendarOff, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useBunkWise } from '@/lib/store';
import type { AttendanceStatus } from '@/lib/types';
import { formatReadableDate, getLocalDateString, WEEKDAYS_SHORT } from '@/lib/utils';

export default function CalendarPage() {
  const {
    state,
    activeSubjects,
    activeSlots,
    activeHolidays,
    logAttendance,
    deleteLog,
    toggleHoliday,
  } = useBunkWise();

  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth()); // 0-indexed
  const [selectedDate, setSelectedDate] = useState(getLocalDateString(today));
  const [holidayLabel, setHolidayLabel] = useState('College Holiday');

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  const days = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ dateStr: string; day: number } | null> = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) {
      const m = String(viewMonth + 1).padStart(2, '0');
      const dayStr = String(d).padStart(2, '0');
      cells.push({ dateStr: `${viewYear}-${m}-${dayStr}`, day: d });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const holidayMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const h of activeHolidays) m.set(h.date, h.label);
    return m;
  }, [activeHolidays]);

  const selectedLogs = useMemo(
    () => state.logs.filter((l) => l.logDate === selectedDate),
    [state.logs, selectedDate]
  );

  const selectedWeekday = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1).getDay();
  }, [selectedDate]);

  const slotsForSelectedDay = useMemo(
    () =>
      activeSlots
        .filter((sl) => sl.weekday === selectedWeekday)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [activeSlots, selectedWeekday]
  );

  const isSelectedHoliday = holidayMap.has(selectedDate);

  const changeMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  return (
    <AppShell
      title="Calendar"
      subtitle="Edit any past attendance log or mark college holidays"
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Month Grid */}
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold">{monthLabel}</h2>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => changeMonth(-1)}
                className="rounded-lg border border-[var(--border)] p-1.5 hover:bg-[var(--surface-muted)]"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => changeMonth(1)}
                className="rounded-lg border border-[var(--border)] p-1.5 hover:bg-[var(--surface-muted)]"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-[var(--text-muted)]">
            {WEEKDAYS_SHORT.map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1.5">
            {days.map((cell, i) => {
              if (!cell) return <div key={`empty-${i}`} />;
              const dayLogs = state.logs.filter((l) => l.logDate === cell.dateStr);
              const isHoliday = holidayMap.has(cell.dateStr);
              const isSelected = cell.dateStr === selectedDate;
              const hasAbsent = dayLogs.some((l) => l.status === 'absent');
              const hasPresent = dayLogs.some((l) => l.status === 'present');

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateStr)}
                  className={`flex h-12 flex-col items-center justify-center rounded-xl border text-sm font-medium transition-colors ${
                    isSelected
                      ? 'border-teal-700 bg-teal-50 text-teal-900 dark:bg-teal-950/60 dark:text-teal-100'
                      : isHoliday
                        ? 'border-indigo-200 bg-indigo-50/70 text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-200'
                        : 'border-transparent hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  <span>{cell.day}</span>
                  <div className="mt-0.5 flex gap-1">
                    {isHoliday && <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />}
                    {hasPresent && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />}
                    {hasAbsent && <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />}
                  </div>
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-4 text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Present
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-500" /> Absent
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-indigo-500" /> College Holiday
            </span>
          </div>
        </section>

        {/* Selected Date Editor */}
        <section className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-5">
          <div>
            <h2 className="text-base font-bold">{formatReadableDate(selectedDate)}</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Changes recalculate all subject & aggregate totals immediately.
            </p>
          </div>

          {/* Holiday toggle */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <CalendarOff className="h-4 w-4 text-indigo-600 dark:text-indigo-300" />
              <span>{isSelectedHoliday ? 'Marked as College Holiday' : 'College holiday'}</span>
            </div>
            {!isSelectedHoliday && (
              <input
                value={holidayLabel}
                onChange={(e) => setHolidayLabel(e.target.value)}
                placeholder="Holiday name"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs"
              />
            )}
            <button
              type="button"
              onClick={() => toggleHoliday(selectedDate, holidayLabel)}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--surface-muted)]"
            >
              {isSelectedHoliday ? 'Remove holiday' : 'Mark date as holiday'}
            </button>
          </div>

          {/* Scheduled slots for date */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Scheduled classes
            </h3>
            {slotsForSelectedDay.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No recurring classes on this weekday.</p>
            ) : (
              slotsForSelectedDay.map((slot) => {
                const sub = activeSubjects.find((s) => s.id === slot.subjectId);
                const log = selectedLogs.find((l) => l.slotId === slot.id);
                return (
                  <div
                    key={slot.id}
                    className="rounded-xl border border-[var(--border)] p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{sub?.name ?? 'Subject'}</span>
                      <span className="text-xs text-[var(--text-muted)]">{slot.startTime}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['present', 'absent', 'cancelled'] as AttendanceStatus[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            logAttendance({
                              subjectId: slot.subjectId,
                              slotId: slot.id,
                              logDate: selectedDate,
                              status: st,
                              weight: slot.countsAs,
                              source: 'edited',
                            })
                          }
                          className={`rounded-lg border py-1 text-xs font-semibold capitalize ${
                            log?.status === st
                              ? st === 'present'
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : st === 'absent'
                                  ? 'border-rose-600 bg-rose-600 text-white'
                                  : 'border-slate-700 bg-slate-700 text-white'
                              : 'border-[var(--border)] hover:bg-[var(--surface-muted)]'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Extra logs */}
          {selectedLogs.filter((l) => l.slotId === null).length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Extra classes
              </h3>
              {selectedLogs
                .filter((l) => l.slotId === null)
                .map((log) => {
                  const sub = activeSubjects.find((s) => s.id === log.subjectId);
                  return (
                    <div
                      key={log.id}
                      className="flex items-center justify-between rounded-xl border border-[var(--border)] px-3 py-2 text-xs"
                    >
                      <span>
                        <strong>{sub?.name}</strong> · {log.status} (w{log.weight})
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteLog(log.id)}
                        className="text-[var(--text-muted)] hover:text-rose-600"
                        aria-label="Delete log"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
