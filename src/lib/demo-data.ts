import type { BunkWiseState } from './types';
import { addDays, getLocalDateString } from './utils';

export function createEmptyState(): BunkWiseState {
  return {
    initialized: false,
    mode: 'demo',
    profile: {
      fullName: '',
      course: '',
      theme: 'system',
      inAppReminders: true,
    },
    semesters: [],
    subjects: [],
    slots: [],
    logs: [],
    holidays: [],
    reports: [],
    pendingSyncCount: 0,
  };
}

export function createDemoState(): BunkWiseState {
  const today = getLocalDateString();
  const todayWeekday = new Date().getDay();
  const startedAt = addDays(today, -45);
  const upcomingHoliday = addDays(today, 5);

  const semId = 'sem_current';
  const prevSemId = 'sem_prev_2';

  const makeSlotDays = (subjectId: string, baseStart: string, room: string, durationMin = 60, countsAs = 1) => {
    // Ensure demo dashboard always shows classes today regardless of day of week
    const days = new Set<number>([todayWeekday, (todayWeekday + 1) % 7, (todayWeekday + 3) % 7]);
    return Array.from(days).map((weekday, idx) => ({
      id: `slot_${subjectId}_${idx}`,
      subjectId,
      weekday,
      startTime: baseStart,
      durationMin,
      countsAs,
      room,
      isActive: true,
    }));
  };

  return {
    initialized: true,
    mode: 'demo',
    profile: {
      fullName: 'Aarav Mehta',
      course: 'BBA Finance',
      theme: 'system',
      inAppReminders: true,
    },
    semesters: [
      {
        id: prevSemId,
        number: 2,
        threshold: 75,
        enforcementRule: 'subject',
        isActive: false,
        startedAt: addDays(startedAt, -150),
        endedAt: addDays(startedAt, -15),
      },
      {
        id: semId,
        number: 3,
        threshold: 75,
        enforcementRule: 'subject',
        isActive: true,
        startedAt,
      },
    ],
    subjects: [
      {
        id: 'sub_fa',
        semesterId: semId,
        name: 'Financial Accounting',
        type: 'core',
        baselineAttended: 18,
        baselineHeld: 20,
      },
      {
        id: 'sub_bl',
        semesterId: semId,
        name: 'Business Law',
        type: 'core',
        baselineAttended: 13,
        baselineHeld: 19,
      },
      {
        id: 'sub_stat',
        semesterId: semId,
        name: 'Business Statistics',
        type: 'core',
        baselineAttended: 15,
        baselineHeld: 19,
      },
      {
        id: 'sub_lab',
        semesterId: semId,
        name: 'Excel & Modeling Lab',
        type: 'lab',
        baselineAttended: 12,
        baselineHeld: 14,
      },
    ],
    slots: [
      ...makeSlotDays('sub_fa', '09:00', 'Room 204'),
      ...makeSlotDays('sub_bl', '10:15', 'Room 108'),
      ...makeSlotDays('sub_stat', '11:30', 'Room 302'),
      ...makeSlotDays('sub_lab', '14:00', 'Finance Lab 1', 120, 2),
    ],
    logs: [
      {
        id: 'log_1',
        subjectId: 'sub_fa',
        slotId: 'slot_sub_fa_0',
        logDate: addDays(today, -2),
        status: 'present',
        weight: 1,
        source: 'app',
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'log_2',
        subjectId: 'sub_bl',
        slotId: 'slot_sub_bl_0',
        logDate: addDays(today, -2),
        status: 'absent',
        weight: 1,
        source: 'app',
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'log_3',
        subjectId: 'sub_stat',
        slotId: 'slot_sub_stat_0',
        logDate: addDays(today, -1),
        status: 'present',
        weight: 1,
        source: 'app',
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'log_4',
        subjectId: 'sub_lab',
        slotId: 'slot_sub_lab_0',
        logDate: addDays(today, -1),
        status: 'cancelled',
        weight: 2,
        source: 'app',
        updatedAt: new Date().toISOString(),
      },
    ],
    holidays: [
      {
        id: 'hol_1',
        semesterId: semId,
        date: upcomingHoliday,
        label: 'College Founders Day',
      },
    ],
    reports: [
      {
        id: 'rep_sem2',
        semesterId: prevSemId,
        semesterNumber: 2,
        course: 'BBA Finance',
        studentName: 'Aarav Mehta',
        threshold: 75,
        enforcementRule: 'subject',
        startedAt: addDays(startedAt, -150),
        endedAt: addDays(startedAt, -15),
        totalAttended: 132,
        totalHeld: 160,
        totalBunks: 28,
        aggregatePercentage: 82.5,
        aggregatePassed: true,
        subjects: [
          {
            subjectId: 'old_1',
            name: 'Microeconomics',
            type: 'core',
            attended: 36,
            held: 42,
            bunksTaken: 6,
            percentage: 85.71,
            passed: true,
          },
          {
            subjectId: 'old_2',
            name: 'Corporate Finance',
            type: 'core',
            attended: 31,
            held: 40,
            bunksTaken: 9,
            percentage: 77.5,
            passed: true,
          },
          {
            subjectId: 'old_3',
            name: 'Cost Accounting',
            type: 'core',
            attended: 33,
            held: 38,
            bunksTaken: 5,
            percentage: 86.84,
            passed: true,
          },
          {
            subjectId: 'old_4',
            name: 'Data Analytics Lab',
            type: 'lab',
            attended: 32,
            held: 40,
            bunksTaken: 8,
            percentage: 80,
            passed: true,
          },
        ],
        createdAt: new Date().toISOString(),
      },
    ],
    pendingSyncCount: 0,
  };
}
