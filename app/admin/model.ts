export const sections = ['buyers', 'sellers', 'products', 'orders', 'leads', 'admins', 'subadmins'] as const;
export type Section = typeof sections[number];
export const subadminScopes = ['catalog', 'verification', 'moderation', 'finance', 'content'] as const;
export type SubadminScope = typeof subadminScopes[number];
export const subadminScopeInfo: Record<SubadminScope, { label: string; description: string }> = {
  catalog: { label: 'Catalog moderation', description: 'Review and approve product listings.' },
  verification: { label: 'Seller verification', description: 'Review seller profiles and verification documents.' },
  moderation: { label: 'Lead moderation', description: 'Review, update and remove buyer leads.' },
  finance: { label: 'Finance', description: 'View order records and financial totals.' },
  content: { label: 'Maritime categories', description: 'Edit category names, services and media.' },
};
export type Row = Record<string, string> & { id: string; name: string; status: string };
export type Records = Record<Section, Row[]>;
export type Field = {
  key: string;
  label: string;
  type?: 'email' | 'tel' | 'number' | 'textarea' | 'file' | 'date';
  required?: boolean;
  choices?: string[];
};
export type SectionInfo = {
  title: string;
  singular: string;
  url: string;
  subtitle: string;
  statuses: string[];
  fields: Field[];
  secondary: string;
  columns: string[];
};

const name: Field = { key: 'name', label: 'Full name', required: true };
const email: Field = { key: 'email', label: 'Email address', type: 'email', required: true };
const phone: Field = { key: 'phone', label: 'Phone number', type: 'tel', required: true };
const notes: Field = { key: 'notes', label: 'Internal notes', type: 'textarea' };
const teamFields: Field[] = [
  name, email, phone, { key: 'role', label: 'Job title' }, { key: 'designation', label: 'Department' },
];
const team = {
  statuses: ['Active', 'Inactive'], secondary: 'email', columns: ['phone', 'role', 'designation'],
  fields: teamFields,
};

export const directory: Record<Section, SectionInfo> = {
  admins: {
    ...team, title: 'Admins', singular: 'admin', url: '/admin/manageadmin',
    subtitle: 'Manage staff with access to the full admin panel.',
  },
  subadmins: {
    ...team, columns: ['phone', 'role', 'designation', 'permissions'], title: 'Sub-admins', singular: 'sub-admin', url: '/admin/managesubadmin',
    subtitle: 'Manage staff who work with buyers, sellers, products and leads.',
  },
  buyers: {
    title: 'Buyers', singular: 'buyer', url: '/admin/managebuyer',
    subtitle: 'Review buyer enquiries, contact details and flagged profiles.',
    statuses: ['Active', 'Flagged', 'Blocked'], secondary: 'email', columns: ['location', 'enquiries', 'spamScore'],
    fields: [
      name, email, phone, { key: 'location', label: 'Location' },
      { key: 'enquiries', label: 'Enquiries', type: 'number' },
      { key: 'spamScore', label: 'Spam score', type: 'number' }, notes,
    ],
  },
  sellers: {
    title: 'Sellers', singular: 'seller', url: '/admin/manageseller',
    subtitle: 'Register businesses and review their contact details and documents.',
    statuses: ['Pending', 'Active', 'Blocked'], secondary: 'category', columns: ['contact', 'city', 'phone'],
    fields: [
      { key: 'name', label: 'Company name', required: true },
      { key: 'businessType', label: 'Business type', choices: ['Manufacturer', 'Distributor', 'Wholesaler', 'Retailer', 'Exporter', 'Service provider', 'Ship broker', 'Consultant', 'Agent'], required: true },
      { key: 'category', label: 'Product or service category', required: true },
      { key: 'listedServices', label: 'Services on the category page', type: 'textarea' },
      { key: 'country', label: 'Country' },
      { key: 'publicPhone', label: 'Public business phone', type: 'tel' },
      { key: 'publicEmail', label: 'Public business email', type: 'email' },
      { key: 'verified', label: 'Verified seller', choices: ['Yes', 'No'] },
      { key: 'quickReply', label: 'Responds quickly', choices: ['Yes', 'No'] },
      { key: 'registrationNumber', label: 'Registration number' },
      { key: 'gstin', label: 'GSTIN', required: true },
      { key: 'yearEstablished', label: 'Year established', type: 'number' },
      { key: 'contact', label: 'Contact person', required: true },
      { key: 'designation', label: 'Designation', required: true },
      email, phone, { key: 'alternateContact', label: 'Alternate phone', type: 'tel' },
      { key: 'state', label: 'State or territory', required: true },
      { key: 'city', label: 'City', required: true }, { key: 'pincode', label: 'Postal code', required: true },
      { key: 'address', label: 'Registered address', type: 'textarea', required: true },
      { key: 'gstinCertificate', label: 'GSTIN certificate', type: 'file', required: true },
      { key: 'panCard', label: 'Business PAN card', type: 'file', required: true },
      { key: 'shopCertificate', label: 'Shop certificate', type: 'file' }, notes,
    ],
  },
  products: {
    title: 'Products', singular: 'product', url: '/admin/product',
    subtitle: 'Manage product details, inventory and listing status.',
    statuses: ['Pending', 'Active', 'Inactive'], secondary: 'subCategory', columns: ['category', 'price', 'stock'],
    fields: [
      { key: 'name', label: 'Product name', required: true },
      { key: 'category', label: 'Category', required: true },
      { key: 'subCategory', label: 'Sub-category', required: true },
      { key: 'minOrder', label: 'Min order', required: true },
      { key: 'price', label: 'Price' }, { key: 'stock', label: 'Stock', type: 'number' },
      { key: 'uploadedBy', label: 'Uploaded by' }, { key: 'date', label: 'Date', type: 'date' },
      { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'image', label: 'Product image', type: 'file' },
    ],
  },
  leads: {
    title: 'Leads', singular: 'lead', url: '/admin/lead',
    subtitle: 'Track enquiries from first contact through to a closed deal.',
    statuses: ['New', 'Contacted', 'In Progress', 'Closed', 'Lost'], secondary: 'email',
    columns: ['product', 'phone', 'dateTime'],
    fields: [
      { ...name, label: 'Buyer name' }, { key: 'product', label: 'Product or service', required: true },
      { ...email, required: false }, { ...phone, required: false }, { key: 'category', label: 'Category' },
      { key: 'dateTime', label: 'Received' }, { key: 'requirement', label: 'Requirement', type: 'textarea' }, notes,
    ],
  },
  orders: {
    title: 'Orders', singular: 'order', url: '/admin/orders',
    subtitle: 'Track order values and fulfilment. Only completed orders count toward revenue.',
    statuses: ['Processing', 'Shipped', 'Completed', 'Cancelled'], secondary: 'product',
    columns: ['reference', 'date', 'amount'],
    fields: [
      { ...name, label: 'Customer' }, { key: 'reference', label: 'Order number', required: true },
      { key: 'product', label: 'Product or service' }, { key: 'date', label: 'Date', type: 'date', required: true },
      { key: 'amount', label: 'Amount (USD)', required: true }, notes,
    ],
  },
};

