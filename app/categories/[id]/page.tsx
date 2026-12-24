import { notFound } from 'next/navigation';
import { categorySuppliers, relatedCategories } from '../../lib/categoryDirectory';
import { readContent } from '../../lib/maritimeContent';
import CategoryPage from './CategoryPage';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const category = readContent().categories.find(item => item.id === id);
  if (!category) notFound();
  return { title: `${category.name} | MarineMart`, description: category.description };
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const { categories } = readContent();
  const category = categories.find(item => item.id === id);
  if (!category) notFound();
  return <CategoryPage key={id} category={category} suppliers={await categorySuppliers(category)}
    related={relatedCategories(category, categories)} />;
}
