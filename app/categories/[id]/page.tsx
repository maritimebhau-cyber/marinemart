import { notFound } from 'next/navigation';
import { cache } from 'react';
import { categoryDirectory, relatedCategories } from '../../lib/categoryDirectory';
import { readContent } from '../../lib/maritimeContent';
import { categoryIdForSlug, resolveService, serviceKey } from '../../lib/sellerServices';
import CategoryPage from './CategoryPage';

export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ service?: string | string[] }>;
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
  const { services, allSuppliers } = await categoryDirectory(category, categories, true);
  const categoryServices = new Map(category.services.map(name => [serviceKey(name), name]));
  for (const name of services) {
    if (!categoryServices.has(serviceKey(name))) categoryServices.set(serviceKey(name), name);
  }
  // Complete a truncated homepage link for the quote without adding it to seller offerings.
  const { service } = await searchParams;
  const linked = Array.isArray(service) ? service[0] : service;
  const linkedService = linked ? resolveService(linked, category.services) : '';
  return <CategoryPage key={id} category={{ id: category.id, name: category.name, image: '', services: [...categoryServices.values()], description: category.description }}
    allSuppliers={allSuppliers} categories={categories.map(({ id: categoryId, name }) => ({ id: categoryId, name }))}
    linkedService={linkedService}
    related={relatedCategories(category, categories)} />;
}
