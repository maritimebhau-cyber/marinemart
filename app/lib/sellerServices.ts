export function serviceKey(value: string) {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

// Manage Seller stores one service per line. Commas can be part of a service name.
export function listedServices(value = '') {
  return value.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
}

export function resolveService(value: string, services: string[]) {
  const key = serviceKey(value);
  if (!key) return '';
  const exact = services.find(service => serviceKey(service) === key);
  if (exact) return exact;

  // Some shared links end mid-word. Only complete an unambiguous prefix.
  const matches = services.filter(service => serviceKey(service).startsWith(key));
  if (matches.length === 1 && /^\w/.test(serviceKey(matches[0]).slice(key.length))) return matches[0];
  // Keep an unavailable service selected so the page never shows unrelated sellers.
  return value.trim();
}
