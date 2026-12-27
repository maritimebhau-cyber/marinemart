'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import CategoryCard from './CategoryCard';
import type { MaritimeContent } from './marineCategories';

type Props = { content: MaritimeContent; currentCategoryId?: string };
const arrow = 'grid size-8 place-items-center rounded-full border border-slate-300 text-slate-700 hover:border-teal-700 hover:text-teal-800';

export default function MaritimeCategories({ content, currentCategoryId }: Props) {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(currentCategoryId);
  const query = search.trim().toLowerCase();
  const categories = content.categories.filter(category =>
    !query || category.name.toLowerCase().includes(query) ||
    category.services.some(service => service.toLowerCase().includes(query))
  );
  const index = Math.max(0, categories.findIndex(category => category.id === selectedId));
  const searchBox = (
    <input
      type="search"
      value={search}
      onChange={event => {
        setSearch(event.target.value);
        setSelectedId(currentCategoryId);
      }}
      placeholder={currentCategoryId ? 'Search directory' : 'Search category or service'}
      aria-label="Search categories"
      className={`min-w-0 rounded-lg border border-gray-300 bg-white text-sm text-gray-800 shadow-sm focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600 ${currentCategoryId ? 'flex-1 px-3 py-1.5' : 'w-full px-4 py-2.5 sm:w-80 md:w-96'}`}
    />
  );
  const empty = (
    <p role="status" className="py-12 text-center text-gray-500">
      No matching maritime categories or services found.
    </p>
  );

  if (currentCategoryId) {
    function step(direction: number) {
      const next = (index + direction + categories.length) % categories.length;
      setSelectedId(categories[next].id);
    }

    return (
      <section id="maritime-categories" aria-labelledby="maritime-heading" className="scroll-mt-20">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 lg:-mt-1">
          <h2 id="maritime-heading" className="text-xl font-bold">{content.heading}</h2>
          <div className="flex w-full items-center gap-2 sm:w-80">
            {searchBox}
            {categories.length > 1 && (
              <>
                <button type="button" aria-label="Previous category" className={arrow} onClick={() => step(-1)}>
                  <ChevronLeft size={17} />
                </button>
                <span className="text-xs tabular-nums text-slate-600">{index + 1} / {categories.length}</span>
                <button type="button" aria-label="Next category" className={arrow} onClick={() => step(1)}>
                  <ChevronRight size={17} />
                </button>
              </>
            )}
          </div>
        </div>
        <div aria-live="polite">
          {categories.length ? <CategoryCard key={categories[index].id} category={categories[index]} /> : empty}
        </div>
      </section>
    );
  }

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
