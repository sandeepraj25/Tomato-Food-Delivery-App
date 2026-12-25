import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merges conditional class names safely, resolving Tailwind CSS conflicts.
 * Example: cn('px-4 py-2', isActive && 'bg-tomato-500', 'px-2') -> 'py-2 bg-tomato-500 px-2'
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
