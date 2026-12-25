'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { ProgressBar } from '@/components/ProgressBar';
import { StatusBadge } from '@/components/StatusBadge';
import { useBunkWise } from '@/lib/store';

export default function AggregatePage() {
  const { activeSemester, aggregateStats, subjectStats } = useBunkWise();
  const threshold = activeSemester?.threshold ?? 75;

  return (
    <AppShell
      title="Aggregate"
      subtitle="Overall combined semester attendance across all subjects"
    >
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-[var(--text-muted)]">Overall Attendance</p>
            <p className="mt-1 text-5xl font-extrabold tracking-tight">
              {aggregateStats.percentage === null
                ? '—'
                : `${aggregateStats.percentage.toFixed(2)}%`}
            </p>
          </div>
          <StatusBadge status={aggregateStats.status} />
        </div>

        <div className="mt-5">
          <ProgressBar
            percentage={aggregateStats.percentage}
            threshold={threshold}
            status={aggregateStats.status}
            heightClass="h-4"
          />
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { label: 'Attended (ΣA)', value: aggregateStats.attended },
            { label: 'Held (ΣT)', value: aggregateStats.held },
            { label: 'Total Bunks', value: aggregateStats.totalBunks },
            {
              label: aggregateStats.status === 'shortage' ? 'Recovery Needed' : 'Safe Cushion',
              value:
                aggregateStats.status === 'shortage'
                  ? aggregateStats.recoveryNeeded ?? '∞'
                  : aggregateStats.safeBunks,
            },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl bg-[var(--surface-muted)] p-4">
              <p className="text-xs text-[var(--text-muted)]">{stat.label}</p>
              <p className="mt-1 text-2xl font-bold">{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 rounded-xl border border-teal-200 bg-teal-50/70 p-4 text-sm text-teal-950 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-100">
          <p className="font-semibold">Smart Advisory</p>
          <p className="mt-1">{aggregateStats.advisory}</p>
        </div>

        <p className="mt-4 text-xs text-[var(--text-muted)]">
          Active rule:{' '}
          <strong className="text-[var(--text)]">
            {activeSemester?.enforcementRule === 'aggregate' ? 'Aggregate' : 'Subject-wise'}
          </strong>
          . You can change this anytime in{' '}
          <Link href="/settings" className="underline">
            Settings
          </Link>
          .
        </p>
      </section>

      <section className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="text-sm font-semibold">Breakdown by subject</h2>
        <div className="mt-3 divide-y divide-[var(--border)]">
          {subjectStats.map(({ subject, stats }) => (
            <div key={subject.id} className="flex items-center justify-between gap-4 py-3">
              <div>
                <p className="text-sm font-medium">{subject.name}</p>
                <p className="text-xs text-[var(--text-muted)]">
                  {stats.attended}/{stats.held} classes
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold">
                  {stats.percentage === null ? '—' : `${stats.percentage.toFixed(1)}%`}
                </span>
                <StatusBadge status={stats.status} compact />
              </div>
            </div>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
