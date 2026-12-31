export type LeadCategory = { id: string; name: string; services: string[]; image: string; description?: string };
export type SellerProfile = { company: string; email: string; categories: string[] };
export type Lead = { id: string; product: string; categoryId: string; location: string; created: string; saved: boolean };
export type LeadPage = { leads: Lead[]; locations: string[]; total: number; savedCount: number; matched: number };
export type Contact = { email: string; phone: string };
export type BuyerRequirement = {
  id: string;
  product: string;
  details?: Contact & { categoryId: string; location: string; created: string };
};

// Suggestions only. A buyer's explicit category choice always takes precedence.
const words = (text: string) => text.toLowerCase().match(/[a-z0-9]+/g)
  ?.map(word => word.replace(/s$/, ''))
  .filter(word => word.length > 2 && !['the', 'and', 'for', 'marine', 'maritime', 'ship', 'service'].includes(word)) || [];

export function suggestCategory(product: string, categories: LeadCategory[]) {
  const query = new Set(words(product));
  let best = '';
  let high = 0;
  for (const item of categories) {
    const name = new Set(words(item.name));
    const terms = new Set(words(item.services.join(' ')));
    let score = product.trim().toLowerCase() === item.name.toLowerCase() ? 100 : 0;
    for (const term of query) score += name.has(term) ? 3 : terms.has(term) ? 1 : 0;
    if (score > high) {
      best = item.id;
      high = score;
    } else if (score === high) best = '';
  }
  return best;
}
