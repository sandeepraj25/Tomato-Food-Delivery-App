import { cn } from '@/lib/cn';

interface VegIndicatorProps {
  isVeg: boolean;
  className?: string;
}

/**
 * Standard Indian food-delivery veg / non-veg square emblem.
 */
export function VegIndicator({ isVeg, className }: VegIndicatorProps) {
  return (
    <span
      title={isVeg ? 'Vegetarian' : 'Non-vegetarian'}
      aria-label={isVeg ? 'Vegetarian' : 'Non-vegetarian'}
      className={cn(
        'inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border-[1.5px]',
        isVeg ? 'border-emerald-600' : 'border-red-600',
        className
      )}
    >
      <span
        className={cn(
          'h-2 w-2 rounded-full',
          isVeg ? 'bg-emerald-600' : 'bg-red-600'
        )}
      />
    </span>
  );
}
