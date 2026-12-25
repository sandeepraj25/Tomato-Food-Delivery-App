import { Suspense } from 'react';
import { OrderDetailClient } from '@/components/customer/OrderDetailClient';
import { Skeleton } from '@/components/ui';

async function OrderDetailLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrderDetailClient id={id} />;
}

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl space-y-5 px-4 py-8">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <OrderDetailLoader params={params} />
    </Suspense>
  );
}
