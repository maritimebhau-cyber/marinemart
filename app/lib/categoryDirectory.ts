import type { EditableCategory } from '../component/Home/marineCategories';
import { publicListings } from './adminStore';
import { publicField, sellerCategory, sellerServiceLabels, serviceKey } from './sellerServices';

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

type CategoryLabel = Pick<EditableCategory, 'id' | 'name'>;

export type PublicSupplier = {
  id: string;
  name: string;
  type: string;
  city: string;
  country: string;
  services: string[];
  established: string;
  verified: boolean;
  quickReply: boolean;
  email: string;
  phone: string;
};

export type PublicDirectorySupplier = PublicSupplier & {
  categoryId: string;
  categoryName: string;
};

type CategoryDirectory = { suppliers: PublicSupplier[]; services: string[] };

export function categoryDirectory(category: CategoryLabel, categories?: CategoryLabel[], includeAll?: false): Promise<CategoryDirectory>;
export function categoryDirectory(category: CategoryLabel, categories: CategoryLabel[], includeAll: true): Promise<CategoryDirectory & { allSuppliers: PublicDirectorySupplier[] }>;
export async function categoryDirectory(category: CategoryLabel, categories: CategoryLabel[] = [category], includeAll = false) {
  const listings = await publicListings('sellers');
  // Use one spelling for a service across the filter and every listing in its category.
  const labelsByCategory = new Map<string, Map<string, string>>();
  const allSuppliers = listings.flatMap(row => {
    const sellerCat = sellerCategory(row, categories);
    if (!sellerCat) return [];
    const labels = labelsByCategory.get(sellerCat.id) ?? new Map<string, string>();
    labelsByCategory.set(sellerCat.id, labels);
    const services = sellerServiceLabels(row, sellerCat).map(service => {
      const key = serviceKey(service);
      const label = labels.get(key) ?? service;
      labels.set(key, label);
      return label;
    });
    // Pending accounts only expose basic company details.
    const active = row.status === 'Active';
    return [{
      id: row.id, name: row.name, type: publicField(row.businessType),
      city: active ? publicField(row.city) : '', country: publicField(row.country),
      services: [...new Set(services)],
      established: active ? publicField(row.yearEstablished) : '',
      verified: active && row.verified === 'Yes', quickReply: active && row.quickReply === 'Yes',
      email: active ? publicField(row.publicEmail) : '', phone: active ? publicField(row.publicPhone) : '',
      categoryId: sellerCat.id, categoryName: sellerCat.name,
    }];
  });

  const suppliers = allSuppliers.filter(supplier => supplier.categoryId === category.id);
  const services = Array.from(labelsByCategory.get(category.id)?.values() ?? []);
  const publicSuppliers = suppliers.map(supplier => ({
    id: supplier.id, name: supplier.name, type: supplier.type, city: supplier.city, country: supplier.country,
    services: supplier.services, established: supplier.established, verified: supplier.verified,
    quickReply: supplier.quickReply, email: supplier.email, phone: supplier.phone,
  }));
  return includeAll
    ? { suppliers: publicSuppliers, services, allSuppliers }
    : { suppliers: publicSuppliers, services };
}
