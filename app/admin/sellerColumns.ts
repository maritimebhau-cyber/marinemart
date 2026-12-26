import { directory, type Field, type Section } from './model';

// Keep spreadsheet labels separate from application keys, credentials and document paths.
const prefix = 'custom:';
export const normalizeHeading = (label: string) => label.toLowerCase().replace(/[\s._-]+/g, '');
const reserved = new Set([
  'id', 'status', 'categoryId', 'password', 'passwords', 'passwordHash', 'prototype', '__proto__', 'constructor',
  ...directory.sellers.fields.filter(field => field.type === 'file').flatMap(field => [field.key, field.label]),
].map(normalizeHeading));
const builtIn = new Set(directory.sellers.fields.filter(field => field.type !== 'file').map(field => field.key));

export function customKey(label: string) {
  const name = label.trim().replace(/\s+/g, ' ');
  const normalized = normalizeHeading(name);
  return normalized && !reserved.has(normalized) ? prefix + name : '';
}

export function isCustomKey(key: string) {
  return key.startsWith(prefix) && customKey(key.slice(prefix.length)) === key;
}

export function mergeSellerColumns(existing: string[] = [], incoming: string[]) {
  const keys = new Set(existing);
  for (const key of incoming) {
    if (builtIn.has(key) || isCustomKey(key)) keys.add(key);
  }
  return [...keys];
}

export function customFields(sellerColumns: string[]): Field[] {
  return sellerColumns.filter(isCustomKey).map(key => ({
    key, label: key.slice(prefix.length), type: 'textarea',
  }));
}

export function recordFields(section: Section, sellerColumns: string[] = []): Field[] {
  const fields = directory[section].fields;
  return section === 'sellers' ? fields.concat(customFields(sellerColumns)) : fields;
}
