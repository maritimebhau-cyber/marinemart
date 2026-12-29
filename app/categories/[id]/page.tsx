import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import { categoryHref } from '../../component/Home/marineCategories';
import { categoryDirectory, relatedCategories } from '../../lib/categoryDirectory';
import { readContent } from '../../lib/maritimeContent';
import { categoryIdForSlug, resolveService, serviceKey } from '../../lib/sellerServices';
import CategoryPage from './CategoryPage';

export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
const categoryForPage = cache(async (slug: string) => {
  const { categories } = await readContent();
  const id = categoryIdForSlug(slug);
  const category = categories.find(item => item.id === id);
  if (!category) notFound();
  return { category, categories };
});

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const { category } = await categoryForPage(id);
  return { title: `${category.name} | MarineMart`, description: category.description };
}

export default async function Page({ params, searchParams }: Props) {
  const { id } = await params;
  const { category, categories } = await categoryForPage(id);
  const { sellerCategory, ...filters } = await searchParams;
  const selection = Array.isArray(sellerCategory) ? sellerCategory[0] : sellerCategory;
  const showingAllCategories = selection === 'all';
  // Older directory links changed the seller filter without changing the page category.
  if (selection && !showingAllCategories && selection !== category.id && categories.some(item => item.id === selection)) {
    const query = new URLSearchParams();
    for (const [key, values] of Object.entries(filters)) {
      for (const value of Array.isArray(values) ? values : [values]) {
        if (value) query.append(key, value);
      }
    }
    redirect(categoryHref(selection) + (query.size ? `?${query}` : ''));
  }

  const { services, suppliers, hasListings } = await categoryDirectory(category, categories, showingAllCategories);
  const categoryServices = new Map(category.services.map(name => [serviceKey(name), name]));
  for (const name of services) {
    if (!categoryServices.has(serviceKey(name))) categoryServices.set(serviceKey(name), name);
  }
  // Complete a truncated homepage link for the quote without adding it to seller offerings.
  const { service } = filters;
  const linked = Array.isArray(service) ? service[0] : service;
  const linkedService = linked && !showingAllCategories ? resolveService(linked, category.services) : '';
  return <CategoryPage key={showingAllCategories ? 'all' : id}
    category={{ id: category.id, name: category.name, image: '', description: category.description,
      services: showingAllCategories ? services.sort() : [...categoryServices.values()] }}
    suppliers={suppliers} hasListings={hasListings} showingAllCategories={showingAllCategories}
    categories={categories.map(({ id: categoryId, name }) => ({ id: categoryId, name }))}
    linkedService={linkedService}
    related={relatedCategories(category, categories)} />;
}
