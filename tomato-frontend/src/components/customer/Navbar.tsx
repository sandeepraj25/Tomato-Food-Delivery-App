'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ShoppingBag,
  Menu,
  X,
  MapPin,
  ChevronDown,
  User,
  LogOut,
  Package,
  Store,
  Bike,
  Shield,
  MessageCircle,
  Check,
} from 'lucide-react';
import { toast } from 'sonner';
import { Modal } from '@/components/ui';
import { useHydrated } from '@/hooks/useHydrated';
import { SUPPORTED_CITIES } from '@/lib/constants';
import { useAuthStore, useCartStore, useLocationStore } from '@/stores';

export default function Navbar() {
  const hydrated = useHydrated();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const rawItemCount = useCartStore((state) =>
    state.items.reduce((sum, item) => sum + item.quantity, 0)
  );
  const itemCount = hydrated ? rawItemCount : 0;

  const { city, area, setLocation } = useLocationStore();
  const displayCity = hydrated ? city : 'New Delhi';

  const { session, logout } = useAuthStore();
  const activeSession = hydrated ? session : null;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand & Location Picker */}
          <div className="flex items-center gap-4 sm:gap-6">
            <Link href="/" className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-tomato-500 text-sm font-black text-white shadow-sm">
                T
              </span>
              <span className="text-2xl font-extrabold tracking-tight text-gray-900">
                tomato
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setLocationModalOpen(true)}
              className="hidden items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-1.5 text-sm text-gray-600 transition hover:border-tomato-200 hover:bg-tomato-50/50 md:flex"
            >
              <MapPin className="h-4 w-4 text-tomato-500" />
              <span className="font-semibold text-gray-900">{displayCity}</span>
              <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
            </button>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden items-center gap-5 md:flex">
            <Link
              href="/restaurants"
              className="text-sm font-medium text-gray-700 transition hover:text-tomato-600"
            >
              Restaurants
            </Link>
            <Link
              href="/orders"
              className="text-sm font-medium text-gray-700 transition hover:text-tomato-600"
            >
              Orders
            </Link>
            <Link
              href="/orders"
              prefetch={false}
              className="text-sm font-medium text-gray-700 transition hover:text-tomato-600"
            >
              Support
            </Link>

            {activeSession ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-1.5 text-sm font-semibold text-gray-800 transition hover:bg-gray-50"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-tomato-100 text-xs font-bold text-tomato-700">
                    {activeSession.name.charAt(0)}
                  </span>
                  <span className="max-w-28 truncate">{activeSession.name.split(' ')[0]}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
                </button>

                {accountMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setAccountMenuOpen(false)}
                      aria-hidden="true"
                    />
                    <div className="absolute right-0 z-20 mt-2 w-60 rounded-2xl border border-gray-200 bg-white p-2 shadow-[var(--shadow-floating)]">
                      <div className="border-b border-gray-100 px-3 py-2">
                        <p className="truncate text-sm font-bold text-gray-900">
                          {activeSession.name}
                        </p>
                        <p className="truncate text-xs text-gray-500">{activeSession.email}</p>
                      </div>

                      <div className="py-1">
                        <Link
                          href="/profile"
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                        >
                          <User className="h-4 w-4 text-gray-400" />
                          Profile & Addresses
                        </Link>
                        <Link
                          href="/orders"
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                        >
                          <Package className="h-4 w-4 text-gray-400" />
                          My Orders
                        </Link>
                        <Link
                          href="/orders"
                          prefetch={false}
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                        >
                          <MessageCircle className="h-4 w-4 text-gray-400" />
                          Support
                        </Link>
                      </div>

                      <div className="border-t border-gray-100 py-1">
                        <p className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                          Portal Previews
                        </p>
                        <Link
                          href="/restaurant/dashboard"
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50"
                        >
                          <Store className="h-3.5 w-3.5" />
                          Restaurant Dashboard
                        </Link>
                        <Link
                          href="/rider/dashboard"
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50"
                        >
                          <Bike className="h-3.5 w-3.5" />
                          Rider App
                        </Link>
                        <Link
                          href="/admin/dashboard"
                          prefetch={false}
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50"
                        >
                          <Shield className="h-3.5 w-3.5" />
                          Admin Dashboard
                        </Link>
                      </div>

                      <div className="border-t border-gray-100 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            logout();
                            setAccountMenuOpen(false);
                            toast.success('Signed out of demo session.');
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                        >
                          <LogOut className="h-4 w-4" />
                          Log out
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <Link
                  href="/login"
                  className="text-sm font-medium text-gray-700 transition hover:text-tomato-600"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="rounded-xl bg-tomato-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-tomato-600"
                >
                  Sign up
                </Link>
              </div>
            )}

            <Link
              href="/cart"
              className="relative flex items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-sm font-medium text-gray-800 transition hover:bg-gray-50"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Cart</span>
              <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-tomato-50 px-1 text-xs font-bold text-tomato-600">
                {itemCount}
              </span>
            </Link>
          </nav>

          {/* Mobile Actions */}
          <div className="flex items-center gap-1.5 md:hidden">
            <button
              type="button"
              onClick={() => setLocationModalOpen(true)}
              className="rounded-lg p-2 text-tomato-500 hover:bg-tomato-50"
              aria-label="Select delivery city"
            >
              <MapPin className="h-5 w-5" />
            </button>
            <Link href="/cart" className="relative p-2 text-gray-700" aria-label="Cart">
              <ShoppingBag className="h-5 w-5" />
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-tomato-500 px-1 text-[10px] font-bold text-white">
                {itemCount}
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="rounded-lg p-2 text-gray-700 hover:bg-gray-100"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown */}
        {mobileMenuOpen && (
          <div className="border-t border-gray-200 bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col gap-1.5">
              <Link
                href="/restaurants"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Restaurants
              </Link>
              <Link
                href="/orders"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Orders
              </Link>
              <Link
                href="/profile"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Profile & Addresses
              </Link>
              <Link
                href="/orders"
                prefetch={false}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Support
              </Link>

              <div className="my-2 border-t border-gray-100" />
              {activeSession ? (
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                    toast.success('Signed out of demo session.');
                  }}
                  className="rounded-lg px-3 py-2 text-left text-sm font-semibold text-red-600 hover:bg-red-50"
                >
                  Log out ({activeSession.name.split(' ')[0]})
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-xl border border-gray-200 px-3 py-2 text-center text-sm font-semibold text-gray-700"
                  >
                    Log in
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-xl bg-tomato-500 px-3 py-2 text-center text-sm font-semibold text-white"
                  >
                    Sign up
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Location Selector Modal */}
      <Modal
        open={locationModalOpen}
        onClose={() => setLocationModalOpen(false)}
        title="Select Delivery Location"
        description="Choose a city to preview local delivery availability."
        size="md"
      >
        <div className="space-y-2">
          {SUPPORTED_CITIES.map((loc) => {
            const isSelected = loc.name === displayCity;
            return (
              <button
                key={loc.name}
                type="button"
                onClick={() => {
                  setLocation(loc.name, loc.area);
                  setLocationModalOpen(false);
                  toast.success(`Delivery location set to ${loc.name}`);
                }}
                className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition ${
                  isSelected
                    ? 'border-tomato-500 bg-tomato-50/70'
                    : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <MapPin
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      isSelected ? 'text-tomato-600' : 'text-gray-400'
                    }`}
                  />
                  <div>
                    <p className="text-sm font-bold text-gray-900">{loc.name}</p>
                    <p className="text-xs text-gray-500">{loc.area}</p>
                  </div>
                </div>
                {isSelected && <Check className="h-4 w-4 text-tomato-600" />}
              </button>
            );
          })}
        </div>
        <p className="mt-4 text-xs text-gray-400">
          Current area: {hydrated ? area : SUPPORTED_CITIES[0].area}
        </p>
      </Modal>
    </>
  );
}
