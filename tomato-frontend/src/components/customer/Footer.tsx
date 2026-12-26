import Link from 'next/link';
import { cacheLife } from 'next/cache';

async function getCurrentYear() {
  'use cache';
  cacheLife('max');
  return new Date().getFullYear();
}

export async function Footer() {
  const year = await getCurrentYear();

  return (
    <footer className="mt-16 border-t border-gray-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-tomato-500 text-sm font-black text-white">
                T
              </span>
              <span className="text-xl font-extrabold tracking-tight text-gray-900">
                tomato
              </span>
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-gray-500">
              Fresh food from your favorite neighborhood kitchens, delivered hot to your doorstep.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-gray-900">Customer</h4>
            <ul className="mt-3 space-y-2 text-sm text-gray-600">
              <li>
                <Link href="/restaurants" className="transition hover:text-tomato-600">
                  Browse Restaurants
                </Link>
              </li>
              <li>
                <Link href="/orders" className="transition hover:text-tomato-600">
                  Track Orders
                </Link>
              </li>
              <li>
                <Link href="/profile" className="transition hover:text-tomato-600">
                  My Account
                </Link>
              </li>
              <li>
                <Link href="/orders" prefetch={false} className="transition hover:text-tomato-600">
                  Help & Support
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-gray-900">Portals</h4>
            <ul className="mt-3 space-y-2 text-sm text-gray-600">
              <li>
                <Link href="/restaurant/dashboard" className="transition hover:text-tomato-600">
                  Restaurant Partner Dashboard
                </Link>
              </li>
              <li>
                <Link href="/rider/dashboard" className="transition hover:text-tomato-600">
                  Rider Delivery App
                </Link>
              </li>
              <li>
                <Link href="/admin/dashboard" prefetch={false} className="transition hover:text-tomato-600">
                  Super Admin Dashboard
                </Link>
              </li>
              <li>
                <Link href="/orders" prefetch={false} className="transition hover:text-tomato-600">
                  AI Support Chat
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-gray-900">Platform Status</h4>
            <p className="mt-3 text-sm leading-relaxed text-gray-500">
              Frontend demo powered by mock data and prepared for separate Node.js, Express,
              PostgreSQL & Prisma backend integration.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-gray-100 pt-6 text-xs text-gray-500 sm:flex-row">
          <p>© {year} Tomato Food Delivery. All rights reserved.</p>
          <p>Live environment — JWT auth, real-time dispatch & tracking enabled.</p>
        </div>
      </div>
    </footer>
  );
}
