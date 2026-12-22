import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Search } from 'lucide-react';
import type { BuyerCatalog } from '../../lib/buyerCatalog';
import { categoryHref } from '../Home/marineCategories';

export type QuoteItem = { name: string; category: string };
type Filters = { query: string; categoryId: string };

type SearchProps = {
  catalog: BuyerCatalog;
  filters: Filters;
  onChange: (filters: Filters) => void;
  onGetQuote: (item: QuoteItem) => void;
};

export default function SearchProducts({ catalog, filters, onChange, onGetQuote }: SearchProps) {
  const { categories, products } = catalog;
  const { query } = filters;
  const categoryId = categories.some(c => c.id === filters.categoryId) ? filters.categoryId : '';
  const terms = query.trim().toLowerCase().split(/\s+/);
  function matches(id: string, ...fields: string[]) {
    if (categoryId && categoryId !== id) return false;
    const text = fields.join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  }

  const listings = products.filter(product =>
    matches(product.categoryId, product.name, product.category, product.subCategory, product.description)
  );
  const groups = categories.map(category => ({
    ...category,
    services: category.services.filter(service => matches(category.id, category.name, service)),
  })).filter(category => category.services.length);
  const serviceCount = groups.reduce((sum, group) => sum + group.services.length, 0);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Search Products</h1>
        {(query || categoryId) && (
          <button className="text-sm font-medium text-blue-800 hover:underline"
            onClick={() => onChange({ query: '', categoryId: '' })}>
            Clear filters
          </button>
        )}
      </div>
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input
            type="search"
            aria-label="Search products, services and categories"
            placeholder="Search products or services"
            value={query}
            onChange={event => onChange({ categoryId, query: event.target.value })}
            className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 focus:outline-none focus:ring-2 focus:ring-blue-800"
          />
        </div>
        <select
          aria-label="Category"
          value={categoryId}
          onChange={event => onChange({ query, categoryId: event.target.value })}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-800 md:w-80"
        >
          <option value="">All Categories</option>
          {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
      </div>
      <p role="status" className="text-sm text-slate-600">
        {listings.length || serviceCount
          ? `${listings.length} product${listings.length === 1 ? '' : 's'} · ${serviceCount} service${serviceCount === 1 ? '' : 's'}`
          : 'No matching products or services. Try another search or category.'}
      </p>

      {listings.length > 0 && (
        <section aria-label="Products" className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {listings.map(product => (
            <article key={product.id} className="flex min-w-0 flex-col overflow-hidden break-words rounded-xl border border-slate-200 bg-white shadow-sm">
              {product.image && (
                <div className="relative h-44 bg-slate-100">
                  <Image src={product.image} alt="" fill sizes="(max-width: 768px) 100vw, 400px"
                    unoptimized={product.image.startsWith('/api/')} className="object-contain" />
                </div>
              )}
              <div className="flex flex-1 flex-col gap-2 p-5">
                <p className="text-xs font-medium text-blue-800">
                  {product.category}{product.subCategory && ` · ${product.subCategory}`}
                </p>
                <h2 className="text-lg font-bold">{product.name}</h2>
                {product.description && <p className="line-clamp-3 text-sm text-slate-600">{product.description}</p>}
                {product.minOrder && <p className="mb-2 text-sm text-slate-600">Minimum order of {product.minOrder}</p>}
                <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <span className="min-w-0 font-bold">{product.price || 'Price on request'}</span>
                  <button onClick={() => onGetQuote(product)}
                    className="shrink-0 rounded-lg bg-blue-900 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800">
                    Get Quote
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {groups.length > 0 && (
        <section>
          <h2 className="text-xl font-bold">Maritime services</h2>
          <p className="mb-4 mt-1 text-sm text-slate-600">Select a service to request a quote.</p>
          <div className="grid items-start gap-6 md:grid-cols-2 lg:grid-cols-3">
            {groups.map(category => (
              <article key={category.id} className="min-w-0 overflow-hidden break-words rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="relative h-36 bg-slate-900">
                  {category.mediaType === 'video' && category.video ? (
                    <video src={category.video} aria-label={category.name} poster={category.image}
                      controls playsInline preload="none" className="h-full w-full object-contain" />
                  ) : (
                    <>
                      <Image src={category.image} alt="" fill sizes="(max-width: 768px) 100vw, 400px"
                        unoptimized={category.image.startsWith('/api/')} className="object-cover" />
                      <Link href={categoryHref(category.id)} prefetch={false} aria-label={`Explore ${category.name}`}
                        className="absolute inset-0 focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-blue-500" />
                    </>
                  )}
                </div>
                <h3 className="text-lg font-bold text-blue-900">
                  <Link href={categoryHref(category.id)} prefetch={false}
                    className="block px-5 pb-2 pt-4 hover:underline underline-offset-4 focus-visible:underline">
                    {category.name}
                  </Link>
                </h3>
                <ul className="divide-y divide-slate-100 pb-2">
                  {category.services.map((name, index) => (
                    <li key={index}>
                      <Link
                        href={categoryHref(category.id, name)}
                        prefetch={false}
                        className="flex w-full items-center justify-between gap-2 px-5 py-2.5 text-left text-sm hover:bg-blue-50 hover:text-blue-800"
                      >
                        <span className="min-w-0">{name}</span>
                        <ArrowUpRight size={16} className="shrink-0 text-blue-700" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
