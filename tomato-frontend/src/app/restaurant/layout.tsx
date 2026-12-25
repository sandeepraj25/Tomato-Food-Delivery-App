import { Suspense, type ReactNode } from 'react';
import { RestaurantShell } from '@/components/restaurant/RestaurantShell';

export default function RestaurantLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-surface" />}>
      <RestaurantShell>{children}</RestaurantShell>
    </Suspense>
  );
}
