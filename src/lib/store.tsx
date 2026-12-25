'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  clampThreshold,
  computeAggregateStats,
  computeAttendanceStats,
  computeSubjectTotals,
  type AggregateStats,
  type SubjectWithStats,
} from './calc/engine';
import { createDemoState, createEmptyState } from './demo-data';
import type {
  AttendanceLog,
  AttendanceStatus,
  BunkWiseState,
  EnforcementRule,
  Holiday,
  LogSource,
  Profile,
  Semester,
  SemesterReport,
  Subject,
  SubjectType,
  ThemePreference,
  TimetableSlot,
} from './types';
import { getLocalDateString, uid } from './utils';

const STORAGE_KEY = 'bunkwise_state_v1';

interface UndoSnapshot {
  logId: string;
  previousLog: AttendanceLog | null;
  label: string;
}

interface OnboardingPayload {
  fullName: string;
  course: string;
  semesterNumber: number;
  threshold: number;
  enforcementRule: EnforcementRule;
  subjects: Array<{
    tempId: string;
    name: string;
    type: SubjectType;
    baselineAttended: number;
    baselineHeld: number;
  }>;
  slots: Array<{
    subjectTempId: string;
    weekday: number;
    startTime: string;
    durationMin: number;
    countsAs: number;
    room: string;
  }>;
}

interface StoreContextValue {
  state: BunkWiseState;
  hydrated: boolean;
  isOnline: boolean;
  activeSemester: Semester | null;
  activeSubjects: Subject[];
  activeSlots: TimetableSlot[];
  activeHolidays: Holiday[];
  subjectStats: SubjectWithStats[];
  aggregateStats: AggregateStats;
  lastUndo: UndoSnapshot | null;
  loadDemoData: () => void;
  resetAllData: () => void;
  completeOnboarding: (payload: OnboardingPayload) => void;
  updateProfile: (patch: Partial<Profile>) => void;
  setTheme: (theme: ThemePreference) => void;
  updateSemesterSettings: (patch: { threshold?: number; enforcementRule?: EnforcementRule }) => void;
  logAttendance: (input: {
    subjectId: string;
    slotId: string | null;
    logDate: string;
    status: AttendanceStatus;
    weight?: number;
    source?: LogSource;
    note?: string;
  }) => void;
  undoLastLog: () => void;
  clearUndo: () => void;
  deleteLog: (logId: string) => void;
  addSubject: (input: {
    name: string;
    type: SubjectType;
    baselineAttended: number;
    baselineHeld: number;
  }) => string | null;
  updateSubject: (id: string, patch: Partial<Omit<Subject, 'id' | 'semesterId'>>) => void;
  deleteSubject: (id: string) => void;
  addSlot: (input: Omit<TimetableSlot, 'id' | 'isActive'>) => void;
  updateSlot: (id: string, patch: Partial<Omit<TimetableSlot, 'id'>>) => void;
  softDeleteSlot: (id: string) => void;
  toggleHoliday: (date: string, label?: string) => void;
  endSemesterAndRollover: () => SemesterReport | null;
  exportDataJson: () => string;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function BunkWiseProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<BunkWiseState>(createEmptyState);
  const [hydrated, setHydrated] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [lastUndo, setLastUndo] = useState<UndoSnapshot | null>(null);

