-- BunkWise Postgres Schema for Supabase
-- Run this script in the Supabase SQL Editor.

create extension if not exists "pgcrypto";

-- 1. Profiles (1:1 with auth.users)
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  course text not null,
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  in_app_reminders boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Semesters
create table if not exists public.semesters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  number integer not null check (number >= 1),
  threshold numeric(5,2) not null default 75.00 check (threshold >= 50 and threshold <= 99),
  enforcement_rule text not null default 'subject' check (enforcement_rule in ('subject', 'aggregate')),
  is_active boolean not null default true,
  started_at date not null default current_date,
  ended_at date,
  created_at timestamptz not null default now(),
  unique (user_id, number)
);

-- Only one active semester per user
create unique index if not exists semesters_one_active_per_user
  on public.semesters (user_id)
  where (is_active = true);

-- 3. Subjects
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  semester_id uuid not null references public.semesters(id) on delete cascade,
  name text not null,
  type text not null default 'core' check (type in ('core', 'elective', 'lab')),
  baseline_attended integer not null default 0 check (baseline_attended >= 0),
  baseline_held integer not null default 0 check (baseline_held >= 0),
  check (baseline_attended <= baseline_held),
  created_at timestamptz not null default now()
);

create index if not exists subjects_semester_idx on public.subjects (semester_id);

-- 4. Timetable slots (soft-deleted via is_active so historical logs stay intact)
create table if not exists public.timetable_slots (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  weekday smallint not null check (weekday >= 0 and weekday <= 6), -- 0 = Sun, 1 = Mon ... 6 = Sat
  start_time time not null,
  duration_min integer not null default 60 check (duration_min > 0 and duration_min <= 480),
  counts_as integer not null default 1 check (counts_as >= 1 and counts_as <= 6),
  room text default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists timetable_slots_subject_idx on public.timetable_slots (subject_id);

-- 5. Attendance logs (derived A, T, % computed from baseline + logs, never stored redundantly)
create table if not exists public.attendance_logs (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  slot_id uuid references public.timetable_slots(id) on delete set null,
  log_date date not null, -- local calendar date
  status text not null check (status in ('present', 'absent', 'cancelled')),
  weight integer not null default 1 check (weight >= 1 and weight <= 6),
  source text not null default 'app' check (source in ('app', 'notification', 'edited', 'extra')),
  note text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Prevent duplicate logs for the same recurring slot on the same calendar date
create unique index if not exists attendance_logs_unique_slot_date
  on public.attendance_logs (slot_id, log_date)
  where (slot_id is not null);

create index if not exists attendance_logs_subject_date_idx
  on public.attendance_logs (subject_id, log_date);

-- 6. College holidays (no classes held; does not change A or T)
create table if not exists public.holidays (
  id uuid primary key default gen_random_uuid(),
  semester_id uuid not null references public.semesters(id) on delete cascade,
  holiday_date date not null,
  label text not null default 'College Holiday',
  created_at timestamptz not null default now(),
  unique (semester_id, holiday_date)
);

-- 7. Immutable Semester Reports (archived Report Cards)
create table if not exists public.semester_reports (
  id uuid primary key default gen_random_uuid(),
  semester_id uuid not null unique references public.semesters(id) on delete cascade,
  snapshot jsonb not null,
  created_at timestamptz not null default now()
);

-- 8. OCR Upload Rate-Limit Log
create table if not exists public.ocr_uploads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists ocr_uploads_user_created_idx
  on public.ocr_uploads (user_id, created_at desc);

-- Helper: check whether a semester belongs to current user and is active
create or replace function public.is_active_semester_owner(sem_id uuid)
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.semesters s
    where s.id = sem_id
      and s.user_id = auth.uid()
      and s.is_active = true
  );
$$;

-- Helper: check whether a semester belongs to current user (active or archived)
create or replace function public.is_semester_owner(sem_id uuid)
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.semesters s
    where s.id = sem_id
      and s.user_id = auth.uid()
  );
