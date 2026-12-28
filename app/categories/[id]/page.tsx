import { notFound } from 'next/navigation';
import { cache } from 'react';
import { categoryDirectory, categoryIdForSlug, relatedCategories } from '../../lib/categoryDirectory';
import { readBuyerCatalog } from '../../lib/buyerCatalog';
import { toCategorySlug } from '../../component/Home/marineCategories';
import { resolveService } from '../../lib/sellerServices';
import CategoryPage from './CategoryPage';

export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ service?: string | string[] }>;
};
const categoryForPage = cache(async (slug: string) => {
  const { categories, products } = await readBuyerCatalog();
  const id = categoryIdForSlug(slug);
  const category = categories.find(item => item.id === id);
  if (!category) notFound();
  return { category, categories, products };
});

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const { category } = await categoryForPage(id);
  return { title: `${category.name} | MarineMart`, description: category.description };
}

export default async function Page({ params, searchParams }: Props) {
  const { id } = await params;
  const { category, categories, products } = await categoryForPage(id);
  const { suppliers, services, alternatives } = await categoryDirectory(category, categories);
  // Complete a truncated homepage link for the quote without adding it to seller offerings.
  const { service } = await searchParams;
  const linked = Array.isArray(service) ? service[0] : service;
  const linkedService = linked ? resolveService(linked, category.services) : '';
  const listings = products.filter(product => product.categoryId === category.id || toCategorySlug(product.category) === category.id);
  return <CategoryPage key={id} category={{ id: category.id, name: category.name, image: '', services }}
    products={listings} suppliers={suppliers} linkedService={linkedService} alternatives={alternatives}
    related={relatedCategories(category, categories)} />;
}
