import { Suspense } from 'react';
import { FoodDetailClient } from '@/components/customer/FoodDetailClient';
import { Skeleton } from '@/components/ui';

async function FoodDetailLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FoodDetailClient id={id} />;
}

export default function FoodDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-8">
          <Skeleton className="h-96 w-full rounded-3xl" />
        </div>
      }
    >
      <FoodDetailLoader params={params} />
    </Suspense>
  );
}
