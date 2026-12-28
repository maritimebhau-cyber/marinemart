import { directory, type AdminData, type Field, type Section } from './model';

export function columnProperty(section: Section) {
  if (section === 'buyers') return 'buyerColumns';
  if (section === 'sellers') return 'sellerColumns';
}

export function savedColumns(data: Pick<AdminData, 'buyerColumns' | 'sellerColumns'>, section: Section) {
  const property = columnProperty(section);
  return property ? data[property] ?? [] : [];
}

// Keep spreadsheet labels separate from application keys, credentials and document paths.
const prefix = 'custom:';
export const normalizeHeading = (label: string) => label.toLowerCase().replace(/[\s._-]+/g, '');
const reserved = new Set([
  'status', 'categoryId', 'directoryListed', 'password', 'passwords', 'passwordHash', 'prototype', '__proto__', 'constructor',
  ...directory.sellers.fields.filter(field => field.type === 'file').flatMap(field => [field.key, field.label]),
].map(normalizeHeading));
export function customKey(section: Section, label: string) {
  const name = label.trim().replace(/\s+/g, ' ');
  const normalized = normalizeHeading(name);
  // A buyer sheet's ID is ordinary text. The database ID is always generated on the server.
  if (normalized === 'id' && section !== 'buyers') return '';
  return normalized && !reserved.has(normalized) ? prefix + name : '';
}

export function isCustomKey(key: string) {
  return key.startsWith(prefix);
}

export function mergeColumns(section: Section, existing: string[] = [], incoming: string[]) {
  if (!columnProperty(section)) return [];
  const builtIn = new Set(directory[section].fields.filter(field => field.type !== 'file').map(field => field.key));
  const keys = new Set(existing);
  for (const key of incoming) {
    if (builtIn.has(key) || (isCustomKey(key) && customKey(section, key.slice(prefix.length)) === key)) keys.add(key);
  }
  return [...keys];
}

export function customFields(keys: string[]): Field[] {
  return keys.filter(isCustomKey).map(key => ({
    key, label: key.slice(prefix.length), type: 'textarea',
  }));
}

export function recordFields(section: Section, keys: string[] = []): Field[] {
  const fields = directory[section].fields;
  return columnProperty(section) ? fields.concat(customFields(keys)) : fields;
}
