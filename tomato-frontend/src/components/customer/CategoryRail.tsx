import Image from 'next/image';
import Link from 'next/link';
import type { Category } from '@/types';

interface CategoryRailProps {
  categories: Category[];
}

export default function CategoryRail({ categories }: CategoryRailProps) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">
          What are you craving?
        </h2>
        <Link
          href="/restaurants"
          className="text-sm font-semibold text-tomato-600 hover:text-tomato-700"
        >
          See all
        </Link>
      </div>

      <div className="no-scrollbar flex gap-6 overflow-x-auto pb-2">
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`/restaurants?category=${category.slug}`}
            className="group flex shrink-0 flex-col items-center gap-2.5"
          >
            <div className="relative h-24 w-24 overflow-hidden rounded-full border-2 border-transparent shadow-sm transition group-hover:border-tomato-500 sm:h-28 sm:w-28">
              <Image
                src={category.image}
                alt={category.name}
                fill
                sizes="112px"
                className="object-cover transition duration-300 group-hover:scale-105"
              />
            </div>
            <span className="text-sm font-medium text-gray-800 group-hover:text-tomato-600">
              {category.name}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
