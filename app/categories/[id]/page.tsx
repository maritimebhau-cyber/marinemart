import { notFound } from 'next/navigation';
import { cache } from 'react';
import { categorySuppliers, relatedCategories } from '../../lib/categoryDirectory';
import { readContent } from '../../lib/maritimeContent';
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
  const { categories } = await directory();
  const category = categories.find(item => item.id === id);
  if (!category) notFound();
  return <CategoryPage key={id} category={category} suppliers={await categorySuppliers(category)}
    related={relatedCategories(category, categories)} />;
}
