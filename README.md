# BunkWise

> **Skip classes without the shortage.**

BunkWise is a responsive PWA attendance tracker and bunk forecaster for college students, built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase (Auth + Postgres + RLS)**, and server-side **Gemini Vision OCR** for timetable uploads.

## Quick Start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

- Works immediately in **Local Demo Mode** (no Supabase keys needed).
- Includes a public **Quick Calculator** at `/calculator` (no login required).

## Environment Variables (`.env.local`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | For cloud sync/auth | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | For cloud sync/auth | Supabase anon public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional | Server-only admin key |
| `GEMINI_API_KEY` | For timetable OCR | Server-side Gemini Vision key (never prefix with `NEXT_PUBLIC_`) |
| `GEMINI_OCR_MODEL` | Optional | Defaults to `gemini-2.5-flash` |
| `OCR_DAILY_LIMIT` | Optional | Per-user daily OCR upload cap (default `5`) |

## Supabase Setup

Run [supabase/schema.sql](supabase/schema.sql) in your Supabase SQL Editor. It creates:
- `profiles`, `semesters` (with `threshold` 50–99 and `enforcement_rule`), `subjects`, `timetable_slots` (soft-deletable + `counts_as` weight), `attendance_logs` (with nullable `slot_id` for extra/makeup classes), `holidays`, `semester_reports`, and `ocr_uploads`.
- Strict **Row Level Security (RLS)** so users only access their own rows and archived semesters are read-only.

## Unit Tests

```bash
npm test
```

Tests live in `src/lib/calc/engine.test.ts` and cover `T = 0`, exact `75.00%` boundary, `p = 99%`, `p = 100%` divide-by-zero guard, recovery runway, weighted lab slots, aggregate smart advisories, what-if projections, and Holiday Planner college-holiday skipping.

## Deploy to Vercel

1. Push this directory to GitHub/GitLab.
2. Import the repo in Vercel.
3. Add the environment variables from `.env.example`.
4. Deploy.
