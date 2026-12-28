'use client';

import { useState } from 'react';
import CategoryCard from './CategoryCard';
import type { MaritimeContent } from './marineCategories';

export default function MaritimeCategories({ content }: { content: MaritimeContent }) {
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const categories = content.categories.filter(category =>
    !query || category.name.toLowerCase().includes(query) ||
    category.services.some(service => service.toLowerCase().includes(query))
  );
  const searchBox = (
    <input
      type="search"
      value={search}
      onChange={event => setSearch(event.target.value)}
      placeholder="Search category or service"
      aria-label="Search categories"
      className="w-full min-w-0 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-sm focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600 sm:w-80 md:w-96"
    />
  );
  const empty = (
    <p role="status" className="py-12 text-center text-gray-500">
      No matching maritime categories or services found.
    </p>
  );

  return (
    <section id="maritime-categories" aria-labelledby="maritime-heading" className="scroll-mt-14 bg-slate-50 py-12 md:py-16">
      <div className="mx-auto max-w-[1600px] px-4 md:px-8">
        <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <h2 id="maritime-heading" className="min-w-0 break-words text-2xl font-bold text-blue-900 md:text-3xl">
            {content.heading}
          </h2>
          {searchBox}
        </div>
        {categories.length === 0 ? empty : (
          <div className="grid grid-cols-1 gap-x-10 gap-y-11 lg:grid-cols-2">
            {categories.map(category => <CategoryCard key={category.id} category={category} />)}
          </div>
        )}
      </div>
    </section>
  );
}
