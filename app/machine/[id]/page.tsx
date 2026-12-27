import { notFound, redirect } from 'next/navigation';
import { categoryHref, toCategorySlug } from '../../component/Home/marineCategories';
import { readContent } from '../../lib/maritimeContent';

export const dynamic = 'force-dynamic';

// Preserve bookmarks to service links from the previous homepage.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { categories } = await readContent();
  for (const category of categories) {
    const service = category.services.slice(3).find(name => toCategorySlug(name) === id);
    if (service) redirect(categoryHref(category.id, service));
  }
  if (categories.some(category => category.id === id)) redirect(categoryHref(id));
  notFound();
}
