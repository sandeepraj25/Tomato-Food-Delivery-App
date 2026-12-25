'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, BellRing, Package, Navigation, Wallet, User, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, Switch } from '@/components/ui';
import { useHydrated } from '@/hooks/useHydrated';
import { cn } from '@/lib/cn';
import { useRiderStore } from '@/stores';

const BOTTOM_NAV = [
  { href: '/rider/dashboard', label: 'Home', icon: Home },
  { href: '/rider/offers', label: 'Offers', icon: BellRing },
  { href: '/rider/deliveries', label: 'Orders', icon: Package },
  { href: '/rider/navigation', label: 'Map', icon: Navigation },
  { href: '/rider/earnings', label: 'Earnings', icon: Wallet },
  { href: '/rider/profile', label: 'Profile', icon: User },
];

export function RiderShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const hydrated = useHydrated();

  const riders = useRiderStore((state) => state.riders);
  const activeRiderId = useRiderStore((state) => state.activeRiderId);
  const pendingOffers = useRiderStore(
    (state) => state.offers.filter((o) => o.status === 'pending').length
  );
  const toggleOnline = useRiderStore((state) => state.toggleOnline);

  const isLoginPage = pathname === '/rider/login';
  if (isLoginPage) {
    return <div className="min-h-screen bg-surface">{children}</div>;
  }

  const rider = riders.find((r) => r.id === activeRiderId) ?? riders[0];
  const isOnline = hydrated ? rider.status !== 'offline' : true;
  const offersBadge = hydrated ? pendingOffers : 0;

  return (
    <div className="flex min-h-screen flex-col bg-surface pb-20">
      {/* Compact mobile-first header */}
      <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4">
          <Link href="/rider/dashboard" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-tomato-500 text-sm font-black text-white">
              T
            </span>
            <div className="leading-tight">
              <p className="text-sm font-extrabold text-gray-900">Tomato Rider</p>
              <p className="text-[11px] text-gray-500">{hydrated ? rider.name : 'Delivery Partner'}</p>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <Badge variant={isOnline ? 'success' : 'neutral'} dot>
              {hydrated ? (rider.status === 'busy' ? 'On Delivery' : isOnline ? 'Online' : 'Offline') : 'Online'}
            </Badge>
            <Switch
              size="sm"
              checked={isOnline}
              label="Toggle online duty"
              onChange={() => {
                toggleOnline();
                toast.info(isOnline ? 'You are now offline.' : 'You are online and ready for offers!');
              }}
            />
            <Link
              href="/"
              title="Back to Customer App"
              className="hidden rounded-lg border border-gray-200 p-1.5 text-gray-500 hover:bg-gray-50 sm:inline-flex"
            >
              <ExternalLink className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 p-4 sm:py-6">{children}</main>

      {/* Bottom Tab Navigation */}
      <nav
        aria-label="Rider navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-gray-200 bg-white/95 backdrop-blur"
      >
        <div className="mx-auto grid max-w-3xl grid-cols-6">
          {BOTTOM_NAV.map(({ href, label, icon: Icon }) => {
            const isActive =
              pathname === href || (href !== '/rider/dashboard' && pathname.startsWith(`${href}/`));
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  'relative flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition',
                  isActive ? 'text-tomato-600' : 'text-gray-500 hover:text-gray-800'
                )}
              >
                <span className="relative">
                  <Icon className="h-5 w-5" />
                  {label === 'Offers' && offersBadge > 0 && (
                    <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-tomato-500 px-1 text-[9px] font-bold text-white">
                      {offersBadge}
                    </span>
                  )}
                </span>
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
