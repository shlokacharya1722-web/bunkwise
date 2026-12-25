import type {
  AttendanceLog,
  EnforcementRule,
  HealthStatus,
  Holiday,
  HolidayVerdict,
  Subject,
  TimetableSlot,
} from '../types';

export const DEFAULT_THRESHOLD = 75;
export const MIN_THRESHOLD = 50;
export const MAX_THRESHOLD = 99;
export const CAUTION_BAND = 5;
const EPS = 1e-9;

export function clampThreshold(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_THRESHOLD;
  return Math.min(MAX_THRESHOLD, Math.max(MIN_THRESHOLD, Math.round(value * 100) / 100));
}

export function roundPercent(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Status color rules (always paired with icon + text in UI):
 * - empty: T === 0
 * - shortage (red): P < p
 * - caution (amber): p <= P < p + 5
 * - safe (green): P >= p + 5
 */
export function getHealthStatus(percentage: number | null, threshold: number): HealthStatus {
  if (percentage === null) return 'empty';
  const t = clampThreshold(threshold);
  if (percentage + EPS < t) return 'shortage';
  if (percentage + EPS < t + CAUTION_BAND) return 'caution';
  return 'safe';
}

export interface SubjectStats {
  attended: number;
  held: number;
  percentage: number | null;
  status: HealthStatus;
  safeBunks: number;
  recoveryNeeded: number | null; // null means impossible (e.g. p = 100%)
  message: string;
}

export function computeAttendanceStats(
  attendedRaw: number,
  heldRaw: number,
  thresholdRaw: number
): SubjectStats {
  const attended = Math.max(0, Math.floor(attendedRaw));
  const held = Math.max(0, Math.floor(heldRaw));
  const threshold = Number.isFinite(thresholdRaw) ? thresholdRaw : DEFAULT_THRESHOLD;

  if (held === 0) {
    return {
      attended: 0,
      held: 0,
      percentage: null,
      status: 'empty',
      safeBunks: 0,
      recoveryNeeded: 0,
      message: 'No classes yet.',
    };
  }

  const p = threshold / 100;
  const rawPercent = (attended / held) * 100;
  const percentage = roundPercent(rawPercent);

  // Use integer-safe comparison: attended * 100 >= threshold * held
  const isSafe = attended * 100 + EPS >= threshold * held;

  if (isSafe) {
    let safeBunks = 0;
    if (p > 0) {
      // floor(A / p - T) with epsilon to avoid floating point dropping 75.00% below integer
      safeBunks = Math.max(0, Math.floor(attended / p - held + EPS));
    }
    const status: HealthStatus =
      rawPercent + EPS < threshold + CAUTION_BAND ? 'caution' : 'safe';

    const message =
      safeBunks === 0
        ? 'Right on the edge. Attend the next class to build a buffer.'
        : safeBunks === 1
          ? 'You can safely skip 1 more class.'
          : `You can safely skip ${safeBunks} more classes.`;

    return {
      attended,
      held,
      percentage,
      status,
      safeBunks,
      recoveryNeeded: 0,
      message,
    };
  }

  // Shortage path
  if (p >= 1 - EPS) {
    return {
      attended,
      held,
      percentage,
      status: 'shortage',
      safeBunks: 0,
      recoveryNeeded: null,
      message: 'Recovery impossible at 100% threshold.',
    };
  }

  const numerator = p * held - attended;
  const denominator = 1 - p;
  const recoveryNeeded = Math.max(1, Math.ceil(numerator / denominator - EPS));
  const message =
    recoveryNeeded === 1
      ? 'Shortage! Attend the next class to recover.'
      : `Shortage! Attend the next ${recoveryNeeded} classes in a row.`;

  return {
    attended,
    held,
    percentage,
    status: 'shortage',
    safeBunks: 0,
    recoveryNeeded,
    message,
  };
}

/**
 * Derive current A and T for a subject from baseline + logs.
 * Cancelled classes never affect A or T.
 */
export function computeSubjectTotals(
  subject: Pick<Subject, 'id' | 'baselineAttended' | 'baselineHeld'>,
  logs: Pick<AttendanceLog, 'subjectId' | 'status' | 'weight'>[]
): { attended: number; held: number; bunksTaken: number } {
  let attended = subject.baselineAttended;
  let held = subject.baselineHeld;

  for (const log of logs) {
    if (log.subjectId !== subject.id) continue;
    const weight = Math.max(1, Math.floor(log.weight || 1));
    if (log.status === 'cancelled') continue;
    held += weight;
    if (log.status === 'present') {
      attended += weight;
    }
  }

  return {
    attended,
    held,
    bunksTaken: Math.max(0, held - attended),
  };
}

export interface SubjectWithStats {
  subject: Subject;
  stats: SubjectStats;
  bunksTaken: number;
}

export interface AggregateStats extends SubjectStats {
  totalBunks: number;
  safeSubjectsCount: number;
  cautionSubjectsCount: number;
  shortageSubjectsCount: number;
  advisory: string;
  primaryView: EnforcementRule;
}

export function computeAggregateStats(
  subjects: SubjectWithStats[],
  threshold: number,
  enforcementRule: EnforcementRule = 'subject'
): AggregateStats {
  let totalAttended = 0;
  let totalHeld = 0;
  let safeSubjectsCount = 0;
  let cautionSubjectsCount = 0;
  let shortageSubjectsCount = 0;

  const shortageSubjects: SubjectWithStats[] = [];

  for (const item of subjects) {
    totalAttended += item.stats.attended;
    totalHeld += item.stats.held;
    if (item.stats.status === 'safe') safeSubjectsCount += 1;
    else if (item.stats.status === 'caution') cautionSubjectsCount += 1;
    else if (item.stats.status === 'shortage') {
      shortageSubjectsCount += 1;
      shortageSubjects.push(item);
    }
  }

  const base = computeAttendanceStats(totalAttended, totalHeld, threshold);
  const advisory = buildSmartAdvisory(base, shortageSubjects, enforcementRule);

  return {
    ...base,
    totalBunks: Math.max(0, totalHeld - totalAttended),
    safeSubjectsCount,
    cautionSubjectsCount,
    shortageSubjectsCount,
    advisory,
    primaryView: enforcementRule,
  };
}

export function buildSmartAdvisory(
  aggregate: SubjectStats,
  shortageSubjects: SubjectWithStats[],
  enforcementRule: EnforcementRule
): string {
  if (aggregate.held === 0) {
    return 'Log your first class to start tracking your attendance cushion.';
  }

  const sortedShortage = [...shortageSubjects].sort(
    (a, b) => (a.stats.percentage ?? 100) - (b.stats.percentage ?? 100)
  );

  if (aggregate.status !== 'shortage' && sortedShortage.length > 0) {
    const worst = sortedShortage[0];
    const aggText = `${aggregate.percentage?.toFixed(1)}%`;
    const subText = `${worst.stats.percentage?.toFixed(1)}%`;
    const extra =
      sortedShortage.length > 1 ? ` (and ${sortedShortage.length - 1} more)` : '';
    return enforcementRule === 'subject'
      ? `Overall is safe (${aggText}), but ${worst.subject.name} is at ${subText}${extra}. Prioritize those classes next.`
      : `Aggregate rule is safe (${aggText}). Heads up: ${worst.subject.name} is at ${subText}${extra}.`;
  }

  if (aggregate.status === 'shortage') {
    if (sortedShortage.length > 0) {
      const worst = sortedShortage[0];
      return `Overall is below target (${aggregate.percentage?.toFixed(1)}%). Start by recovering ${worst.subject.name} (${worst.stats.percentage?.toFixed(1)}%).`;
    }
    return aggregate.message;
  }

  if (aggregate.status === 'caution') {
    return `You are within ${CAUTION_BAND}% of your threshold. Stay consistent this week to build breathing room.`;
  }

  return aggregate.safeBunks > 0
    ? `All subjects are in good shape. You have an overall cushion of ${aggregate.safeBunks} class${aggregate.safeBunks === 1 ? '' : 'es'}.`
    : 'All subjects are safely above your threshold.';
}

export interface WhatIfResult {
  skipCount: number;
  projectedAttended: number;
  projectedHeld: number;
  projectedPercentage: number | null;
  status: HealthStatus;
  recoveryNeeded: number | null;
  safeBunksRemaining: number;
}

export function computeWhatIfSkip(
  attended: number,
  held: number,
  skipCount: number,
  threshold: number
): WhatIfResult {
  const n = Math.max(0, Math.floor(skipCount));
  const projectedHeld = Math.max(0, Math.floor(held)) + n;
  const projectedAttended = Math.max(0, Math.floor(attended));
  const stats = computeAttendanceStats(projectedAttended, projectedHeld, threshold);
  return {
    skipCount: n,
    projectedAttended: stats.attended,
    projectedHeld: stats.held,
    projectedPercentage: stats.percentage,
    status: stats.status,
    recoveryNeeded: stats.recoveryNeeded,
    safeBunksRemaining: stats.safeBunks,
  };
}

export interface HolidaySubjectProjection {
  subjectId: string;
  subjectName: string;
  currentAttended: number;
  currentHeld: number;
  currentPercentage: number | null;
  classesInRange: number; // n (weighted by countsAs)
  worstCasePercentage: number | null; // A / (T + n)
  minToAttend: number; // k_min
  verdict: HolidayVerdict;
  urgencyScore: number; // higher = prioritize attending first
}

export interface HolidayPlanResult {
  startDate: string;
  endDate: string;
  skippedHolidays: Holiday[];
  subjects: HolidaySubjectProjection[];
  aggregate: {
    currentAttended: number;
    currentHeld: number;
    classesInRange: number;
    worstCasePercentage: number | null;
    minToAttend: number;
    verdict: HolidayVerdict;
  };
}

function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

function toLocalDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeHolidayPlan(
  subjectsWithStats: SubjectWithStats[],
  slots: TimetableSlot[],
  holidays: Holiday[],
  startDate: string,
  endDate: string,
  thresholdRaw: number
): HolidayPlanResult {
  const threshold = Number.isFinite(thresholdRaw) ? clampThreshold(thresholdRaw) : DEFAULT_THRESHOLD;
  const p = threshold / 100;

  if (!startDate || !endDate || startDate > endDate) {
    return {
      startDate,
      endDate,
      skippedHolidays: [],
      subjects: [],
      aggregate: {
        currentAttended: 0,
        currentHeld: 0,
        classesInRange: 0,
        worstCasePercentage: null,
        minToAttend: 0,
        verdict: 'no-classes',
      },
    };
  }

  const holidayMap = new Map<string, Holiday>();
  for (const h of holidays) {
    holidayMap.set(h.date, h);
  }

  const activeSlots = slots.filter((s) => s.isActive);
  const countsBySubject = new Map<string, number>();
  const skippedHolidays: Holiday[] = [];

  const cursor = parseLocalDate(startDate);
  const end = parseLocalDate(endDate);

  while (cursor <= end) {
    const iso = toLocalDateStr(cursor);
    const holiday = holidayMap.get(iso);
    if (holiday) {
      skippedHolidays.push(holiday);
    } else {
      const weekday = cursor.getDay();
      for (const slot of activeSlots) {
        if (slot.weekday === weekday) {
          const prev = countsBySubject.get(slot.subjectId) ?? 0;
          countsBySubject.set(slot.subjectId, prev + Math.max(1, slot.countsAs || 1));
        }
      }
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  const evaluate = (A: number, T: number, n: number) => {
    if (n === 0) {
      const currentPct = T === 0 ? null : roundPercent((A / T) * 100);
      return {
        worstCasePercentage: currentPct,
        minToAttend: 0,
        verdict: (T === 0 ? 'no-classes' : A * 100 + EPS >= threshold * T ? 'safe' : 'impossible') as HolidayVerdict,
      };
    }

    const worstCasePercentage = roundPercent((A / (T + n)) * 100);
    const minToAttend = Math.max(0, Math.ceil(p * (T + n) - A - EPS));

    let verdict: HolidayVerdict;
    if (minToAttend === 0) {
      verdict = 'safe';
    } else if (minToAttend > n) {
      verdict = 'impossible';
    } else {
      verdict = 'risky';
    }

    return { worstCasePercentage, minToAttend, verdict };
  };

  let aggA = 0;
  let aggT = 0;
  let aggN = 0;

  const projections: HolidaySubjectProjection[] = subjectsWithStats.map((item) => {
    const A = item.stats.attended;
    const T = item.stats.held;
    const n = countsBySubject.get(item.subject.id) ?? 0;
    aggA += A;
    aggT += T;
    aggN += n;

    const { worstCasePercentage, minToAttend, verdict } = evaluate(A, T, n);

    const verdictWeight =
      verdict === 'impossible' ? 300 : verdict === 'risky' ? 200 : verdict === 'safe' ? 100 : 0;
    const dropFactor =
      worstCasePercentage !== null ? Math.max(0, threshold - worstCasePercentage) : 0;
    const urgencyScore = verdictWeight + minToAttend * 5 + dropFactor;

    return {
      subjectId: item.subject.id,
      subjectName: item.subject.name,
      currentAttended: A,
      currentHeld: T,
      currentPercentage: item.stats.percentage,
      classesInRange: n,
      worstCasePercentage,
      minToAttend,
      verdict,
      urgencyScore,
    };
  });

  projections.sort((a, b) => b.urgencyScore - a.urgencyScore);

  const aggEval = evaluate(aggA, aggT, aggN);

  return {
    startDate,
    endDate,
    skippedHolidays,
    subjects: projections,
    aggregate: {
      currentAttended: aggA,
      currentHeld: aggT,
      classesInRange: aggN,
      worstCasePercentage: aggEval.worstCasePercentage,
      minToAttend: aggEval.minToAttend,
      verdict: aggEval.verdict,
    },
  };
}
