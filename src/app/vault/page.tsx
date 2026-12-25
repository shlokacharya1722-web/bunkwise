'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Archive, CheckCircle2, Printer, XCircle } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useBunkWise } from '@/lib/store';

export default function VaultPage() {
  const { state, activeSemester, aggregateStats, endSemesterAndRollover } = useBunkWise();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(
    state.reports[0]?.id ?? null
  );

  const selectedReport =
    state.reports.find((r) => r.id === selectedReportId) ?? state.reports[0] ?? null;

  const handleEndSemester = () => {
    const created = endSemesterAndRollover();
    setConfirmOpen(false);
    if (created) setSelectedReportId(created.id);
  };

  return (
    <AppShell
      title="Semester Vault"
      subtitle="Archive finished terms as read-only Report Cards and roll over cleanly"
      action={
        activeSemester && (
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="no-print inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 sm:text-sm"
          >
            <Archive className="h-4 w-4" />
            <span>End Semester {activeSemester.number}</span>
          </button>
        )
      }
    >
      {/* Tabs */}
      {state.reports.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
          <Archive className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
          <h2 className="mt-3 text-base font-semibold">No archived semesters yet</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-[var(--text-muted)]">
            When your current semester wraps up, tap “End Semester” to lock in a
            read-only Report Card and start the next term fresh.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="no-print flex flex-wrap gap-2">
            {state.reports.map((rep) => (
              <button
                key={rep.id}
                type="button"
                onClick={() => setSelectedReportId(rep.id)}
                className={`rounded-xl border px-4 py-2 text-sm font-semibold ${
                  selectedReport?.id === rep.id
                    ? 'border-teal-700 bg-teal-50 text-teal-900 dark:bg-teal-950/60 dark:text-teal-100'
                    : 'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)]'
                }`}
              >
                Semester {rep.semesterNumber}
              </button>
            ))}
          </div>

          {selectedReport && (
            <article className="print-card rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-300">
                    Read-only Archive · BunkWise Report Card
                  </p>
                  <h2 className="mt-1 text-2xl font-extrabold">
                    Semester {selectedReport.semesterNumber} — {selectedReport.course}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--text-muted)]">
                    {selectedReport.studentName} · {selectedReport.startedAt} to {selectedReport.endedAt} · Target {selectedReport.threshold}%
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="no-print inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--surface-muted)]"
                >
                  <Printer className="h-4 w-4" /> Export PDF
                </button>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-xl bg-[var(--surface-muted)] p-4">
                  <p className="text-xs text-[var(--text-muted)]">Final Aggregate</p>
                  <p className="mt-1 text-2xl font-extrabold">
                    {selectedReport.aggregatePercentage === null
                      ? '—'
                      : `${selectedReport.aggregatePercentage.toFixed(1)}%`}
                  </p>
                </div>
                <div className="rounded-xl bg-[var(--surface-muted)] p-4">
                  <p className="text-xs text-[var(--text-muted)]">Attended</p>
                  <p className="mt-1 text-2xl font-bold">{selectedReport.totalAttended}</p>
                </div>
                <div className="rounded-xl bg-[var(--surface-muted)] p-4">
                  <p className="text-xs text-[var(--text-muted)]">Held</p>
                  <p className="mt-1 text-2xl font-bold">{selectedReport.totalHeld}</p>
                </div>
                <div className="rounded-xl bg-[var(--surface-muted)] p-4">
                  <p className="text-xs text-[var(--text-muted)]">Bunks Taken</p>
                  <p className="mt-1 text-2xl font-bold">{selectedReport.totalBunks}</p>
                </div>
              </div>

              <div className="mt-6 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-xs uppercase text-[var(--text-muted)]">
                      <th className="py-2.5 pr-4">Subject</th>
                      <th className="py-2.5 pr-4">Attended</th>
                      <th className="py-2.5 pr-4">Held</th>
                      <th className="py-2.5 pr-4">Bunks</th>
                      <th className="py-2.5 pr-4">Final %</th>
                      <th className="py-2.5">Verdict</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {selectedReport.subjects.map((row) => (
                      <tr key={row.subjectId}>
                        <td className="py-3 pr-4 font-medium">{row.name}</td>
                        <td className="py-3 pr-4">{row.attended}</td>
                        <td className="py-3 pr-4">{row.held}</td>
                        <td className="py-3 pr-4">{row.bunksTaken}</td>
                        <td className="py-3 pr-4 font-semibold">
                          {row.percentage === null ? '—' : `${row.percentage.toFixed(1)}%`}
                        </td>
                        <td className="py-3">
                          {row.passed ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Pass
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 dark:text-rose-300">
                              <XCircle className="h-3.5 w-3.5" /> Shortage
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          )}
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmOpen && activeSemester && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl">
            <h2 className="text-lg font-bold">End Semester {activeSemester.number}?</h2>
            <p className="text-sm text-[var(--text-muted)]">
              This locks a read-only Report Card (current aggregate:{' '}
              <strong>
                {aggregateStats.percentage === null
                  ? '—'
                  : `${aggregateStats.percentage.toFixed(1)}%`}
              </strong>
              ), archives Semester {activeSemester.number}, and opens Semester{' '}
              {activeSemester.number + 1} with fresh counters.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-semibold hover:bg-[var(--surface-muted)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleEndSemester}
                className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
              >
                Archive & start Sem {activeSemester.number + 1}
              </button>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              After rolling over, you can add your new timetable in{' '}
              <Link href="/subjects" className="underline">
                Subjects
              </Link>{' '}
              or{' '}
              <Link href="/onboarding" className="underline">
                Setup
              </Link>
              .
            </p>
          </div>
        </div>
      )}
    </AppShell>
  );
}
