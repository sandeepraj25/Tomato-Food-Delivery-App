'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';

export default function HomeSearch() {
  const [query, setQuery] = useState('');
  const router = useRouter();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      router.push('/restaurants');
      return;
    }
    router.push(`/restaurants?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto flex w-full max-w-2xl items-center rounded-2xl bg-white p-2 shadow-lg"
    >
      <Search className="ml-3 h-5 w-5 shrink-0 text-gray-400" />
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search for restaurants, cuisine, or a dish..."
        className="w-full px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none sm:text-base"
      />
      <button
        type="submit"
        className="shrink-0 rounded-xl bg-tomato-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-tomato-600"
      >
        Search
      </button>
    </form>
  );
}
