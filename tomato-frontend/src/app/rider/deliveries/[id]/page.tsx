import { Suspense } from 'react';
import { RiderDeliveryDetailClient } from '@/components/rider/RiderDeliveryDetailClient';
import { Skeleton } from '@/components/ui';

async function Loader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RiderDeliveryDetailClient id={id} />;
}

export default function RiderDeliveryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-80 w-full" />}>
      <Loader params={params} />
    </Suspense>
  );
}
