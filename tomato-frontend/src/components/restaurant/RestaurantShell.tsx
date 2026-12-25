'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  ClipboardList,
  UtensilsCrossed,
  FolderKanban,
  Wallet,
  Star,
  Tag,
  Settings,
  Bell,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Switch } from '@/components/ui';
import { useHydrated } from '@/hooks/useHydrated';
import { cn } from '@/lib/cn';
import { useOrdersStore, useRestaurantStore } from '@/stores';

const NAV_ITEMS = [
  { href: '/restaurant/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/restaurant/orders', label: 'Orders', icon: ClipboardList },
  { href: '/restaurant/menu', label: 'Menu', icon: UtensilsCrossed },
  { href: '/restaurant/categories', label: 'Categories', icon: FolderKanban },
  { href: '/restaurant/earnings', label: 'Earnings', icon: Wallet },
  { href: '/restaurant/reviews', label: 'Reviews', icon: Star },
  { href: '/restaurant/offers', label: 'Offers', icon: Tag },
  { href: '/restaurant/settings', label: 'Settings', icon: Settings },
];

export function RestaurantShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const restaurant = useRestaurantStore((state) => state.restaurant);
  const toggleOpenStatus = useRestaurantStore((state) => state.toggleOpenStatus);
  const pendingCount = useOrdersStore(
    (state) =>
      state.orders.filter(
        (o) =>
          o.restaurantId === 'res-1' &&
          (o.status === 'pending' || o.status === 'confirmed' || o.status === 'preparing')
      ).length
  );

  const isOpen = hydrated ? restaurant.isOpen : true;
  const activeOrdersBadge = hydrated ? pendingCount : 0;

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-gray-200 px-5">
        <Link href="/restaurant/dashboard" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-tomato-500 text-sm font-black text-white">
            T
          </span>
          <div className="leading-tight">
            <p className="text-sm font-extrabold text-gray-900">tomato</p>
            <p className="text-[11px] font-medium text-tomato-600">Partner Hub</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="scrollbar-thin flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive =
            pathname === href || (href !== '/restaurant/dashboard' && pathname.startsWith(`${href}/`));
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setDrawerOpen(false)}
              className={cn(
                'flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition',
                isActive
                  ? 'bg-tomato-50 text-tomato-700'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              )}
            >
              <span className="flex items-center gap-3">
                <Icon className={cn('h-4 w-4', isActive ? 'text-tomato-600' : 'text-gray-400')} />
                {label}
              </span>
              {label === 'Orders' && activeOrdersBadge > 0 && (
                <span className="rounded-full bg-tomato-500 px-2 py-0.5 text-[11px] font-bold text-white">
                  {activeOrdersBadge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-gray-200 p-4 space-y-3">
        <div className="flex items-center justify-between rounded-xl bg-gray-50 px-3 py-2.5">
          <div>
            <p className="text-xs font-bold text-gray-900">Store Status</p>
            <p className="text-[11px] text-gray-500">
              {isOpen ? 'Accepting orders' : 'Paused temporarily'}
            </p>
          </div>
          <Switch
            size="sm"
            checked={isOpen}
            label="Toggle store open status"
            onChange={() => {
              toggleOpenStatus();
              toast.info(isOpen ? 'Kitchen paused.' : 'Kitchen is now accepting orders.');
            }}
          />
        </div>

        <Link
          href="/"
          className="flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Customer App
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-surface">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-gray-200 bg-white lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-gray-900/50"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-10 w-64 bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gray-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-gray-900">
                {hydrated ? restaurant.name : 'Spice Route Kitchen'}
              </p>
              <p className="truncate text-xs text-gray-500">
                {hydrated ? restaurant.address : 'Block B, Connaught Place'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Badge variant={isOpen ? 'success' : 'danger'} dot>
              {isOpen ? 'Online' : 'Offline'}
            </Badge>
            <button
              type="button"
              onClick={() => toast.info('No new kitchen notifications right now.')}
              className="relative rounded-xl border border-gray-200 p-2 text-gray-600 transition hover:bg-gray-50"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {activeOrdersBadge > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-tomato-500" />
              )}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
