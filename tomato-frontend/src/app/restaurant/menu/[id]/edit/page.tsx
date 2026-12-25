import { Suspense } from 'react';
import { EditMenuItemClient } from '@/components/restaurant/EditMenuItemClient';
import { Skeleton } from '@/components/ui';

async function Loader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditMenuItemClient id={id} />;
}

export default function EditMenuItemPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Loader params={params} />
    </Suspense>
  );
}
