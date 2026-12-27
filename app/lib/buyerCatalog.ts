import { toCategorySlug } from '../component/Home/marineCategories';
import { publicListings } from './adminStore';
import { readContent } from './maritimeContent';

const normalize = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');

export async function readBuyerCatalog() {
  const categories = [...(await readContent()).categories];
  const byName = new Map(categories.map(category => [normalize(category.name), category]));
  const byId = new Map(categories.map(category => [category.id, category]));

  // Products store a category label. The original slug still identifies a renamed category.
  const products = (await publicListings('products'))
    .map(row => {
      const label = normalize(row.category);
      let category = byName.get(label) ?? (row.categoryId && byId.get(row.categoryId)) ?? byId.get(toCategorySlug(label));
      if (!category) {
        // Admins can also enter a category outside the homepage directory.
        category = { id: 'product:' + label, name: row.category, services: [], image: '', mediaType: 'image' };
        byName.set(label, category);
        categories.push(category);
      }

      // Only send public listing fields to the buyer.
      return {
        id: row.id,
        name: row.name,
        categoryId: category.id,
        category: category.name,
        subCategory: row.subCategory,
        description: row.description,
        price: row.price,
        minOrder: row.minOrder,
        image: row.image ? '/api/product-images/' + row.image : category.image,
      };
    });

  return { categories, products };
}

export type BuyerCatalog = Awaited<ReturnType<typeof readBuyerCatalog>>;
