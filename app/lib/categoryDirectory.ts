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

export async function categoryDirectory(category: CategoryLabel, categories: CategoryLabel[] = [category]) {
  const serviceNames = new Map<string, string>();
  const listings = await publicListings('sellers');
  const suppliers = listings.filter(row => sellerCategory(row, categories)?.id === category.id).map(row => {
    const services = sellerServiceLabels(row, category).map(service => {
      const key = serviceKey(service);
      if (!serviceNames.has(key)) serviceNames.set(key, service);
      return serviceNames.get(key)!;
    });
    // Directory approval is independent of account activation and verification.
    const active = row.status === 'Active';
    return {
      id: row.id, name: row.name, type: publicField(row.businessType),
      city: active ? publicField(row.city) : '', country: publicField(row.country),
      services: [...new Set(services)],
      established: active ? publicField(row.yearEstablished) : '',
      verified: active && row.verified === 'Yes', quickReply: active && row.quickReply === 'Yes',
      email: active ? publicField(row.publicEmail) : '', phone: active ? publicField(row.publicPhone) : '',
    };
  });

  return { suppliers, services: [...serviceNames.values()] };
}

export type PublicSupplier = Awaited<ReturnType<typeof categoryDirectory>>['suppliers'][number];
