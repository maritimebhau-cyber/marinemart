'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight, BadgeCheck, Check, ChevronDown, ChevronLeft, ChevronRight, MapPin,
  Search, SlidersHorizontal, X,
} from 'lucide-react';
import RequirementForm from '../../component/Home/RequirementForm';
import { categoryHref } from '../../component/Home/marineCategories';
import type { LeadCategory } from '../../lib/leadTypes';
import type { PublicDirectorySupplier } from '../../lib/categoryDirectory';
import { matchSupplierServices, resolveService, serviceKey } from '../../lib/sellerServices';
import styles from './CategoryPage.module.css';

type Props = {
  category: LeadCategory;
  linkedService: string;
  related: { id: string; name: string }[];
  allSuppliers: PublicDirectorySupplier[];
  categories: { id: string; name: string }[];
};

const container = 'mx-auto w-full max-w-[1240px] px-4 sm:px-7 lg:px-8';
const pageSize = 6;
const unique = (values: string[]) => [...new Set(values.filter(Boolean))].sort();

function SupplierRow({ supplier, requestQuote, showCategory }: {
  supplier: PublicDirectorySupplier;
  requestQuote: () => void;
  showCategory: boolean;
}) {
  const location = [...new Set([supplier.city, supplier.country].filter(Boolean))].join(', ');
  const initials = supplier.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('');
  return (
    <article className={styles.supplier}>
      <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center sm:gap-5">
        <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-lg bg-[#eff3fa] text-base font-bold uppercase text-[#243b72] sm:size-[68px] sm:text-lg">
          {initials}
        </span>
        <div className="min-w-0">
          <h3 className="text-base font-bold leading-snug sm:text-lg">
            {supplier.name}
            {supplier.verified && <BadgeCheck aria-label="Verified seller" className="ml-2 inline-block text-teal-700" size={20} />}
          </h3>
          <div className={styles.meta}>
            {location && <span><MapPin aria-hidden="true" size={14} className="mr-1 shrink-0 text-rose-600" />{location}</span>}
            {supplier.type && (!showCategory || supplier.type !== supplier.categoryName) && <span>{supplier.type}</span>}
            {supplier.established && <span>Est. {supplier.established}</span>}
          </div>
          <ul className={styles.tags}>
            {showCategory && <li aria-label={`Category: ${supplier.categoryName}`}>{supplier.categoryName}</li>}
            {supplier.services.map(service => (
              <li key={service}>{service}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className={styles.actions}>
        <button onClick={requestQuote} className={styles.primary}>Get Best Price</button>
        {(supplier.phone || supplier.email) && (
          <details className="min-w-0 text-center text-sm">
            <summary>View Contact</summary>
            <div className="mt-2 space-y-2 text-balance text-xs text-teal-800 underline">
              {supplier.phone && <a className="block" href={`tel:${supplier.phone.replace(/[^+\d]/g, '')}`}>{supplier.phone}</a>}
              {supplier.email && <a className="block" href={`mailto:${supplier.email}`}>{supplier.email}</a>}
            </div>
          </details>
        )}
      </div>
    </article>
  );
}

export default function CategoryPage({ category, related, allSuppliers, categories, linkedService }: Props) {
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
  const [showServices, setShowServices] = useState(false);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const resultsRef = useRef<HTMLElement>(null);
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const params = useSearchParams();
  const categoryParam = params.get('sellerCategory');
  const hasSuppliers = allSuppliers.some(s => s.categoryId === category.id);
  const defaultCategoryId = hasSuppliers || !allSuppliers.length ? category.id : 'all';
  const selectedCategoryId = categoryParam ?? defaultCategoryId;
  const showingAllCategories = selectedCategoryId === 'all';
  const fallback = !hasSuppliers && showingAllCategories && allSuppliers.length > 0;
  const selectedCategory = categories.find(item => item.id === selectedCategoryId);
  const selectedCategoryName = showingAllCategories ? 'All categories' : selectedCategory?.name ?? category.name;
  const visibleSuppliers = showingAllCategories
    ? allSuppliers
    : allSuppliers.filter(supplier => supplier.categoryId === selectedCategoryId);
  // Keep the category's services available for quotes even before its first listing.
  const services = selectedCategoryId === category.id || fallback
    ? category.services
    : unique(visibleSuppliers.flatMap(supplier => supplier.services));
  // A live edit can remove the last match. Keep the buyer's filters until they clear them.
  const country = params.getAll('country').filter(Boolean);
  const type = params.getAll('type').filter(Boolean);
  const countries = unique([...visibleSuppliers.map(s => s.country), ...country]);
  const types = unique([...visibleSuppliers.map(s => s.type), ...type]);
  const serviceLabels = linkedService ? [...services, linkedService] : services;
  const selected = [...new Set(params.getAll('service').map(value => resolveService(value, serviceLabels)).filter(Boolean))];
  const verified = params.has('verified');
  const quick = params.has('quick');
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
  const pageCount = Math.ceil(results.length / pageSize);
  const currentPage = Math.min(page, pageCount || 1);
  const start = (currentPage - 1) * pageSize;
  const pageResults = results.slice(start, start + pageSize);

  function changePage(next: number) {
    setPage(next);
    resultsRef.current?.focus({ preventScroll: true });
    resultsRef.current?.scrollIntoView({ block: 'start' });
  }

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
    setPage(1);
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
    const open = expanded.includes(key);
    const shown = open ? options : options.filter((option, index) => index < 5 || checked.includes(option));
    return (
      <fieldset>
        <legend>{title}</legend>
        {shown.map(option => (
          <label key={option}>
            <input type="checkbox" checked={checked.includes(option)}
              onChange={() => changeFilter(key, option, true)} />
            {option}
          </label>
        ))}
        {(open || shown.length < options.length) && (
          <button className={styles.textButton} aria-expanded={open}
            onClick={() => setExpanded(open ? expanded.filter(item => item !== key) : [...expanded, key])}>
            {open ? 'Show less' : `Show ${options.length - shown.length} more`}
          </button>
        )}
      </fieldset>
    );
  }

  function clear() {
    setPage(1);
    setSearch('');
    window.history.replaceState(null, '', window.location.pathname);
  }
  function changeSellerCategory(value: string) {
    setPage(1);
    setShowServices(false);
    setExpanded([]);
    const url = new URL(window.location.href);
    url.searchParams.set('sellerCategory', value);
    for (const key of ['country', 'type', 'service', 'verified', 'quick', 'sort']) url.searchParams.delete(key);
    setSearch('');
    window.history.replaceState(null, '', url);
  }

  const requestCategoryQuote = () => requestQuote(category, selected[0] ?? '');

  return (
    <div className={styles.directory}>
      <header className={styles.hero}>
        <div className={container}>
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 pt-4 text-xs text-blue-100 sm:text-[13px]">
            <Link href="/" className="hover:underline">Home</Link>
            <ChevronRight size={13} aria-hidden="true" />
            <Link href="/#maritime-categories" className="hover:underline">Marine Services</Link>
            <ChevronRight size={13} aria-hidden="true" />
            <span className="font-semibold text-white" aria-current="page">{category.name}</span>
          </nav>
          <div className={styles.heroContent}>
            <div>
              <h1>{category.name}</h1>
              {category.description && <p className="mt-4 max-w-[58ch] text-[15px] leading-relaxed text-blue-50 sm:text-[17px]">{category.description}</p>}
              <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[13px] font-medium sm:text-sm">
                {['Free quotes', 'Direct supplier contact', 'Worldwide suppliers'].map(item => (
                  <li key={item} className="inline-flex items-center gap-1.5">
                    <Check aria-hidden="true" size={17} strokeWidth={2.5} className="text-teal-200" />{item}
                  </li>
                ))}
              </ul>
            </div>
            <div id="get-quotes" className={styles.quote}>
              <RequirementForm fixedCategory={category} categories={[category]} service={selected[0] ?? ''} />
            </div>
          </div>
        </div>
      </header>

      <dialog ref={quoteDialog} aria-label="Request a quote" className={`${styles.quote} fixed inset-0 m-auto pt-5 backdrop:bg-slate-950/60`}>
        <button aria-label="Close quote form" onClick={() => quoteDialog.current?.close()}
          className="absolute right-2 top-2 rounded-md p-1 text-slate-600 hover:bg-slate-100"><X size={20} /></button>
        <RequirementForm key={quoteCategory.id} fixedCategory={quoteCategory} categories={[quoteCategory]} service={quoteService} />
      </dialog>

      <div className={container}>
        {services.length > 0 && (
          <section className={styles.services} aria-labelledby="services-title">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 id="services-title">Browse by service</h2>
              {services.length > 4 && (
                <button className={`${styles.textButton} text-sm ${services.length <= 10 ? 'sm:hidden' : ''}`}
                  aria-controls="service-options" aria-expanded={showServices} onClick={() => setShowServices(!showServices)}>
                  {showServices ? 'Show less' : `Show all ${services.length}`}
                </button>
              )}
            </div>
            <div id="service-options" className={`${styles.options} ${showServices ? '' : styles.collapsed}`}>
              {services.map(service => {
                const active = selected.includes(service);
                return (
                  <button key={service} aria-pressed={active} onClick={() => changeFilter('service', service, true)}>
                    {service}{active && <X aria-hidden="true" size={14} className="shrink-0" />}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <div className={`py-6 sm:py-8 ${allSuppliers.length ? styles.listing : ''}`}>
          {allSuppliers.length > 0 && (
            <aside className={styles.filters}>
              <div className="flex items-center justify-between py-3.5 lg:border-b lg:border-slate-200">
                <h2 className="hidden items-center gap-2 text-base font-bold lg:flex"><SlidersHorizontal size={17} />Filters</h2>
                <button aria-expanded={filtersOpen} aria-controls="category-filters" onClick={() => setFiltersOpen(!filtersOpen)}
                  className="flex flex-1 items-center gap-2 font-semibold lg:hidden">
                  <SlidersHorizontal size={16} />Filters <ChevronDown className={filtersOpen ? 'rotate-180' : ''} size={16} />
                </button>
                {filtered && <button onClick={clear} className={styles.textButton}>Clear all</button>}
              </div>
              <div id="category-filters" className={filtersOpen ? '' : 'hidden lg:block'}>
                <label className="block pb-4 pt-3 text-sm font-bold">
                  Category
                  <select aria-label="Filter sellers by category" title={selectedCategoryName} value={selectedCategoryId} onChange={event => changeSellerCategory(event.target.value)}
                    className="mt-2 block w-full cursor-pointer truncate rounded-md border border-slate-300 bg-white px-2 py-2 text-sm font-normal text-slate-700">
                    <option value="all">All categories</option>
                    {categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select>
                </label>
                {filterList('Country', 'country', countries, country)}
                {filterList('Service', 'service', services, selected)}
                {filterList('Supplier type', 'type', types, type)}
                {(verified || quick || visibleSuppliers.some(s => s.verified || s.quickReply)) && (
                  <fieldset>
                    <legend>Profile</legend>
                    <label>
                      <input type="checkbox" checked={verified} onChange={() => changeFilter('verified', verified ? '' : '1')} />
                      Verified sellers only
                    </label>
                    <label>
                      <input type="checkbox" checked={quick} onChange={() => changeFilter('quick', quick ? '' : '1')} />
                      Responds quickly
                    </label>
                  </fieldset>
                )}
              </div>
            </aside>
          )}
          <section className="min-w-0 scroll-mt-24 outline-none" aria-labelledby="supplier-title" tabIndex={-1} ref={resultsRef}>
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5">
              <h2 id="supplier-title" className="text-xl font-bold tracking-tight sm:text-[22px]">
                {showingAllCategories ? 'Suppliers across all categories' : `Suppliers for ${selectedCategoryName}`}{' '}
                <span className="whitespace-nowrap text-sm font-normal tracking-normal text-slate-600" role="status">
                  ({pageCount > 1 ? `${start + 1}–${start + pageResults.length} of ${results.length}` : `showing ${results.length}`})
                </span>
              </h2>
              {visibleSuppliers.length > 0 && (
                <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto sm:gap-5">
                  <label className="relative min-w-[10.5rem] flex-1 sm:w-52">
                    <Search aria-hidden="true" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input type="search" aria-label="Search suppliers" placeholder="Find suppliers"
                      value={search} onChange={event => { setSearch(event.target.value); setPage(1); }}
                      className="w-full rounded-md border border-slate-300 py-2 pl-9 pr-2 text-sm placeholder:text-slate-500" />
                  </label>
                  <label className="flex items-center gap-1 text-sm text-slate-600">
                    Sort by
                    <select aria-label="Sort by" value={sort} onChange={event => changeFilter('sort', event.target.value)}
                      className="cursor-pointer bg-transparent py-2 font-semibold text-slate-900">
                      <option value="relevance">Relevance</option>
                      <option value="name">Name (A to Z)</option>
                      <option value="established">Oldest first</option>
                    </select>
                  </label>
                </div>
              )}
            </div>
            {fallback && results.length > 0 && (
              <p className="mb-4 text-sm text-slate-600">No suppliers are listed under {category.name} yet. You can still <button onClick={requestCategoryQuote} className={styles.textButton}>request a quote</button>.</p>
            )}
            {selected.filter(service => !services.includes(service)).map(service => (
              <button key={service} onClick={() => changeFilter('service', service, true)}
                className="mb-4 mr-2 inline-flex max-w-full items-center gap-2 rounded-full bg-teal-700 px-4 py-2 text-left text-sm font-medium text-white">
                {service}<X size={14} aria-label="Remove service" className="shrink-0" />
              </button>
            ))}
            {results.length > 0 ? (
              <>
                <div className={styles.rows}>
                  {pageResults.map(supplier => {
                    const supplierCategory: LeadCategory = {
                      id: supplier.categoryId, name: supplier.categoryName, image: '', services: supplier.services,
                    };
                    const service = supplier.services.find(item => selected.some(s => serviceKey(s) === serviceKey(item)));
                    return <SupplierRow key={supplier.id} supplier={supplier} showCategory={showingAllCategories}
                      requestQuote={() => requestQuote(supplierCategory, service ?? supplier.services[0] ?? '')} />;
                  })}
                </div>
                {pageCount > 1 && (
                  <nav aria-label="Supplier pages" className={styles.pagination}>
                    <button disabled={currentPage === 1} onClick={() => changePage(currentPage - 1)}>
                      <ChevronLeft size={16} /> Previous
                    </button>
                    Page {currentPage} of {pageCount}
                    <button disabled={currentPage === pageCount} onClick={() => changePage(currentPage + 1)}>
                      Next <ChevronRight size={16} />
                    </button>
                  </nav>
                )}
              </>
            ) : (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-10 text-center">
                <h3 className="text-lg font-semibold">
                  {visibleSuppliers.length ? 'No suppliers match your filters.' : `No public suppliers are listed for ${selectedCategoryName} yet.`}
                </h3>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-5 text-sm">
                  {(!visibleSuppliers.length || selected.length > 0) && (
                    <button onClick={requestCategoryQuote} className={styles.primary}>Request a quote</button>
                  )}
                  {!visibleSuppliers.length && allSuppliers.length > 0 && (
                    <button onClick={() => changeSellerCategory('all')} className={styles.textButton}>Show all categories</button>
                  )}
                  {filtered && <button onClick={clear} className={styles.textButton}>Clear filters</button>}
                </div>
              </div>
            )}
          </section>
        </div>

        <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-[#eaf7f5] px-5 py-6 sm:px-8 sm:py-7">
          <div>
            <h2 className="text-lg font-bold text-teal-950">Can’t find what you need?</h2>
            <p className="mt-1 text-sm text-slate-700">Share your requirements so suppliers can contact you.</p>
          </div>
          <button onClick={requestCategoryQuote} className={styles.primary}>Post Your Requirement</button>
        </section>
        {related.length > 0 && (
          <section className="py-8 sm:py-10">
            <h2 className="text-lg font-bold">Related categories</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {related.map(item => (
                <Link key={item.id} href={categoryHref(item.id)} prefetch={false}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-4 py-4 text-sm font-semibold transition-colors hover:border-teal-600 hover:text-teal-800">
                  {item.name} <ArrowRight size={16} className="shrink-0 text-teal-700" />
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
      <footer className="bg-[#111e50] py-5 text-[13px] text-blue-100">
        <div className={`${container} flex flex-wrap justify-between gap-3`}>
          <span>© {new Date().getFullYear()} MarineMart. All rights reserved.</span>
          <Link href="/#maritime-categories" className="hover:underline">All maritime categories</Link>
        </div>
      </footer>
    </div>
  );
}