export const defaults = {
  pageSize: '10', compact: false, sessionMinutes: 480, minPassword: 10,
  requireNumbers: true, requireUppercase: true, requireSpecial: false,
  notifyLeads: true, notifySellers: true, notifyProducts: true, notifyBuyers: true,
};
export type Preferences = typeof defaults;
export type AdminData = {
  revision: string;
  records: Records;
  buyerColumns?: string[];
  sellerColumns?: string[];
  settings: Preferences;
  activity: { at: string; action: string; section: Section | 'settings'; actor?: string }[];
  categories: { id: string; name: string; image: string; mediaType: string; services: string[] }[];
  user: { id: string; name: string; role: 'superadmin' | 'admin' | 'subadmin'; local: boolean; permissions: SubadminScope[] };
  sample: boolean;
  backups: { id: string; at: string; size: number }[];
};

export const hasFullAccess = (role: AdminData['user']['role']) => role === 'superadmin' || role === 'admin';
export const isSuperAdmin = (role: AdminData['user']['role']) => role === 'superadmin';
const sectionScope: Partial<Record<Section, SubadminScope>> = {
  products: 'catalog', sellers: 'verification', leads: 'moderation', orders: 'finance',
};
export function canAccessSection(user: AdminData['user'], section: Section) {
  if (user.role === 'superadmin') return true;
  if (user.role === 'admin') return section !== 'admins';
  const scope = sectionScope[section];
  return Boolean(scope && user.permissions.includes(scope));
}
export function canAccessUrl(user: AdminData['user'], url: string) {
  if (url === '/admin') return true;
  if (url === '/admin/setting') return user.role !== 'subadmin';
  if (url === '/admin/maritime-categories') return user.role !== 'subadmin' || user.permissions.includes('content');
  if (url === directory.admins.url) return isSuperAdmin(user.role);
  if (url === directory.subadmins.url) return user.role !== 'subadmin';
  const section = sections.find(key => directory[key].url === url);
  return section ? canAccessSection(user, section) : false;
}
export function sectionForScope(scope: SubadminScope): Section | undefined {
  return (Object.entries(sectionScope).find(([, value]) => value === scope)?.[0]) as Section | undefined;
}
export function hasScope(user: AdminData['user'], scope: SubadminScope) {
  return user.role !== 'subadmin' || user.permissions.includes(scope);
}
export const isTeam = (section: Section) => section === 'admins' || section === 'subadmins';
// Keep missing names blank in the editor and exports, while making partial imports identifiable.
export const recordName = (row: Row) => row.name || row.contact || row.email || row.phone || row.reference || row.product ||
  Object.entries(row).find(([key, value]) => key.startsWith('custom:') && value)?.[1] || 'Unnamed record';
export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
export const isRestricted = (url: string) => ['/admin/setting', directory.admins.url].includes(url);
