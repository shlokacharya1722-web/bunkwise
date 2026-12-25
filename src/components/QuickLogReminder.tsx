'use client';

import { Bell } from 'lucide-react';
import { useBunkWise } from '@/lib/store';
import { formatTime12h, getEndTime, getLocalDateString, minutesUntilTime } from '@/lib/utils';

export function QuickLogReminder() {
  const { state, activeSlots, activeSubjects, logAttendance } = useBunkWise();

  if (!state.profile.inAppReminders) return null;

  const today = getLocalDateString();
  const weekday = new Date().getDay();

  // Find today's unlogged class ending within 5 min or already ended today
  const dueSlot = activeSlots
    .filter((slot) => slot.weekday === weekday)
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
    .find((slot) => {
      const alreadyLogged = state.logs.some(
        (l) => l.slotId === slot.id && l.logDate === today
      );
      if (alreadyLogged) return false;
      const end = getEndTime(slot.startTime, slot.durationMin);
      const minsLeft = minutesUntilTime(end);
      return minsLeft <= 5 && minsLeft >= -180;
    });

  if (!dueSlot) return null;

  const subject = activeSubjects.find((s) => s.id === dueSlot.subjectId);
  if (!subject) return null;
  const endTime = getEndTime(dueSlot.startTime, dueSlot.durationMin);

  return (
    <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-teal-200 bg-teal-50/90 p-4 dark:border-teal-800 dark:bg-teal-950/50 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 rounded-xl bg-teal-600 p-2 text-white">
          <Bell className="h-4 w-4" aria-hidden="true" />
        </div>
        <div>
          <p className="text-sm font-semibold text-teal-950 dark:text-teal-100">
            {subject.name} {minutesUntilTime(endTime) >= 0 ? 'ends' : 'ended'} at{' '}
            {formatTime12h(endTime)}. Were you there?
          </p>
          <p className="text-xs text-teal-800/80 dark:text-teal-200/80">
            In-app class-end reminder · One tap to log
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() =>
            logAttendance({
              subjectId: subject.id,
              slotId: dueSlot.id,
              logDate: today,
              status: 'present',
              weight: dueSlot.countsAs,
              source: 'notification',
            })
          }
          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          Present
        </button>
        <button
          type="button"
          onClick={() =>
            logAttendance({
              subjectId: subject.id,
              slotId: dueSlot.id,
              logDate: today,
              status: 'absent',
              weight: dueSlot.countsAs,
              source: 'notification',
            })
          }
          className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
        >
          Bunked
        </button>
        <button
          type="button"
          onClick={() =>
            logAttendance({
              subjectId: subject.id,
              slotId: dueSlot.id,
              logDate: today,
              status: 'cancelled',
              weight: dueSlot.countsAs,
              source: 'notification',
            })
          }
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          Cancelled
        </button>
      </div>
    </div>
  );
}
