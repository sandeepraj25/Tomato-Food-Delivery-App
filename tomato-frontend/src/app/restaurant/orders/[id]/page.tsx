import { Suspense } from 'react';
import { RestaurantOrderDetailClient } from '@/components/restaurant/RestaurantOrderDetailClient';
import { Skeleton } from '@/components/ui';

async function Loader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RestaurantOrderDetailClient id={id} />;
}

export default function RestaurantOrderDetailPage({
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
