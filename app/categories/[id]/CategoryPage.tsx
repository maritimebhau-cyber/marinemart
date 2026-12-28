'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight, BadgeCheck, ChevronRight, Filter, MapPin, X,
} from 'lucide-react';
import RequirementForm from '../../component/Home/RequirementForm';
import { categoryHref } from '../../component/Home/marineCategories';
import type { LeadCategory } from '../../lib/leadTypes';
import type { BuyerCatalog } from '../../lib/buyerCatalog';
import type { PublicSupplier } from '../../lib/categoryDirectory';
import { matchSupplierServices, resolveService } from '../../lib/sellerServices';

type CategoryProduct = BuyerCatalog['products'][number];
type Props = {
  category: LeadCategory;
  linkedService: string;
  alternatives: { id: string; name: string }[];
  products: CategoryProduct[];
  related: { id: string; name: string }[];
  suppliers: PublicSupplier[];
};

const container = 'mx-auto w-full max-w-[1240px] px-4 sm:px-7 lg:px-10';
const primary = 'inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800';
const unique = (values: string[]) => [...new Set(values.filter(Boolean))].sort();

function SupplierRow({ supplier, requestQuote }: { supplier: PublicSupplier; requestQuote: () => void }) {
  const location = [...new Set([supplier.city, supplier.country].filter(Boolean))].join(', ');
  const initials = supplier.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('');
  return (
    <article className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:gap-6">
      <div className="flex min-w-0 flex-1 items-start gap-4">
        <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-indigo-50 text-base font-bold uppercase text-indigo-900">
          {initials}
        </span>
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-slate-900">
            {supplier.name}
            {supplier.verified && <BadgeCheck aria-label="Verified seller" className="ml-2 inline-block text-teal-700" size={20} />}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
            {location && <span><MapPin size={14} className="mr-1 inline text-rose-600" />{location}</span>}
            {supplier.type && <span>{supplier.type}</span>}
            {supplier.established && <span>Est. {supplier.established}</span>}
          </div>
          <ul className="mt-3 flex flex-wrap gap-2 empty:hidden">
            {supplier.services.map(service => (
              <li key={service} className="rounded-md bg-teal-50 px-2 py-1 text-xs font-medium text-teal-900">{service}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 sm:w-44 sm:flex-col">
        <button onClick={requestQuote} className={primary}>Get Best Price</button>
        {(supplier.phone || supplier.email) && (
          <details className="min-w-0 text-center text-sm">
            <summary className="cursor-pointer list-none rounded-lg border border-slate-300 px-5 py-2.5 font-semibold hover:bg-slate-50">View Contact</summary>
            <div className="mt-2 space-y-2 break-all text-teal-800 underline">
              {supplier.phone && <a className="block" href={`tel:${supplier.phone.replace(/[^+\d]/g, '')}`}>{supplier.phone}</a>}
              {supplier.email && <a className="block" href={`mailto:${supplier.email}`}>{supplier.email}</a>}
            </div>
          </details>
        )}
      </div>
    </article>
  );
}

function ProductCard({ product }: { product: CategoryProduct }) {
  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex h-full flex-col p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">
          {product.subCategory ? `${product.category} · ${product.subCategory}` : product.category}
        </p>
        <h3 className="mt-1 text-base font-bold text-slate-900">{product.name}</h3>
        {product.description && <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">{product.description}</p>}
        <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-slate-100 pt-3">
          <p className="font-bold text-slate-900">{product.price || 'Price on request'}</p>
          {product.minOrder && <p className="text-right text-xs text-slate-600">Minimum order<br/><span className="font-semibold">{product.minOrder}</span></p>}
        </div>
      </div>
    </article>
  );
}

export default function CategoryPage({ category, products, related, suppliers, alternatives, linkedService }: Props) {
  const router = useRouter();
  const quoteDialog = useRef<HTMLDialogElement>(null);
  const requestQuote = () => quoteDialog.current?.showModal();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const params = useSearchParams();
  const services = category.services;
  const countries = unique(suppliers.map(s => s.country));
  const types = unique(suppliers.map(s => s.type));
  const serviceLabels = linkedService ? [...services, linkedService] : services;
  const selected = [...new Set(params.getAll('service').map(value => resolveService(value, serviceLabels)).filter(Boolean))];
  const country = params.getAll('country').filter(value => countries.includes(value));
  const type = params.getAll('type').filter(value => types.includes(value));
  const verified = params.has('verified');
  const quick = params.has('quick');
  const filtered = Boolean(query || selected.length || country.length || type.length || verified || quick);
  const sort = params.get('sort') || 'relevance';
  const { matches, general } = matchSupplierServices(suppliers, selected);
  const results = matches.filter(s =>
    (!query || [s.name, s.city, s.country, s.type, ...s.services].some(value => value?.toLowerCase().includes(query))) &&
    (!country.length || country.includes(s.country)) &&
    (!type.length || type.includes(s.type)) &&
    (!verified || s.verified) && (!quick || s.quickReply)
  );
  if (sort === 'name') results.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 'established') results.sort((a, b) => Number(a.established || Infinity) - Number(b.established || Infinity));

  useEffect(() => {
    const refresh = () => router.refresh();
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('maritime-categories') : null;
    if (channel) channel.onmessage = refresh;
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    const timer = window.setInterval(refreshWhenVisible, 30000);
    return () => {
      window.clearInterval(timer);
      channel?.close();
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, [router]);

  function changeFilter(key: string, value: string, multiple = false) {
    const url = new URL(window.location.href);
    const query = url.searchParams;
    if (key === 'service' && multiple) {
      query.delete(key);
      for (const service of selected) query.append(key, service);
    }
    if (multiple && !query.getAll(key).includes(value)) query.append(key, value);
    else if (multiple) query.delete(key, value);
    else if (value) query.set(key, value);
    else query.delete(key);
    window.history.replaceState(null, '', url);
  }

  function filterList(title: string, key: string, options: string[], checked: string[]) {
    if (!options.length) return null;
    return (
      <fieldset className="min-w-0 space-y-2.5 pb-4">
        <legend className="pt-4 font-semibold text-slate-900">{title}</legend>
        {options.map(option => (
          <label key={option} className="flex cursor-pointer items-start gap-2 text-sm leading-5 text-slate-700">
            <input type="checkbox" className="mt-1 shrink-0 accent-teal-700" checked={checked.includes(option)}
              onChange={() => changeFilter(key, option, true)} />
            {option}
          </label>
        ))}
      </fieldset>
    );
  }

  function clear() {
    setSearch('');
    window.history.replaceState(null, '', window.location.pathname);
  }
  const filters = (
    <div className="[&>fieldset:not(:last-child)]:border-b [&>fieldset]:border-slate-200">
      {filterList('Country', 'country', countries, country)}
      {filterList('Service', 'service', services, selected)}
      {(types.length > 1 || type.length > 0) && filterList('Supplier type', 'type', types, type)}
      {(verified || quick || suppliers.some(s => s.verified || s.quickReply)) && (
        <fieldset className="min-w-0 space-y-2.5 pb-4">
          <legend className="pt-4 font-semibold text-slate-900">Profile</legend>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={verified} className="accent-teal-700" onChange={() => changeFilter('verified', verified ? '' : '1')} />
            Verified sellers only
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={quick} className="accent-teal-700" onChange={() => changeFilter('quick', quick ? '' : '1')} />
            Responds quickly
          </label>
        </fieldset>
      )}
    </div>
  );

  return (
    <div className="bg-white text-slate-900 [overflow-wrap:anywhere]">
      <header className="bg-gradient-to-r from-[#121c54] via-[#1d3479] to-[#075e62] text-white">
        <div className={container}>
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 pt-5 text-xs text-blue-100 sm:text-sm">
            <Link href="/" className="hover:underline">Home</Link>
            <ChevronRight size={14} />
            <Link href="/#maritime-categories" className="hover:underline">Categories</Link>
            <ChevronRight size={14} />
            <span className="font-medium text-white" aria-current="page">{category.name}</span>
          </nav>
          <div className="flex flex-wrap items-center justify-between gap-4 pb-7 pt-4 sm:pb-9">
            <h1 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">{category.name}</h1>
            <button onClick={requestQuote} className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-teal-900 hover:bg-teal-50">
              Request a quote <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </header>

      <dialog ref={quoteDialog} aria-label="Request a quote" className="fixed inset-0 m-auto w-[min(94vw,486px)] rounded-xl bg-white pt-7 shadow-xl backdrop:bg-slate-950/60">
        <button aria-label="Close quote form" onClick={() => quoteDialog.current?.close()}
          className="absolute right-2 top-2 rounded-md p-1.5 text-slate-600 hover:bg-slate-100"><X size={20} /></button>
        <RequirementForm fixedCategory={category} categories={[category]} service={selected[0]} />
      </dialog>

      <div className={container}>
        {services.length > 0 && (
          <section className="border-b border-slate-200 py-6">
            <h2 className="mb-3 text-lg font-bold">Browse by service</h2>
            <div className="flex flex-wrap gap-2.5">
              {services.map(service => {
                const active = selected.includes(service);
                return (
                  <button key={service} aria-pressed={active} onClick={() => changeFilter('service', active ? '' : service)}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-left text-sm font-medium transition hover:border-teal-700 hover:text-teal-800 aria-pressed:border-teal-700 aria-pressed:bg-teal-700 aria-pressed:text-white">
                    {service}{active && <X size={14} className="shrink-0" />}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <div className={suppliers.length ? 'grid gap-6 py-7 lg:grid-cols-[240px_1fr] lg:gap-10' : 'py-7'}>
          {suppliers.length > 0 && (
            <aside className="min-w-0 self-start rounded-lg border border-slate-200 px-4 lg:rounded-none lg:border-0 lg:px-0">
              <div className="flex items-center justify-between lg:border-b lg:border-slate-200 lg:pb-4">
                <h2 className="hidden items-center gap-2 text-lg font-bold lg:flex"><Filter size={18} />Filters</h2>
                <button aria-expanded={filtersOpen} aria-controls="category-filters" onClick={() => setFiltersOpen(!filtersOpen)}
                  className="flex flex-1 items-center gap-2 py-3 font-semibold lg:hidden">
                  <Filter size={16} />Filters <ChevronRight className={filtersOpen ? '-rotate-90' : 'rotate-90'} size={16} />
                </button>
                {filtered && <button onClick={clear} className="text-sm font-semibold text-teal-700 hover:underline">Clear all</button>}
              </div>
              <div id="category-filters" className={filtersOpen ? '' : 'hidden lg:block'}>{filters}</div>
            </aside>
          )}
          <section className="min-w-0" aria-labelledby="supplier-title">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <h2 id="supplier-title" className="text-xl font-bold">
                {general ? 'General suppliers' : 'Suppliers'} <span className="text-sm font-normal text-slate-500" role="status">({results.length})</span>
              </h2>
              {suppliers.length > 0 && (
                <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
                  <input type="search" aria-label="Search suppliers" placeholder="Search suppliers"
                    value={search} onChange={event => setSearch(event.target.value)}
                    className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none focus:ring-1 focus:ring-teal-700 sm:w-52" />
                  <label className="flex items-center gap-1 text-sm text-slate-600">
                    Sort by
                    <select value={sort} onChange={event => changeFilter('sort', event.target.value)}
                      className="rounded-md bg-white py-1 font-medium text-slate-900">
                      <option value="relevance">Relevance</option>
                      <option value="name">Name A–Z</option>
                      <option value="established">Oldest first</option>
                    </select>
                  </label>
                </div>
              )}
            </div>
            {selected.filter(service => !services.includes(service)).map(service => (
              <button key={service} onClick={() => changeFilter('service', service, true)}
                className="mr-2 mt-4 inline-flex max-w-full items-center gap-2 rounded-full bg-teal-700 px-4 py-2 text-left text-sm font-medium text-white">
                {service}<X size={14} aria-label="Remove service" className="shrink-0" />
              </button>
            ))}
            {general && (
              <p className="mt-3 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-700">
                No suppliers list the requested service. These companies list the broader category. Confirm availability with them.
              </p>
            )}
            {results.length > 0 ? (
              <div className="divide-y divide-slate-200">
                {results.map(supplier => <SupplierRow key={supplier.id} supplier={supplier} requestQuote={requestQuote} />)}
              </div>
            ) : (
              <div className="py-8 text-center">
                <h3 className="text-lg font-semibold">
                  {suppliers.length ? 'No suppliers match your filters.' : `No suppliers are listed for ${category.name} yet.`}
                </h3>
                {alternatives.length > 0 && (
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-sm">
                    <span className="text-slate-600">Browse suppliers in</span>
                    {alternatives.map(item => (
                      <Link key={item.id} href={categoryHref(item.id)} prefetch={false}
                        className="inline-flex items-center gap-1 rounded-lg border border-teal-200 px-3 py-2 font-semibold text-teal-800 hover:bg-teal-50">
                        {item.name}<ArrowRight size={15} />
                      </Link>
                    ))}
                  </div>
                )}
                {filtered && <button onClick={clear} className="mt-2 text-sm font-semibold text-teal-700 hover:underline">Clear filters</button>}
              </div>
            )}
          </section>
        </div>
        {products.length > 0 && (
          <section className="border-t border-slate-200 py-7" aria-labelledby="category-products-title">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 id="category-products-title" className="text-xl font-bold">Products in {category.name}</h2>
                <p className="mt-1 text-sm text-slate-600">Active products listed in this category.</p>
              </div>
              <span className="text-sm text-slate-500" role="status">{products.length} product{products.length === 1 ? '' : 's'}</span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {products.map(product => <ProductCard key={product.id} product={product} />)}
            </div>
          </section>
        )}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-teal-50 px-6 py-6 sm:px-9">
          <div>
            <h2 className="text-lg font-bold text-teal-950">Can’t find what you need?</h2>
            <p className="mt-1 text-sm text-teal-900">Share your requirements so suppliers can contact you.</p>
          </div>
          <button onClick={requestQuote} className={primary}>Post Your Requirement <ArrowRight size={16} /></button>
        </section>
        {related.length > 0 && (
          <section className="pt-9">
            <h2 className="text-lg font-bold">Related categories</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {related.map(item => (
                <Link key={item.id} href={categoryHref(item.id)} prefetch={false}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-4 py-4 text-sm font-semibold hover:border-teal-600 hover:text-teal-800">
                  {item.name} <ArrowRight size={16} className="shrink-0 text-teal-700" />
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
      <footer className="mt-12 bg-indigo-950 py-5 text-sm text-indigo-100">
        <div className={`${container} flex flex-wrap justify-between gap-3`}>
          <span>© {new Date().getFullYear()} MarineMart. All rights reserved.</span>
          <Link href="/#maritime-categories" className="hover:underline">All maritime categories</Link>
        </div>
      </footer>
    </div>
  );
}
