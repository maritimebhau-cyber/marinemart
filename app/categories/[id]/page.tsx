import { notFound } from 'next/navigation';
import { cache } from 'react';
import { categorySuppliers, relatedCategories } from '../../lib/categoryDirectory';
import { readBuyerCatalog } from '../../lib/buyerCatalog';
import { readContent } from '../../lib/maritimeContent';
import { toCategorySlug } from '../../component/Home/marineCategories';
import CategoryPage from './CategoryPage';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };
const directory = cache(readContent);

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const category = (await directory()).categories.find(item => item.id === id);
  if (!category) notFound();
  return { title: `${category.name} | MarineMart`, description: category.description };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const content = await directory();
  const category = content.categories.find(item => item.id === id);
  if (!category) notFound();
  const [catalog, suppliers] = await Promise.all([readBuyerCatalog(), categorySuppliers(category)]);
  const products = catalog.products.filter(product => product.categoryId === category.id || toCategorySlug(product.category) === category.id);
  return <CategoryPage key={id} category={category} content={content} products={products} suppliers={suppliers}
    related={relatedCategories(category, content.categories)} />;
}