  // Hydrate from localStorage once on mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as BunkWiseState;
        setState(parsed);
      }
    } catch {
      // Ignore corrupt storage
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist changes to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Quota exceeded or private mode
    }
  }, [state, hydrated]);

  // Track online/offline state for offline queue badge
  useEffect(() => {
    if (typeof window === 'undefined') return;
    setIsOnline(navigator.onLine);
    const handleOnline = () => {
      setIsOnline(true);
      setState((prev) => ({ ...prev, pendingSyncCount: 0 }));
    };
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Apply light/dark theme to <html>
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const theme = state.profile.theme;
    const prefersDark =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    const shouldDark = theme === 'dark' || (theme === 'system' && prefersDark);
    root.classList.toggle('dark', shouldDark);
  }, [state.profile.theme]);

  // Register PWA service worker in production
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator &&
      process.env.NODE_ENV === 'production'
    ) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
  }, []);

  const activeSemester = useMemo(
    () => state.semesters.find((s) => s.isActive) ?? null,
    [state.semesters]
  );

  const activeSubjects = useMemo(() => {
    if (!activeSemester) return [];
    return state.subjects.filter((s) => s.semesterId === activeSemester.id);
  }, [state.subjects, activeSemester]);

  const activeSubjectIds = useMemo(
    () => new Set(activeSubjects.map((s) => s.id)),
    [activeSubjects]
  );

  const activeSlots = useMemo(
    () => state.slots.filter((sl) => activeSubjectIds.has(sl.subjectId) && sl.isActive),
    [state.slots, activeSubjectIds]
  );

  const activeHolidays = useMemo(() => {
    if (!activeSemester) return [];
    return state.holidays
      .filter((h) => h.semesterId === activeSemester.id)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [state.holidays, activeSemester]);

  const threshold = activeSemester?.threshold ?? 75;
  const enforcementRule = activeSemester?.enforcementRule ?? 'subject';

  const subjectStats = useMemo<SubjectWithStats[]>(() => {
    return activeSubjects.map((subject) => {
      const totals = computeSubjectTotals(subject, state.logs);
      const stats = computeAttendanceStats(totals.attended, totals.held, threshold);
      return {
        subject,
        stats,
        bunksTaken: totals.bunksTaken,
      };
    });
  }, [activeSubjects, state.logs, threshold]);

  const aggregateStats = useMemo(
    () => computeAggregateStats(subjectStats, threshold, enforcementRule),
    [subjectStats, threshold, enforcementRule]
  );

  const loadDemoData = useCallback(() => {
    setState(createDemoState());
    setLastUndo(null);
  }, []);

  const resetAllData = useCallback(() => {
    setState(createEmptyState());
    setLastUndo(null);
  }, []);

  const completeOnboarding = useCallback((payload: OnboardingPayload) => {
    const semId = uid('sem');
    const idMap = new Map<string, string>();
    const subjects: Subject[] = payload.subjects.map((sub) => {
      const id = uid('sub');
      idMap.set(sub.tempId, id);
      const held = Math.max(0, Math.floor(sub.baselineHeld));
      const attended = Math.min(held, Math.max(0, Math.floor(sub.baselineAttended)));
      return {
        id,
        semesterId: semId,
        name: sub.name.trim(),
        type: sub.type,
        baselineAttended: attended,
        baselineHeld: held,
      };
    });

    const slots: TimetableSlot[] = payload.slots
      .map((sl) => {
        const subjectId = idMap.get(sl.subjectTempId);
        if (!subjectId) return null;
        return {
          id: uid('slot'),
          subjectId,
          weekday: sl.weekday,
          startTime: sl.startTime,
          durationMin: Math.max(15, sl.durationMin || 60),
          countsAs: Math.max(1, sl.countsAs || 1),
          room: sl.room.trim(),
          isActive: true,
        };
      })
      .filter((x): x is TimetableSlot => Boolean(x));

    setState({
      initialized: true,
      mode: 'demo',
      profile: {
        fullName: payload.fullName.trim(),
        course: payload.course.trim(),
        theme: 'system',
        inAppReminders: true,
      },
      semesters: [
        {
          id: semId,
          number: Math.max(1, Math.floor(payload.semesterNumber || 1)),
          threshold: clampThreshold(payload.threshold),
          enforcementRule: payload.enforcementRule,
          isActive: true,
          startedAt: getLocalDateString(),
        },
      ],
      subjects,
      slots,
      logs: [],
      holidays: [],
      reports: [],
      pendingSyncCount: 0,
    });
  }, []);

  const updateProfile = useCallback((patch: Partial<Profile>) => {
    setState((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }));
  }, []);

  const setTheme = useCallback((theme: ThemePreference) => {
    setState((prev) => ({ ...prev, profile: { ...prev.profile, theme } }));
  }, []);

  const updateSemesterSettings = useCallback(
    (patch: { threshold?: number; enforcementRule?: EnforcementRule }) => {
      setState((prev) => ({
        ...prev,
        semesters: prev.semesters.map((s) =>
          s.isActive
            ? {
                ...s,
                ...(patch.threshold !== undefined
                  ? { threshold: clampThreshold(patch.threshold) }
                  : {}),
                ...(patch.enforcementRule !== undefined
                  ? { enforcementRule: patch.enforcementRule }
                  : {}),
              }
            : s
        ),
      }));
    },
    []
  );

  const logAttendance = useCallback(
    (input: {
      subjectId: string;
      slotId: string | null;
      logDate: string;
      status: AttendanceStatus;
      weight?: number;
      source?: LogSource;
      note?: string;
    }) => {
      setState((prev) => {
        const subject = prev.subjects.find((s) => s.id === input.subjectId);
        const existingIndex =
          input.slotId !== null
            ? prev.logs.findIndex(
                (l) => l.slotId === input.slotId && l.logDate === input.logDate
              )
            : -1;

        const previousLog = existingIndex >= 0 ? prev.logs[existingIndex] : null;
        const logId = previousLog ? previousLog.id : uid('log');
        const slot = input.slotId
          ? prev.slots.find((sl) => sl.id === input.slotId)
          : undefined;
        const weight = Math.max(1, Math.floor(input.weight ?? slot?.countsAs ?? 1));

        const nextLog: AttendanceLog = {
          id: logId,
          subjectId: input.subjectId,
          slotId: input.slotId,
          logDate: input.logDate,
          status: input.status,
          weight,
          source: input.source ?? (previousLog ? 'edited' : 'app'),
          note: input.note ?? previousLog?.note,
          updatedAt: new Date().toISOString(),
        };

        const nextLogs = [...prev.logs];
        if (existingIndex >= 0) {
          nextLogs[existingIndex] = nextLog;
        } else {
          nextLogs.push(nextLog);
        }

        const statusLabel =
          input.status === 'present'
            ? 'Present'
            : input.status === 'absent'
              ? 'Absent'
              : 'Cancelled';
        setLastUndo({
          logId,
          previousLog,
          label: `${subject?.name ?? 'Class'} marked ${statusLabel}`,
        });

        return {
          ...prev,
          logs: nextLogs,
          pendingSyncCount: isOnline ? prev.pendingSyncCount : prev.pendingSyncCount + 1,
        };
      });
    },
    [isOnline]
  );

  const undoLastLog = useCallback(() => {
    if (!lastUndo) return;
    setState((prev) => {
      if (lastUndo.previousLog) {
        return {
          ...prev,
          logs: prev.logs.map((l) => (l.id === lastUndo.logId ? lastUndo.previousLog! : l)),
        };
      }
      return {
        ...prev,
        logs: prev.logs.filter((l) => l.id !== lastUndo.logId),
      };
    });
    setLastUndo(null);
  }, [lastUndo]);

  const clearUndo = useCallback(() => setLastUndo(null), []);

  const deleteLog = useCallback((logId: string) => {
    setState((prev) => ({
      ...prev,
      logs: prev.logs.filter((l) => l.id !== logId),
    }));
  }, []);

  const addSubject = useCallback(
    (input: {
      name: string;
      type: SubjectType;
      baselineAttended: number;
      baselineHeld: number;
    }): string | null => {
      if (!activeSemester) return null;
      const id = uid('sub');
      const held = Math.max(0, Math.floor(input.baselineHeld));
      const attended = Math.min(held, Math.max(0, Math.floor(input.baselineAttended)));
      const newSub: Subject = {
        id,
        semesterId: activeSemester.id,
        name: input.name.trim(),
        type: input.type,
        baselineAttended: attended,
        baselineHeld: held,
      };
      setState((prev) => ({ ...prev, subjects: [...prev.subjects, newSub] }));
      return id;
    },
    [activeSemester]
  );

  const updateSubject = useCallback(
    (id: string, patch: Partial<Omit<Subject, 'id' | 'semesterId'>>) => {
      setState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) => {
          if (s.id !== id) return s;
          const merged = { ...s, ...patch };
          const held = Math.max(0, Math.floor(merged.baselineHeld));
          const attended = Math.min(held, Math.max(0, Math.floor(merged.baselineAttended)));
          return { ...merged, baselineAttended: attended, baselineHeld: held };
        }),
      }));
    },
    []
  );

  const deleteSubject = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((s) => s.id !== id),
      slots: prev.slots.map((sl) => (sl.subjectId === id ? { ...sl, isActive: false } : sl)),
    }));
  }, []);

  const addSlot = useCallback((input: Omit<TimetableSlot, 'id' | 'isActive'>) => {
    const slot: TimetableSlot = {
      ...input,
      id: uid('slot'),
      isActive: true,
      durationMin: Math.max(15, input.durationMin || 60),
      countsAs: Math.max(1, input.countsAs || 1),
    };
    setState((prev) => ({ ...prev, slots: [...prev.slots, slot] }));
  }, []);

  const updateSlot = useCallback((id: string, patch: Partial<Omit<TimetableSlot, 'id'>>) => {
    setState((prev) => ({
      ...prev,
      slots: prev.slots.map((sl) => (sl.id === id ? { ...sl, ...patch } : sl)),
    }));
  }, []);

  const softDeleteSlot = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      slots: prev.slots.map((sl) => (sl.id === id ? { ...sl, isActive: false } : sl)),
    }));
  }, []);

  const toggleHoliday = useCallback(
    (date: string, label = 'College Holiday') => {
      if (!activeSemester) return;
      setState((prev) => {
        const exists = prev.holidays.find(
          (h) => h.semesterId === activeSemester.id && h.date === date
        );
        if (exists) {
          return { ...prev, holidays: prev.holidays.filter((h) => h.id !== exists.id) };
        }
        return {
          ...prev,
          holidays: [
            ...prev.holidays,
            { id: uid('hol'), semesterId: activeSemester.id, date, label: label.trim() || 'College Holiday' },
          ],
        };
      });
    },
    [activeSemester]
  );

  const endSemesterAndRollover = useCallback((): SemesterReport | null => {
    if (!activeSemester) return null;
    const today = getLocalDateString();

    const report: SemesterReport = {
      id: uid('rep'),
      semesterId: activeSemester.id,
      semesterNumber: activeSemester.number,
      course: state.profile.course,
      studentName: state.profile.fullName,
      threshold: activeSemester.threshold,
      enforcementRule: activeSemester.enforcementRule,
      startedAt: activeSemester.startedAt,
      endedAt: today,
      totalAttended: aggregateStats.attended,
      totalHeld: aggregateStats.held,
      totalBunks: aggregateStats.totalBunks,
      aggregatePercentage: aggregateStats.percentage,
      aggregatePassed: aggregateStats.status !== 'shortage',
      subjects: subjectStats.map((item) => ({
        subjectId: item.subject.id,
        name: item.subject.name,
        type: item.subject.type,
        attended: item.stats.attended,
        held: item.stats.held,
        bunksTaken: item.bunksTaken,
        percentage: item.stats.percentage,
        passed: item.stats.status !== 'shortage',
      })),
      createdAt: new Date().toISOString(),
    };

    const nextSemester: Semester = {
      id: uid('sem'),
      number: activeSemester.number + 1,
      threshold: activeSemester.threshold,
      enforcementRule: activeSemester.enforcementRule,
      isActive: true,
      startedAt: today,
    };

    setState((prev) => ({
      ...prev,
      semesters: [
        ...prev.semesters.map((s) =>
          s.id === activeSemester.id ? { ...s, isActive: false, endedAt: today } : s
        ),
        nextSemester,
      ],
      reports: [report, ...prev.reports],
    }));

    setLastUndo(null);
    return report;
  }, [activeSemester, aggregateStats, state.profile.course, state.profile.fullName, subjectStats]);

  const exportDataJson = useCallback(() => JSON.stringify(state, null, 2), [state]);

  const value: StoreContextValue = {
    state,
    hydrated,
    isOnline,
    activeSemester,
    activeSubjects,
    activeSlots,
    activeHolidays,
    subjectStats,
    aggregateStats,
    lastUndo,
    loadDemoData,
    resetAllData,
    completeOnboarding,
    updateProfile,
    setTheme,
    updateSemesterSettings,
    logAttendance,
    undoLastLog,
    clearUndo,
    deleteLog,
    addSubject,
    updateSubject,
    deleteSubject,
    addSlot,
    updateSlot,
    softDeleteSlot,
    toggleHoliday,
    endSemesterAndRollover,
    exportDataJson,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useBunkWise() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useBunkWise must be used inside BunkWiseProvider');
  }
  return ctx;
}
