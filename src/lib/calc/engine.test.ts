import { describe, expect, it } from 'vitest';
import {
  computeAggregateStats,
  computeAttendanceStats,
  computeHolidayPlan,
  computeSubjectTotals,
  computeWhatIfSkip,
  getHealthStatus,
} from './engine';
import type { Holiday, Subject, TimetableSlot } from '../types';

describe('computeAttendanceStats', () => {
  it('handles T = 0 without dividing by zero', () => {
    const res = computeAttendanceStats(0, 0, 75);
    expect(res.percentage).toBeNull();
    expect(res.status).toBe('empty');
    expect(res.safeBunks).toBe(0);
    expect(res.recoveryNeeded).toBe(0);
    expect(res.message).toBe('No classes yet.');
  });

  it('treats exactly 75.00% as safe (caution band) with 0 safe bunks', () => {
    const res = computeAttendanceStats(15, 20, 75);
    expect(res.percentage).toBe(75);
    expect(res.status).toBe('caution');
    expect(res.safeBunks).toBe(0);
    expect(res.recoveryNeeded).toBe(0);
  });

  it('returns green safe status when >= threshold + 5', () => {
    const res = computeAttendanceStats(16, 20, 75);
    expect(res.percentage).toBe(80);
    expect(res.status).toBe('safe');
    expect(res.safeBunks).toBe(1);
  });

  it('computes safe bunks correctly with floating-point safety', () => {
    const res = computeAttendanceStats(30, 35, 75);
    // 30 / 0.75 = 40 -> 40 - 35 = 5 safe bunks
    expect(res.safeBunks).toBe(5);
    expect(res.status).toBe('safe');
  });

  it('computes recovery runway accurately when below threshold', () => {
    // 10 / 16 = 62.5%, need (0.75*16 - 10) / 0.25 = 2 / 0.25 = 8 classes
    const res = computeAttendanceStats(10, 16, 75);
    expect(res.percentage).toBe(62.5);
    expect(res.status).toBe('shortage');
    expect(res.recoveryNeeded).toBe(8);
  });

  it('guards against divide-by-zero if threshold = 100% is ever passed', () => {
    const res = computeAttendanceStats(9, 10, 100);
    expect(res.status).toBe('shortage');
    expect(res.recoveryNeeded).toBeNull();
    expect(res.message).toContain('impossible');
  });

  it('supports threshold = 99%', () => {
    const res = computeAttendanceStats(98, 100, 99);
    // (0.99*100 - 98) / 0.01 = 100 classes
    expect(res.recoveryNeeded).toBe(100);
    expect(res.status).toBe('shortage');
  });
});

describe('getHealthStatus', () => {
  it('follows green >= p+5, amber p <= P < p+5, red < p', () => {
    expect(getHealthStatus(74.99, 75)).toBe('shortage');
    expect(getHealthStatus(75, 75)).toBe('caution');
    expect(getHealthStatus(79.99, 75)).toBe('caution');
    expect(getHealthStatus(80, 75)).toBe('safe');
  });
});

describe('computeSubjectTotals', () => {
  it('respects baseline, slot weight, and ignores cancelled classes', () => {
    const totals = computeSubjectTotals(
      { id: 's1', baselineAttended: 10, baselineHeld: 12 },
      [
        { subjectId: 's1', status: 'present', weight: 2 },
        { subjectId: 's1', status: 'absent', weight: 1 },
        { subjectId: 's1', status: 'cancelled', weight: 2 },
        { subjectId: 'other', status: 'present', weight: 1 },
      ]
    );
    expect(totals).toEqual({ attended: 12, held: 15, bunksTaken: 3 });
  });
});

describe('computeAggregateStats', () => {
  it('emits smart advisory when overall is safe but a subject is short', () => {
    const s1: Subject = {
      id: '1',
      semesterId: 'sem1',
      name: 'Accounting',
      type: 'core',
      baselineAttended: 0,
      baselineHeld: 0,
    };
    const s2: Subject = {
      id: '2',
      semesterId: 'sem1',
      name: 'Business Law',
      type: 'core',
      baselineAttended: 0,
      baselineHeld: 0,
    };

    const agg = computeAggregateStats(
      [
        { subject: s1, stats: computeAttendanceStats(18, 20, 75), bunksTaken: 2 },
        { subject: s2, stats: computeAttendanceStats(10, 15, 75), bunksTaken: 5 },
      ],
      75,
      'subject'
    );

    expect(agg.percentage).toBe(80);
    expect(agg.status).toBe('safe');
    expect(agg.shortageSubjectsCount).toBe(1);
    expect(agg.advisory).toContain('Business Law');
  });
});

describe('computeWhatIfSkip', () => {
  it('projects percentage after skipping N classes', () => {
    const res = computeWhatIfSkip(16, 20, 2, 75);
    expect(res.projectedAttended).toBe(16);
    expect(res.projectedHeld).toBe(22);
    expect(res.projectedPercentage).toBe(72.73);
    expect(res.status).toBe('shortage');
  });
});

describe('computeHolidayPlan', () => {
  it('skips marked college holidays and ranks urgent subjects first', () => {
    const safeSub: Subject = {
      id: 's-safe',
      semesterId: 'sem',
      name: 'Economics',
      type: 'elective',
      baselineAttended: 0,
      baselineHeld: 0,
    };
    const riskySub: Subject = {
      id: 's-risky',
      semesterId: 'sem',
      name: 'Statistics',
      type: 'core',
      baselineAttended: 0,
      baselineHeld: 0,
    };

    const slots: TimetableSlot[] = [
      {
        id: 'sl1',
        subjectId: 's-safe',
        weekday: 1, // Monday
        startTime: '09:00',
        durationMin: 60,
        countsAs: 1,
        room: 'A1',
        isActive: true,
      },
      {
        id: 'sl2',
        subjectId: 's-risky',
        weekday: 2, // Tuesday
        startTime: '10:00',
        durationMin: 120,
        countsAs: 2,
        room: 'Lab 2',
        isActive: true,
      },
    ];

    const holidays: Holiday[] = [
      { id: 'h1', semesterId: 'sem', date: '2026-12-21', label: 'Founders Day' }, // Monday
    ];

    const plan = computeHolidayPlan(
      [
        { subject: safeSub, stats: computeAttendanceStats(18, 20, 75), bunksTaken: 2 },
        { subject: riskySub, stats: computeAttendanceStats(11, 16, 75), bunksTaken: 5 },
      ],
      slots,
      holidays,
      '2026-12-21', // Mon (holiday)
      '2026-12-22', // Tue (weighted 2)
      75
    );

    expect(plan.skippedHolidays).toHaveLength(1);
    const econ = plan.subjects.find((s) => s.subjectId === 's-safe')!;
    const stats = plan.subjects.find((s) => s.subjectId === 's-risky')!;
    expect(econ.classesInRange).toBe(0);
    expect(stats.classesInRange).toBe(2);
    expect(stats.verdict).toBe('impossible');
    expect(plan.subjects[0].subjectId).toBe('s-risky');
  });
});
