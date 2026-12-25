'use client';

import { AlertTriangle, CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { HealthStatus, HolidayVerdict } from '@/lib/types';
import { cn } from '@/lib/utils';

export function StatusBadge({
  status,
  compact = false,
}: {
  status: HealthStatus;
  compact?: boolean;
}) {
  const config: Record<
    HealthStatus,
    { label: string; classes: string; Icon: typeof CheckCircle2 }
  > = {
    safe: {
      label: 'Safe',
      classes:
        'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800',
      Icon: CheckCircle2,
    },
    caution: {
      label: 'Caution',
      classes:
        'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800',
      Icon: AlertTriangle,
    },
    shortage: {
      label: 'Shortage',
      classes:
        'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800',
      Icon: XCircle,
    },
    empty: {
      label: 'No classes yet',
      classes:
        'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
      Icon: Clock,
    },
  };

  const { label, classes, Icon } = config[status];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap',
        compact ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs',
        classes
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function VerdictBadge({ verdict }: { verdict: HolidayVerdict }) {
  const config: Record<
    HolidayVerdict,
    { label: string; classes: string; Icon: typeof CheckCircle2 }
  > = {
    safe: {
      label: 'Safe',
      classes:
        'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800',
      Icon: CheckCircle2,
    },
    risky: {
      label: 'Risky',
      classes:
        'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800',
      Icon: AlertTriangle,
    },
    impossible: {
      label: 'Will Fall Short',
      classes:
        'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800',
      Icon: XCircle,
    },
    'no-classes': {
      label: 'No Classes',
      classes:
        'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
      Icon: Clock,
    },
  };

  const { label, classes, Icon } = config[verdict];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap',
        classes
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
