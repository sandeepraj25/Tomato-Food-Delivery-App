'use client';

import { cn } from '@/lib/cn';

export interface TabItem<T extends string = string> {
  value: T;
  label: string;
  count?: number;
}

interface TabsProps<T extends string = string> {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  variant?: 'pill' | 'underline';
  className?: string;
}

export function Tabs<T extends string = string>({
  items,
  value,
  onChange,
  variant = 'pill',
  className,
}: TabsProps<T>) {
  return (
    <div
      role="tablist"
      className={cn(
        'flex items-center gap-1 overflow-x-auto no-scrollbar',
        variant === 'underline' && 'gap-6 border-b border-gray-200',
        variant === 'pill' && 'rounded-xl bg-gray-100 p-1',
        className
      )}
    >
      {items.map((item) => {
        const isActive = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(item.value)}
            className={cn(
              'inline-flex shrink-0 items-center gap-2 text-sm font-semibold transition whitespace-nowrap',
              variant === 'pill' && [
                'rounded-lg px-3.5 py-1.5',
                isActive
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900',
              ],
              variant === 'underline' && [
                '-mb-px border-b-2 pb-3 pt-1',
                isActive
                  ? 'border-tomato-500 text-tomato-600'
                  : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-800',
              ]
            )}
          >
            <span>{item.label}</span>
            {item.count !== undefined && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[11px] font-bold',
                  isActive ? 'bg-tomato-50 text-tomato-600' : 'bg-gray-200/80 text-gray-600'
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
