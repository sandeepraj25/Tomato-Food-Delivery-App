import { Suspense } from 'react';
import { RestaurantDetailClient } from '@/components/customer/RestaurantDetailClient';
import { Skeleton } from '@/components/ui';

async function RestaurantDetailLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RestaurantDetailClient idOrSlug={id} />;
}

export default function RestaurantDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
          <Skeleton className="h-64 w-full rounded-3xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
      }
    >
      <RestaurantDetailLoader params={params} />
    </Suspense>
  );
}