$$;

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.semesters enable row level security;
alter table public.subjects enable row level security;
alter table public.timetable_slots enable row level security;
alter table public.attendance_logs enable row level security;
alter table public.holidays enable row level security;
alter table public.semester_reports enable row level security;
alter table public.ocr_uploads enable row level security;

-- Profiles policies
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = user_id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = user_id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Semesters policies (archived semesters are read-only)
create policy "semesters_select_own" on public.semesters
  for select using (auth.uid() = user_id);
create policy "semesters_insert_own" on public.semesters
  for insert with check (auth.uid() = user_id);
create policy "semesters_update_active_own" on public.semesters
  for update using (auth.uid() = user_id and is_active = true)
  with check (auth.uid() = user_id);

-- Subjects policies
create policy "subjects_select_own" on public.subjects
  for select using (public.is_semester_owner(semester_id));
create policy "subjects_insert_active" on public.subjects
  for insert with check (public.is_active_semester_owner(semester_id));
create policy "subjects_update_active" on public.subjects
  for update using (public.is_active_semester_owner(semester_id))
  with check (public.is_active_semester_owner(semester_id));
create policy "subjects_delete_active" on public.subjects
  for delete using (public.is_active_semester_owner(semester_id));

-- Timetable slots policies
create policy "slots_select_own" on public.timetable_slots
  for select using (
    exists (
      select 1 from public.subjects sub
      where sub.id = subject_id and public.is_semester_owner(sub.semester_id)
    )
  );
create policy "slots_insert_active" on public.timetable_slots
  for insert with check (
    exists (
      select 1 from public.subjects sub
      where sub.id = subject_id and public.is_active_semester_owner(sub.semester_id)
    )
  );
create policy "slots_update_active" on public.timetable_slots
  for update using (
    exists (
      select 1 from public.subjects sub
      where sub.id = subject_id and public.is_active_semester_owner(sub.semester_id)
    )
  );
create policy "slots_delete_active" on public.timetable_slots
  for delete using (
    exists (
      select 1 from public.subjects sub
      where sub.id = subject_id and public.is_active_semester_owner(sub.semester_id)
    )
  );

-- Attendance logs policies
create policy "logs_select_own" on public.attendance_logs
  for select using (
    exists (
      select 1 from public.subjects sub
      where sub.id = subject_id and public.is_semester_owner(sub.semester_id)
    )
  );
create policy "logs_insert_active" on public.attendance_logs
  for insert with check (
    exists (
      select 1 from public.subjects sub
      where sub.id = subject_id and public.is_active_semester_owner(sub.semester_id)
    )
  );
create policy "logs_update_active" on public.attendance_logs
  for update using (
    exists (
      select 1 from public.subjects sub
      where sub.id = subject_id and public.is_active_semester_owner(sub.semester_id)
    )
  );
create policy "logs_delete_active" on public.attendance_logs
  for delete using (
    exists (
      select 1 from public.subjects sub
      where sub.id = subject_id and public.is_active_semester_owner(sub.semester_id)
    )
  );

-- Holidays policies
create policy "holidays_select_own" on public.holidays
  for select using (public.is_semester_owner(semester_id));
create policy "holidays_insert_active" on public.holidays
  for insert with check (public.is_active_semester_owner(semester_id));
create policy "holidays_delete_active" on public.holidays
  for delete using (public.is_active_semester_owner(semester_id));

-- Semester reports policies (insert once when archiving, read-only thereafter)
create policy "reports_select_own" on public.semester_reports
  for select using (public.is_semester_owner(semester_id));
create policy "reports_insert_own" on public.semester_reports
  for insert with check (public.is_semester_owner(semester_id));

-- OCR uploads policies
create policy "ocr_uploads_select_own" on public.ocr_uploads
  for select using (auth.uid() = user_id);
create policy "ocr_uploads_insert_own" on public.ocr_uploads
  for insert with check (auth.uid() = user_id);
