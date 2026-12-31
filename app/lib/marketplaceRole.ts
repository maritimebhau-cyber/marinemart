export type MarketplaceRole = 'buyer' | 'seller';

// Only notify other tabs. The server determines the role from the HttpOnly cookie.
export function sessionChanged() {
  try {
    sessionStorage.removeItem('mm-seller-onboarded');
    localStorage.removeItem('marinemart_marketplace_role');
    localStorage.setItem('mm-session-change', String(Date.now()));
  } catch { /* Browser storage is optional. */ }
}

export function signOutMarketplace() {
  return signOutTo('/');
}

export async function signOutTo(destination: '/' | '/component/seller') {
  const result = await fetch('/api/marketplace/session', { method: 'DELETE' }).catch(() => null);
  if (!result?.ok) {
    window.alert('Unable to sign out. Please try again.');
    return;
  }
  sessionChanged();
  window.location.replace(destination);
}

export function afterSignIn(next: string | null, role: MarketplaceRole) {
  const fallback = role === 'buyer' ? '/dashboard/buyer' : '/sellerdashboard/gstverifyform';
  if (!next || !/^\/(?:categories|component|machine|dashboard|sellerdashboard|seller)(?:[/?]|$)/.test(next)) return fallback;
  const target = new URL(next, window.location.origin);
  if (target.origin !== window.location.origin || target.pathname.startsWith('//')) return fallback;
  return target.pathname + target.search + target.hash;
}
