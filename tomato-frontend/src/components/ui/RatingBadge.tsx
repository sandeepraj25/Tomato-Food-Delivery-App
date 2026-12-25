import { Star } from 'lucide-react';
import { cn } from '@/lib/cn';

interface RatingBadgeProps {
  rating: number;
  count?: number;
  size?: 'sm' | 'md';
  className?: string;
}

export function RatingBadge({ rating, count, size = 'sm', className }: RatingBadgeProps) {
  const colorClass =
    rating >= 4
      ? 'bg-emerald-700 text-white'
      : rating >= 3
      ? 'bg-amber-600 text-white'
      : 'bg-red-600 text-white';

  return (
    <span className={cn('inline-flex items-center gap-1.5', className)}>
      <span
        className={cn(
          'inline-flex shrink-0 items-center gap-0.5 rounded-md font-bold',
          colorClass,
          size === 'sm' ? 'px-1.5 py-0.5 text-xs' : 'px-2 py-1 text-sm'
        )}
      >
        {rating.toFixed(1)}
        <Star className={cn('fill-current', size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5')} />
      </span>
      {count !== undefined && (
        <span className="text-xs text-gray-500">({count.toLocaleString('en-IN')})</span>
      )}
    </span>
  );
}
