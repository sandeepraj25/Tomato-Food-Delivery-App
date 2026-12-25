import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  trend?: { value: string; positive: boolean };
  icon: ReactNode;
  accentClass?: string;
}

export function StatCard({
  label,
  value,
  hint,
  trend,
  icon,
  accentClass = 'bg-tomato-50 text-tomato-600',
}: StatCardProps) {
  return (
    <div className="rounded-2xl border border-gray-200/90 bg-white p-5 shadow-[var(--shadow-card)]">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p>
          <p className="text-2xl font-extrabold tracking-tight text-gray-900">{value}</p>
        </div>
        <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', accentClass)}>
          {icon}
        </div>
      </div>

      {(trend || hint) && (
        <div className="mt-3 flex items-center gap-2 text-xs">
          {trend && (
            <span
              className={cn(
                'rounded-full px-2 py-0.5 font-semibold',
                trend.positive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
              )}
            >
              {trend.value}
            </span>
          )}
          {hint && <span className="text-gray-500">{hint}</span>}
        </div>
      )}
    </div>
  );
}
