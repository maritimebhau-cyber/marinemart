import { toCategorySlug, type EditableCategory } from '../component/Home/marineCategories';
import { readStore } from './adminStore';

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

export function categorySuppliers(category: EditableCategory) {
  return readStore().records.sellers.filter(row => {
    if (row.status !== 'Active') return false;
    if (row.categoryId) return row.categoryId === category.id;
    return row.category.toLowerCase() === category.name.toLowerCase() || toCategorySlug(row.category) === category.id;
  }).map(row => {
    const listed = (row.listedServices || '').split('\n').map(value => value.trim().toLowerCase());
    // Registration details and documents stay private, even for active sellers.
    return {
      id: row.id, name: row.name, type: row.businessType, city: row.city, country: row.country || '',
      services: category.services.filter(service => listed.includes(service.toLowerCase())),
      established: row.yearEstablished, verified: row.verified === 'Yes', quickReply: row.quickReply === 'Yes',
      email: row.publicEmail || '', phone: row.publicPhone || '',
    };
  });
}

export type PublicSupplier = ReturnType<typeof categorySuppliers>[number];
