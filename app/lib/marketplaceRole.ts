export type MarketplaceRole = 'buyer' | 'seller';

const roleStorageKey = 'marinemart_marketplace_role';
export const marketplaceRoleChangeEvent = 'marinemart:marketplace-role-change';

export function getMarketplaceRole(): MarketplaceRole | null {
  if (typeof window === 'undefined') return null;

  const role = window.localStorage.getItem(roleStorageKey);
  return role === 'buyer' || role === 'seller' ? role : null;
}

export function setMarketplaceRole(role: MarketplaceRole): void {
  window.localStorage.setItem(roleStorageKey, role);
  window.dispatchEvent(new Event(marketplaceRoleChangeEvent));
}

export function clearMarketplaceRole(): void {
  window.localStorage.removeItem(roleStorageKey);
  window.dispatchEvent(new Event(marketplaceRoleChangeEvent));
}
