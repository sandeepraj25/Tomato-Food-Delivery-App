import { Suspense, type ReactNode } from 'react';
import { RiderShell } from '@/components/rider/RiderShell';

export default function RiderLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-surface" />}>
      <RiderShell>{children}</RiderShell>
    </Suspense>
  );
}
