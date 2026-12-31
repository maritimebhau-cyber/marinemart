'use client';

import { usePathname } from 'next/navigation';
import Navbar from './NavBar';
import type { MarketplaceRole } from '../../lib/marketplaceRole';
import { useEffect } from 'react';

export default function StorefrontHeader({ role, name, verified }: {
  role: MarketplaceRole | null; name?: string; verified?: boolean;
}) {
  const path = usePathname();
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === 'mm-session-change') window.location.reload();
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, []);
  if (path === '/verify' || path === '/admin' || path.startsWith('/admin/') || path === '/component/buyers' ||
      path === '/component/adminlogin' || path === '/component/subadminlogin' || path === '/subadmin' ||
      path.startsWith('/subadmin/') || path === '/superadmin' || path.startsWith('/superadmin/')) return null;
  return <Navbar accountRole={role} name={name} verified={verified} />;
}
