import { toCategorySlug, type EditableCategory } from '../component/Home/marineCategories';

type CategoryLabel = Pick<EditableCategory, 'id' | 'name'>;

export const sellerListingFields = ['name', 'businessType', 'category', 'country', 'listedServices'];

export function categoryIdForSlug(slug: string) {
  return slug === 'shipbuilding' || slug === 'shipbuilding-shipyard' ? 'shipbuilding-ship-yard' : slug;
}

// Keep the saved ID across renames. Imports can use a label or an older URL slug.
export function sellerCategory<T extends CategoryLabel>(row: Record<string, string>, categories: T[]) {
  const slug = categoryIdForSlug(row.categoryId || toCategorySlug(row.category || ''));
  const saved = categories.find(item => item.id === slug);
  if (saved || !slug) return saved;
  const key = (value: string) => toCategorySlug(value).replace(/-and-/g, '-');
  return categories.find(item => key(item.id) === key(slug) || key(item.name) === key(slug));
}

export function isPublicSeller(row: Record<string, string>) {
  // Imported sellers are pending until account verification. Only an explicit hide
  // should keep an otherwise eligible pending company out of its category.
  return !row.deletedAt && Boolean(row.name?.trim()) &&
    (row.status === 'Active' || (row.status === 'Pending' && row.directoryListed !== 'No'));
}

export function serviceKey(value: string) {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

// Manage Seller stores one service per line. Commas can be part of a service name.
export function listedServices(value = '') {
  return value.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
}

export function publicField(value = '') {
  const text = value.trim();
  return /^(?:n\/?a|not available|none|null|[-–—])$/i.test(text) ? '' : text;
}

// Some imports repeat the category in the service column.
export function sellerServiceLabels(row: Record<string, string>, category: CategoryLabel) {
  return listedServices(row.listedServices).filter(service =>
    publicField(service) && !sellerCategory({ category: service }, [category]));
}

export function resolveService(value: string, services: string[]) {
  const key = serviceKey(value);
  if (!key) return '';
  const exact = services.find(service => serviceKey(service) === key);
  if (exact) return exact;

  // Some shared links end mid-word. Only complete an unambiguous prefix.
  const matches = [...new Set(services.filter(service => serviceKey(service).startsWith(key)))];
  if (matches.length === 1 && /^\w/.test(serviceKey(matches[0]).slice(key.length))) return matches[0];
  // Keep an unavailable request in the quote form and let the visitor clear it.
  return value.trim();
}

export function matchSupplierServices<T extends { services: string[] }>(suppliers: T[], selected: string[]) {
  if (!selected.length) return suppliers;
  const keys = new Set(selected.map(serviceKey));
  return suppliers.filter(seller => seller.services.some(service => keys.has(serviceKey(service))));
}
