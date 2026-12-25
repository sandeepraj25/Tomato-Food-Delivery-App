'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Plus, Pencil, Trash2, Search, UtensilsCrossed } from 'lucide-react';
import { toast } from 'sonner';
import {
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  EmptyState,
  Input,
  Skeleton,
  Switch,
  VegIndicator,
} from '@/components/ui';
import { useHydrated } from '@/hooks/useHydrated';
import { formatCurrency } from '@/lib/formatters';
import { useRestaurantStore } from '@/stores';

export default function RestaurantMenuPage() {
  const hydrated = useHydrated();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const menuItems = useRestaurantStore((state) => state.menuItems);
  const categories = useRestaurantStore((state) => state.categories);
  const toggleItemAvailability = useRestaurantStore((state) => state.toggleItemAvailability);
  const deleteMenuItem = useRestaurantStore((state) => state.deleteMenuItem);

  if (!hydrated) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const filtered = menuItems.filter((item) => {
    if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">Menu Management</h1>
          <p className="text-sm text-gray-500">
            {menuItems.length} total items · Toggle availability in real time
          </p>
        </div>

        <Link href="/restaurant/menu/add">
          <Button>
            <Plus className="h-4 w-4" />
            Add Food Item
          </Button>
        </Link>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full sm:max-w-xs">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search menu items..."
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>

        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
          {['All', ...categories].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                categoryFilter === cat
                  ? 'border-tomato-500 bg-tomato-500 text-white'
                  : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<UtensilsCrossed className="h-6 w-6" />}
          title="No menu items found"
          description="Try a different search or add a new dish to your catalog."
          action={
            <Link href="/restaurant/menu/add">
              <Button size="sm">Add Dish</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((item) => (
            <Card key={item.id}>
              <CardContent className="flex gap-4">
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    sizes="96px"
                    className={`object-cover ${!item.isAvailable ? 'grayscale opacity-70' : ''}`}
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <VegIndicator isVeg={item.isVeg} />
                      <h3 className="truncate text-sm font-bold text-gray-900">{item.name}</h3>
                    </div>
                    <Switch
                      size="sm"
                      checked={item.isAvailable}
                      label={`Toggle availability for ${item.name}`}
                      onChange={() => {
                        toggleItemAvailability(item.id);
                        toast.info(
                          `${item.name} marked ${item.isAvailable ? 'unavailable' : 'available'}.`
                        );
                      }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="neutral">{item.category}</Badge>
                    {item.isBestseller && <Badge variant="warning">Bestseller</Badge>}
                    {!item.isAvailable && <Badge variant="danger">Sold out</Badge>}
                  </div>

                  <p className="line-clamp-1 text-xs text-gray-500">{item.description}</p>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-sm font-extrabold text-gray-900">
                      {formatCurrency(item.price)}
                    </span>
                    <div className="flex items-center gap-1">
                      <Link href={`/restaurant/menu/${item.id}/edit`}>
                        <Button variant="ghost" size="icon" aria-label={`Edit ${item.name}`}>
                          <Pencil className="h-4 w-4 text-gray-500" />
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${item.name}`}
                        onClick={() => setDeleteId(item.id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) {
            deleteMenuItem(deleteId);
            toast.info('Menu item deleted.');
          }
          setDeleteId(null);
        }}
        title="Delete this dish?"
        description="It will be permanently removed from your demo menu list."
        confirmLabel="Delete"
      />
    </div>
  );
}
