'use client';

import Link from 'next/link';
import { UtensilsCrossed } from 'lucide-react';
import { MenuItemForm } from '@/components/restaurant/MenuItemForm';
import { Button, EmptyState, Skeleton } from '@/components/ui';
import { useHydrated } from '@/hooks/useHydrated';
import { useRestaurantStore } from '@/stores';

export function EditMenuItemClient({ id }: { id: string }) {
  const hydrated = useHydrated();
  const item = useRestaurantStore((state) => state.menuItems.find((m) => m.id === id));

  if (!hydrated) return <Skeleton className="h-96 w-full" />;

  if (!item) {
    return (
      <EmptyState
        icon={<UtensilsCrossed className="h-6 w-6" />}
        title="Menu item not found"
        description="This item may have been deleted."
        action={
          <Link href="/restaurant/menu">
            <Button>Back to Menu</Button>
          </Link>
        }
      />
    );
  }

  return <MenuItemForm existingItem={item} />;
}
