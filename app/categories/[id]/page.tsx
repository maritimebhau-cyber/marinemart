import { notFound } from 'next/navigation';
import { cache } from 'react';
import { categoryIdForSlug, categorySuppliers, relatedCategories } from '../../lib/categoryDirectory';
import { readBuyerCatalog } from '../../lib/buyerCatalog';
import { readContent } from '../../lib/maritimeContent';
import { toCategorySlug } from '../../component/Home/marineCategories';
import CategoryPage from './CategoryPage';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };
const categoryForPage = cache(async (slug: string) => {
  const { categories } = await readContent();
  const id = categoryIdForSlug(slug);
  const category = categories.find(item => item.id === id);
  if (!category) notFound();
  return { category, related: relatedCategories(category, categories) };
});

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const { category } = await categoryForPage(id);
  return { title: `${category.name} | MarineMart`, description: category.description };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const { category, related } = await categoryForPage(id);
  const [catalog, suppliers] = await Promise.all([readBuyerCatalog(), categorySuppliers(category)]);
  const products = catalog.products.filter(product => product.categoryId === category.id || toCategorySlug(product.category) === category.id);
  const services = [...new Set(suppliers.flatMap(supplier => supplier.services))];
  return <CategoryPage key={id} category={{ ...category, services }} products={products} suppliers={suppliers} related={related} />;
}
