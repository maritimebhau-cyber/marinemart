import { toCategorySlug, type EditableCategory } from '../component/Home/marineCategories';
import { publicListings } from './adminStore';
import { listedServices, serviceKey } from './sellerServices';

// The short public URL and older seller records refer to the same enquiry category.
export function categoryIdForSlug(slug: string) {
  return slug === 'shipbuilding' || slug === 'shipbuilding-shipyard' ? 'shipbuilding-ship-yard' : slug;
}

// Stable IDs keep recommendations intact when an administrator renames a category.
const groups = [
  ['ship-broking', 'ship-chartering', 'cargo-broking', 'ship-agency-services', 'classification-society-services'],
  ['ship-sale-purchase', 'maritime-finance', 'ship-broking', 'marine-insurance', 'marine-surveying-inspection'],
  ['shipbuilding-ship-yard', 'dry-docking', 'marine-engineering-repair', 'underwater-services', 'marine-surveying-inspection'],
  ['marine-supply', 'material-supply-by-impa-code', 'maritime-equipment', 'navigation-marine-electronics', 'marine-engineering-repair'],
  ['maritime-digital-solutions', 'navigation-marine-electronics', 'maritime-equipment', 'maritime-consultancy', 'ship-management-operations'],
  ['crewing-manpower', 'marine-medical-services', 'maritime-training', 'marine-safety-compliance', 'ship-management-operations'],
  ['maritime-legal-services', 'flag-state-registry', 'marine-insurance', 'classification-society-services', 'maritime-consultancy'],
  ['maritime-security', 'marine-emergency-services', 'marine-safety-compliance', 'marine-environmental-services', 'underwater-services'],
  ['port-terminal-services', 'stevedoring-cargo-handling', 'maritime-logistics-supply-chain', 'warehousing-storage', 'ship-agency-services'],
  ['offshore-oil-gas', 'maritime-infrastructure-construction', 'dredging-coastal-engineering', 'hydrographic-oceanographic-services', 'underwater-services'],
  ['cruise-yacht-tourism-fisheries', 'ship-chartering', 'marine-supply', 'crewing-manpower', 'port-terminal-services'],
  ['exhibitions-conferences', 'maritime-media', 'maritime-publications', 'maritime-research-academia', 'maritime-training'],
];

export function relatedCategories(category: EditableCategory, categories: EditableCategory[]) {
  const ids = category.relatedIds?.length ? category.relatedIds : groups.find(group => group.includes(category.id)) ?? [];
  return ids.flatMap(id => {
    const item = categories.find(other => other.id === id);
    return item && item.id !== category.id ? [{ id, name: item.name }] : [];
  });
}

export async function categorySuppliers(category: Pick<EditableCategory, 'id' | 'name'>) {
  const serviceNames = new Map<string, string>();
  return (await publicListings('sellers')).filter(row => {
    if (row.categoryId) return categoryIdForSlug(row.categoryId) === category.id;
    const label = (row.category || '').trim();
    return label.toLowerCase() === category.name.toLowerCase() || categoryIdForSlug(toCategorySlug(label)) === category.id;
  }).map(row => {
    const services = listedServices(row.listedServices).map(service => {
      const key = serviceKey(service);
      if (!serviceNames.has(key)) serviceNames.set(key, service);
      return serviceNames.get(key)!;
    });
    // Registration details and documents stay private, even for active sellers.
    return {
      id: row.id, name: row.name, type: row.businessType, city: row.city, country: row.country || '',
      services: [...new Set(services)],
      established: row.yearEstablished, verified: row.verified === 'Yes', quickReply: row.quickReply === 'Yes',
      email: row.publicEmail || '', phone: row.publicPhone || '',
    };
  });
}

export type PublicSupplier = Awaited<ReturnType<typeof categorySuppliers>>[number];
