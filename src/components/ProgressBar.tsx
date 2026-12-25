'use client';

import type { HealthStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

export function ProgressBar({
  percentage,
  threshold,
  status,
  heightClass = 'h-3',
}: {
  percentage: number | null;
  threshold: number;
  status: HealthStatus;
  heightClass?: string;
}) {
  const value = percentage === null ? 0 : Math.min(100, Math.max(0, percentage));
  const barColor =
    status === 'safe'
      ? 'bg-emerald-500'
      : status === 'caution'
        ? 'bg-amber-500'
        : status === 'shortage'
          ? 'bg-rose-500'
          : 'bg-slate-300 dark:bg-slate-700';

  return (
    <div
      className={cn(
        'relative w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800',
        heightClass
      )}
      role="progressbar"
      aria-valuenow={percentage === null ? 0 : Math.round(percentage)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`Attendance ${percentage === null ? 'not started' : `${percentage}%`}`}
    >
      <div
        className={cn('h-full rounded-full transition-all duration-300', barColor)}
        style={{ width: `${value}%` }}
      />
      <div
        className="absolute top-0 bottom-0 w-0.5 bg-slate-900/70 dark:bg-white/80"
        style={{ left: `${Math.min(99, Math.max(0, threshold))}%` }}
        title={`Target threshold: ${threshold}%`}
      />
    </div>
  );
}
