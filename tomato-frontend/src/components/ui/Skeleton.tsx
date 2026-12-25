import { cn } from '@/lib/cn';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn('animate-pulse rounded-xl bg-gray-200/80', className)}
      aria-hidden="true"
    />
  );
}
