'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Calculator,
  CalendarCheck,
  CheckSquare,
  Plane,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useBunkWise } from '@/lib/store';

export default function LandingPage() {
  const router = useRouter();
  const { loadDemoData, state } = useBunkWise();

  const handleTryDemo = () => {
    if (!state.initialized) {
      loadDemoData();
    }
    router.push('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white">
            <CheckSquare className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="text-lg font-bold tracking-tight">BunkWise</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/calculator"
            className="hidden rounded-lg px-3 py-2 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text)] sm:inline-flex"
          >
            Quick Calculator
          </Link>
          <Link
            href="/login"
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold hover:bg-[var(--surface-muted)]"
          >
            Sign in
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-12 pb-20 sm:px-6 lg:px-8 lg:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Built for college attendance rules
          </span>
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
            Skip classes without the shortage.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-[var(--text-muted)] sm:text-lg">
            BunkWise tracks your timetable, logs attendance in one tap, tells you exactly
            how many classes you can safely miss, and projects the impact of any planned
            holiday across every subject.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleTryDemo}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-800"
            >
              <span>{state.initialized ? 'Open Dashboard' : 'Try Live Demo'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <Link
              href="/calculator"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-6 py-3 text-sm font-semibold hover:bg-[var(--surface-muted)]"
            >
              <Calculator className="h-4 w-4" aria-hidden="true" />
              <span>Quick Calculator (no login)</span>
            </Link>
          </div>
          <p className="mt-3 text-xs text-[var(--text-muted)]">
            Or{' '}
            <Link href="/onboarding" className="font-medium text-teal-700 underline dark:text-teal-300">
              set up your own timetable
            </Link>{' '}
            in under 2 minutes.
          </p>
        </div>

        <section className="mt-16 grid gap-5 sm:grid-cols-3">
          {[
            {
              Icon: CalendarCheck,
              title: 'One-tap daily logging',
              body: 'See only today’s classes in order. Tap Present, Absent, or Cancelled with instant undo and in-app class-end reminders.',
            },
            {
              Icon: ShieldCheck,
              title: 'Zero mental math',
              body: 'Exact safe-bunk counts, recovery runways, weighted lab slots, and smart advisories for subject-wise or aggregate rules.',
            },
            {
              Icon: Plane,
              title: 'Holiday Planner',
              body: 'Pick a trip date range to see worst-case %, minimum classes to attend, and urgency rankings—automatically skipping college holidays.',
            },
          ].map(({ Icon, title, body }) => (
            <div
              key={title}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-base font-semibold">{title}</h2>
              <p className="mt-2 text-sm text-[var(--text-muted)]">{body}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
