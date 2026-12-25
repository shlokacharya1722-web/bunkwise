'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Archive,
  BookOpen,
  Calculator,
  CalendarDays,
  CheckSquare,
  CloudOff,
  LayoutDashboard,
  Moon,
  PieChart,
  Plane,
  Settings,
  Sun,
} from 'lucide-react';
import { useBunkWise } from '@/lib/store';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Today', Icon: LayoutDashboard },
  { href: '/subjects', label: 'Subjects', Icon: BookOpen },
  { href: '/aggregate', label: 'Aggregate', Icon: PieChart },
  { href: '/planner', label: 'Holiday Planner', Icon: Plane },
  { href: '/calendar', label: 'Calendar', Icon: CalendarDays },
  { href: '/vault', label: 'Semester Vault', Icon: Archive },
  { href: '/calculator', label: 'Quick Calc', Icon: Calculator },
  { href: '/settings', label: 'Settings', Icon: Settings },
];

export function AppShell({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { state, activeSemester, isOnline, setTheme, hydrated, loadDemoData } = useBunkWise();

  const isDark = state.profile.theme === 'dark';

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* Desktop Sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-[var(--border)] bg-[var(--surface)] lg:flex">
        <div className="flex items-center gap-2.5 px-5 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white">
            <CheckSquare className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <Link href="/" className="text-base font-bold tracking-tight">
              BunkWise
            </Link>
            <p className="text-xs text-[var(--text-muted)]">
              {activeSemester ? `Semester ${activeSemester.number}` : 'Student mode'}
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-2" aria-label="Primary navigation">
          {NAV_ITEMS.map(({ href, label, Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-200'
                    : 'text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[var(--border)] p-4">
          {!isOnline && (
            <div className="mb-3 flex items-center gap-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
              <CloudOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                Offline · {state.pendingSyncCount} queued
              </span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {state.profile.fullName || 'Guest'}
              </p>
              <p className="truncate text-xs text-[var(--text-muted)]">
                {state.profile.course || 'Local demo'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              className="rounded-lg border border-[var(--border)] p-2 text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
              aria-label="Toggle dark mode"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-h-screen flex-col pb-20 lg:pl-60 lg:pb-8">
        <header className="no-print sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[var(--border)] bg-[var(--surface)]/90 px-4 py-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold tracking-tight sm:text-2xl">{title}</h1>
            {subtitle && (
              <p className="truncate text-sm text-[var(--text-muted)]">{subtitle}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {!isOnline && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-800 lg:hidden">
                <CloudOff className="h-3.5 w-3.5" />
                Offline
              </span>
            )}
            <button
              type="button"
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              className="rounded-lg border border-[var(--border)] p-2 text-[var(--text-muted)] hover:bg-[var(--surface-muted)] lg:hidden"
              aria-label="Toggle dark mode"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {action}
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {hydrated && !state.initialized && pathname !== '/calculator' && pathname !== '/settings' ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
              <h2 className="text-lg font-semibold">Welcome to BunkWise</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-muted)]">
                Set up your timetable in under 2 minutes, or explore right away with a
                pre-loaded college semester.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/onboarding"
                  className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                >
                  Set up my timetable
                </Link>
                <button
                  type="button"
                  onClick={loadDemoData}
                  className="rounded-xl border border-[var(--border)] px-5 py-2.5 text-sm font-semibold hover:bg-[var(--surface-muted)]"
                >
                  Try with sample semester
                </button>
              </div>
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        className="no-print fixed right-0 bottom-0 left-0 z-30 flex items-center justify-around border-t border-[var(--border)] bg-[var(--surface)]/95 px-2 py-2 backdrop-blur lg:hidden"
        aria-label="Mobile navigation"
      >
        {[
          { href: '/dashboard', label: 'Today', Icon: LayoutDashboard },
          { href: '/subjects', label: 'Subjects', Icon: BookOpen },
          { href: '/planner', label: 'Planner', Icon: Plane },
          { href: '/calendar', label: 'Calendar', Icon: CalendarDays },
          { href: '/vault', label: 'Vault', Icon: Archive },
        ].map(({ href, label, Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-[11px] font-medium',
                active ? 'text-teal-700 dark:text-teal-300' : 'text-[var(--text-muted)]'
              )}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
