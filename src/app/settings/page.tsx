'use client';

import { Download, RotateCcw } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { MAX_THRESHOLD, MIN_THRESHOLD } from '@/lib/calc/engine';
import { useBunkWise } from '@/lib/store';
import type { EnforcementRule, ThemePreference } from '@/lib/types';

export default function SettingsPage() {
  const {
    state,
    activeSemester,
    updateProfile,
    updateSemesterSettings,
    setTheme,
    exportDataJson,
    resetAllData,
    loadDemoData,
  } = useBunkWise();

  const handleDownloadBackup = () => {
    const blob = new Blob([exportDataJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bunkwise-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell
      title="Settings"
      subtitle="Attendance rules, profile, theme, and data controls"
    >
      <div className="space-y-6">
        {/* Profile */}
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
          <h2 className="text-base font-bold">Profile</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-[var(--text-muted)]">Full name</label>
              <input
                value={state.profile.fullName}
                onChange={(e) => updateProfile({ fullName: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[var(--text-muted)]">Course</label>
              <input
                value={state.profile.course}
                onChange={(e) => updateProfile({ course: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm"
              />
            </div>
          </div>
          <label className="flex items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={state.profile.inAppReminders}
              onChange={(e) => updateProfile({ inAppReminders: e.target.checked })}
              className="h-4 w-4 accent-teal-700"
            />
            <span>Show in-app class-end reminders on Dashboard</span>
          </label>
        </section>

        {/* Attendance rules */}
        {activeSemester && (
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
            <h2 className="text-base font-bold">
              Semester {activeSemester.number} Attendance Rules
            </h2>
            <div>
              <label className="text-sm font-medium">
                Threshold: <strong>{activeSemester.threshold}%</strong> (range {MIN_THRESHOLD}–{MAX_THRESHOLD}%)
              </label>
              <input
                type="range"
                min={MIN_THRESHOLD}
                max={MAX_THRESHOLD}
                value={activeSemester.threshold}
                onChange={(e) =>
                  updateSemesterSettings({ threshold: Number(e.target.value) })
                }
                className="mt-2 w-full accent-teal-700"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  { id: 'subject', title: 'Subject-wise rule', desc: 'Prioritize individual subject safety.' },
                  { id: 'aggregate', title: 'Aggregate rule', desc: 'Prioritize overall combined percentage.' },
                ] as Array<{ id: EnforcementRule; title: string; desc: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateSemesterSettings({ enforcementRule: opt.id })}
                  className={`rounded-xl border p-3.5 text-left ${
                    activeSemester.enforcementRule === opt.id
                      ? 'border-teal-700 bg-teal-50/60 dark:bg-teal-950/40'
                      : 'border-[var(--border)] hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  <p className="text-sm font-semibold">{opt.title}</p>
                  <p className="text-xs text-[var(--text-muted)]">{opt.desc}</p>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Appearance */}
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
          <h2 className="text-base font-bold">Appearance</h2>
          <div className="flex flex-wrap gap-2">
            {(['light', 'dark', 'system'] as ThemePreference[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTheme(t)}
                className={`rounded-xl border px-4 py-2 text-sm font-semibold capitalize ${
                  state.profile.theme === t
                    ? 'border-teal-700 bg-teal-50 text-teal-900 dark:bg-teal-950/60 dark:text-teal-100'
                    : 'border-[var(--border)] hover:bg-[var(--surface-muted)]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </section>

        {/* Data */}
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
          <h2 className="text-base font-bold">Data & Backup</h2>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-semibold hover:bg-[var(--surface-muted)]"
            >
              <Download className="h-4 w-4" /> Export JSON backup
            </button>
            <button
              type="button"
              onClick={loadDemoData}
              className="rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-semibold hover:bg-[var(--surface-muted)]"
            >
              Reload sample data
            </button>
            <button
              type="button"
              onClick={resetAllData}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
            >
              <RotateCcw className="h-4 w-4" /> Reset all data
            </button>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
