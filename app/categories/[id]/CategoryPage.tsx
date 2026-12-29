'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight, BadgeCheck, Check, ChevronRight, Filter, MapPin, Wrench, X,
} from 'lucide-react';
import RequirementForm from '../../component/Home/RequirementForm';
import { categoryHref } from '../../component/Home/marineCategories';
import type { LeadCategory } from '../../lib/leadTypes';
import type { PublicDirectorySupplier, PublicSupplier } from '../../lib/categoryDirectory';
import { matchSupplierServices, resolveService } from '../../lib/sellerServices';

type Props = {
  category: LeadCategory;
  linkedService: string;
  related: { id: string; name: string }[];
  suppliers: PublicSupplier[];
  allSuppliers: PublicDirectorySupplier[];
  categories: { id: string; name: string }[];
};

const container = 'mx-auto w-full max-w-[1120px] px-4 sm:px-7 lg:px-8';
const primary = 'inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800';
const unique = (values: string[]) => [...new Set(values.filter(Boolean))].sort();

function SupplierRow({ supplier, requestQuote, showCategory }: {
  supplier: PublicSupplier | PublicDirectorySupplier;
  requestQuote: () => void;
  showCategory: boolean;
}) {
  const location = [...new Set([supplier.city, supplier.country].filter(Boolean))].join(', ');
  const initials = supplier.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('');
  return (
    <article className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:gap-5">
      <div className="flex min-w-0 flex-1 items-start gap-4">
        <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-xl bg-slate-100 text-sm font-bold uppercase text-indigo-900">
          {initials}
        </span>
        <div className="min-w-0">
          <h3 className="text-base font-bold text-slate-900 sm:text-[17px]">
            {supplier.name}
            {supplier.verified && <BadgeCheck aria-label="Verified seller" className="ml-2 inline-block text-teal-700" size={20} />}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 sm:text-sm">
            {location && <span><MapPin size={14} className="mr-1 inline text-rose-600" />{location}</span>}
            {supplier.type && <span>{supplier.type}</span>}
            {supplier.established && <span>Est. {supplier.established}</span>}
          </div>
          {showCategory && 'categoryName' in supplier && (
            <p className="mt-2 text-xs font-semibold text-indigo-800">Category: {supplier.categoryName}</p>
          )}
          <ul className="mt-3 flex flex-wrap gap-2 empty:hidden">
            {supplier.services.map(service => (
              <li key={service} className="rounded-md bg-teal-50 px-2 py-1 text-[11px] font-medium text-teal-900">{service}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 sm:w-32 sm:flex-col">
        <button onClick={requestQuote} className={`${primary} w-full px-3 py-2 text-xs sm:text-sm`}>Get Best Price</button>
        {(supplier.phone || supplier.email) && (
          <details className="min-w-0 text-center text-xs sm:text-sm">
            <summary className="cursor-pointer list-none rounded-lg border border-slate-300 px-3 py-2 font-semibold hover:bg-slate-50">View Contact</summary>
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

export default function CategoryPage({ category, related, suppliers, allSuppliers, categories, linkedService }: Props) {
  const router = useRouter();
  const quoteDialog = useRef<HTMLDialogElement>(null);
  const [quoteCategory, setQuoteCategory] = useState(category);
  const [quoteService, setQuoteService] = useState('');
  const requestQuote = (requestedCategory: LeadCategory = category, service = '') => {
    setQuoteCategory(requestedCategory);
    setQuoteService(service);
    quoteDialog.current?.showModal();
  };
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const params = useSearchParams();
  const categoryParam = params.get('sellerCategory');
  const selectedCategoryId = categoryParam ?? (suppliers.length ? category.id : 'all');
  const showingAllCategories = selectedCategoryId === 'all';
  const selectedCategory = categories.find(item => item.id === selectedCategoryId);
  const selectedCategoryName = showingAllCategories ? 'All categories' : selectedCategory?.name ?? category.name;
  const visibleSuppliers = showingAllCategories
    ? allSuppliers
    : allSuppliers.filter(supplier => supplier.categoryId === selectedCategoryId);
  const services = unique(visibleSuppliers.flatMap(supplier => supplier.services));
  // A live edit can remove the last match. Keep the buyer's filters until they clear them.
  const country = params.getAll('country').filter(Boolean);
  const type = params.getAll('type').filter(Boolean);
  const countries = unique([...visibleSuppliers.map(s => s.country), ...country]);
  const types = unique([...visibleSuppliers.map(s => s.type), ...type]);
  const serviceLabels = linkedService ? [...services, linkedService] : services;
  const selected = [...new Set(params.getAll('service').map(value => resolveService(value, serviceLabels)).filter(Boolean))];
  const verified = params.has('verified');
  const quick = params.has('quick');
  const defaultCategoryId = suppliers.length ? category.id : 'all';
  const filtered = Boolean(query || selected.length || country.length || type.length || verified || quick || selectedCategoryId !== defaultCategoryId);
  const sort = params.get('sort') || 'relevance';
  const results = matchSupplierServices(visibleSuppliers, selected).filter(s =>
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
  function changeSellerCategory(value: string) {
    const url = new URL(window.location.href);
    url.searchParams.set('sellerCategory', value);
    for (const key of ['country', 'type', 'service', 'verified', 'quick', 'sort']) url.searchParams.delete(key);
    setSearch('');
    window.history.replaceState(null, '', url);
  }
  const filters = (
    <div className="[&>fieldset:not(:last-child)]:border-b [&>fieldset]:border-slate-200">
      {filterList('Country', 'country', countries, country)}
      {filterList('Service', 'service', services, selected)}
      {filterList('Supplier type', 'type', types, type)}
      {(verified || quick || visibleSuppliers.some(s => s.verified || s.quickReply)) && (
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
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 pt-4 text-xs text-blue-100 sm:text-sm">
            <Link href="/" className="hover:underline">Home</Link>
            <ChevronRight size={14} />
            <Link href="/#maritime-categories" className="hover:underline">Categories</Link>
            <ChevronRight size={14} />
            <span className="font-medium text-white" aria-current="page">{category.name}</span>
          </nav>
          <div className="grid gap-6 pb-7 pt-5 sm:pb-9 lg:grid-cols-[minmax(0,1fr)_370px] lg:items-center lg:gap-10 lg:pb-9 lg:pt-6">
            <div className="max-w-3xl">
              <h1 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">{category.name}</h1>
              {category.description && <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-100 sm:text-base sm:leading-7">{category.description}</p>}
              <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2.5 text-xs font-medium text-white sm:text-sm">
                {['Free quotes', 'Direct supplier contact', 'Worldwide suppliers'].map(item => (
                  <li key={item} className="inline-flex items-center gap-2"><Check aria-hidden="true" size={17} className="text-teal-200" />{item}</li>
                ))}
              </ul>
            </div>
            <div className="w-full rounded-2xl bg-white p-1 text-slate-900 shadow-xl ring-1 ring-black/10 sm:p-2">
              <RequirementForm fixedCategory={category} categories={[category]} service={selected[0] ?? ''} />
            </div>
          </div>
        </div>
      </header>

      <dialog ref={quoteDialog} aria-label="Request a quote" className="fixed inset-0 m-auto w-[min(94vw,486px)] rounded-xl bg-white pt-7 shadow-xl backdrop:bg-slate-950/60">
        <button aria-label="Close quote form" onClick={() => quoteDialog.current?.close()}
          className="absolute right-2 top-2 rounded-md p-1.5 text-slate-600 hover:bg-slate-100"><X size={20} /></button>
        <RequirementForm fixedCategory={quoteCategory} categories={[quoteCategory]} service={quoteService} />
      </dialog>

      <div className={container}>
        {services.length > 0 && (
          <section className="border-b border-slate-200 py-5">
            <h2 className="mb-3 text-base font-bold">Browse by service</h2>
            <div className="flex flex-wrap gap-2">
              {services.map(service => {
                const active = selected.includes(service);
                return (
                  <button key={service} aria-pressed={active} onClick={() => changeFilter('service', active ? '' : service)}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-3 py-1.5 text-left text-xs font-medium transition hover:border-teal-700 hover:text-teal-800 aria-pressed:border-teal-700 aria-pressed:bg-teal-700 aria-pressed:text-white sm:text-sm">
                    {service}{active && <X size={14} className="shrink-0" />}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <div className={allSuppliers.length ? 'grid gap-5 py-6 lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-8' : 'py-6'}>
          {allSuppliers.length > 0 && (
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
              <h2 id="supplier-title" className="text-lg font-bold">
                Suppliers for {selectedCategoryName} <span className="text-sm font-normal text-slate-500" role="status">(showing {results.length})</span>
              </h2>
              <label className="flex items-center gap-2 text-sm font-medium text-slate-600">
                Category
                <select aria-label="Filter sellers by category" value={selectedCategoryId} onChange={event => changeSellerCategory(event.target.value)}
                  className="max-w-[min(70vw,280px)] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900">
                  <option value="all">All categories</option>
                  {categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
              {visibleSuppliers.length > 0 && (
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
            {showingAllCategories && allSuppliers.length > 0 && (
              <p className="mt-3 text-sm text-slate-600">Showing public sellers from all categories. Each seller’s category is shown in the listing.</p>
            )}
            {selected.filter(service => !services.includes(service)).map(service => (
              <button key={service} onClick={() => changeFilter('service', service, true)}
                className="mr-2 mt-4 inline-flex max-w-full items-center gap-2 rounded-full bg-teal-700 px-4 py-2 text-left text-sm font-medium text-white">
                {service}<X size={14} aria-label="Remove service" className="shrink-0" />
              </button>
            ))}
            {results.length > 0 ? (
              <div className="divide-y divide-slate-200">
                {results.map(supplier => {
                  const supplierCategory: LeadCategory = {
                    id: supplier.categoryId, name: supplier.categoryName, image: '', services: supplier.services,
                  };
                  return <SupplierRow key={supplier.id} supplier={supplier} showCategory={showingAllCategories}
                    requestQuote={() => requestQuote(supplierCategory, supplier.services[0] ?? '')} />;
                })}
              </div>
            ) : visibleSuppliers.length ? (
              <div className="py-8 text-center">
                <h3 className="text-lg font-semibold">No suppliers match your filters.</h3>
                <button onClick={clear} className="mt-2 text-sm font-semibold text-teal-700 hover:underline">Clear filters</button>
              </div>
            ) : allSuppliers.length ? (
              <div className="py-8 text-center">
                <h3 className="text-lg font-semibold">No public suppliers are listed for {selectedCategoryName}.</h3>
                <button onClick={() => changeSellerCategory('all')} className="mt-2 text-sm font-semibold text-teal-700 hover:underline">Show all categories</button>
              </div>
            ) : (
              <div className="my-5 rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-teal-50 px-5 py-8 text-center sm:px-10 sm:py-10">
                <span aria-hidden="true" className="mx-auto grid size-12 place-items-center rounded-full bg-white text-teal-800 shadow-sm">
                  <Wrench size={22} />
                </span>
                <p className="mt-4 text-xs font-bold uppercase tracking-[0.16em] text-teal-800">MarineMart supplier directory</p>
                <h3 className="mt-2 text-xl font-bold text-slate-950">No public suppliers listed yet</h3>
                <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-600">
                  There are currently no public supplier profiles in {category.name}. Browse the services above or share your project details to request a quote.
                </p>
                <button onClick={() => requestQuote(category, selected[0] ?? '')} className={`${primary} mt-5`}>
                  Request a quote <ArrowRight size={16} />
                </button>
                {filtered && <button onClick={clear} className="mt-3 block w-full text-sm font-semibold text-teal-700 hover:underline">Clear filters</button>}
              </div>
            )}
          </section>
        </div>
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-teal-50 px-6 py-6 sm:px-9">
          <div>
            <h2 className="text-lg font-bold text-teal-950">Can’t find what you need?</h2>
            <p className="mt-1 text-sm text-teal-900">Share your requirements so suppliers can contact you.</p>
          </div>
          <button onClick={() => requestQuote(category, selected[0] ?? '')} className={primary}>Post Your Requirement <ArrowRight size={16} /></button>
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
