export type SubjectType = 'core' | 'elective' | 'lab';
export type EnforcementRule = 'subject' | 'aggregate';
export type AttendanceStatus = 'present' | 'absent' | 'cancelled';
export type LogSource = 'app' | 'notification' | 'edited' | 'extra';
export type ThemePreference = 'light' | 'dark' | 'system';

export type HealthStatus = 'safe' | 'caution' | 'shortage' | 'empty';
export type HolidayVerdict = 'safe' | 'risky' | 'impossible' | 'no-classes';

export interface Profile {
  fullName: string;
  course: string;
  theme: ThemePreference;
  inAppReminders: boolean;
}

export interface Semester {
  id: string;
  number: number;
  threshold: number; // 50 to 99
  enforcementRule: EnforcementRule;
  isActive: boolean;
  startedAt: string; // YYYY-MM-DD local calendar date
  endedAt?: string;
}

export interface Subject {
  id: string;
  semesterId: string;
  name: string;
  type: SubjectType;
  baselineAttended: number;
  baselineHeld: number;
}

export interface TimetableSlot {
  id: string;
  subjectId: string;
  weekday: number; // 0 = Sun ... 6 = Sat
  startTime: string; // HH:mm (24h)
  durationMin: number;
  countsAs: number; // default 1
  room: string;
  isActive: boolean;
}

export interface AttendanceLog {
  id: string;
  subjectId: string;
  slotId: string | null; // null for extra/makeup classes
  logDate: string; // YYYY-MM-DD local calendar date
  status: AttendanceStatus;
  weight: number; // copies slot.countsAs at time of logging
  source: LogSource;
  note?: string;
  updatedAt: string;
}

export interface Holiday {
  id: string;
  semesterId: string;
  date: string; // YYYY-MM-DD
  label: string;
}

export interface ReportSubjectRow {
  subjectId: string;
  name: string;
  type: SubjectType;
  attended: number;
  held: number;
  bunksTaken: number;
  percentage: number | null;
  passed: boolean;
}

export interface SemesterReport {
  id: string;
  semesterId: string;
  semesterNumber: number;
  course: string;
  studentName: string;
  threshold: number;
  enforcementRule: EnforcementRule;
  startedAt: string;
  endedAt: string;
  totalAttended: number;
  totalHeld: number;
  totalBunks: number;
  aggregatePercentage: number | null;
  aggregatePassed: boolean;
  subjects: ReportSubjectRow[];
  createdAt: string;
}

export interface OcrSlotDraft {
  subjectName: string;
  weekday: number;
  startTime: string;
  endTime?: string;
  durationMin: number;
  countsAs: number;
  room: string;
  type: SubjectType;
  confidence: number; // 0 to 1
}

export interface BunkWiseState {
  initialized: boolean;
  mode: 'demo' | 'supabase';
  profile: Profile;
  semesters: Semester[];
  subjects: Subject[];
  slots: TimetableSlot[];
  logs: AttendanceLog[];
  holidays: Holiday[];
  reports: SemesterReport[];
  pendingSyncCount: number;
}
