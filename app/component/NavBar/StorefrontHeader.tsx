'use client';

import { usePathname } from 'next/navigation';
import Navbar from './NavBar';

export default function StorefrontHeader() {
  const path = usePathname();
  if (path === '/admin' || path.startsWith('/admin/') || path === '/component/buyers' ||
      path === '/component/adminlogin' || path === '/component/subadminlogin' || path === '/subadmin' ||
      path.startsWith('/subadmin/') || path === '/superadmin' || path.startsWith('/superadmin/')) return null;
  return <Navbar />;
}
