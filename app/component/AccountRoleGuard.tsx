'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  getMarketplaceRole,
  marketplaceRoleChangeEvent,
  type MarketplaceRole,
} from '../lib/marketplaceRole';

export default function AccountRoleGuard({
  role,
  children,
  allowSellerRegistration = false,
}: {
  role: MarketplaceRole;
  children: ReactNode;
  allowSellerRegistration?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [isAllowed, setIsAllowed] = useState(false);

  useEffect(() => {
    const checkRole = () => {
      const currentRole = getMarketplaceRole();
      const canRegisterAsSeller =
        role === 'seller' &&
        allowSellerRegistration &&
        pathname === '/sellerdashboard/gstverifyform' &&
        currentRole === null;

      if (currentRole === role || canRegisterAsSeller) {
        setIsAllowed(true);
        return;
      }

      setIsAllowed(false);
      if (currentRole === 'buyer') {
        router.replace('/dashboard/buyer');
      } else if (currentRole === 'seller') {
        router.replace('/sellerdashboard/gstverifyform');
      } else {
        router.replace(`/join?type=${role}`);
      }
    };

    checkRole();
    window.addEventListener(marketplaceRoleChangeEvent, checkRole);
    window.addEventListener('storage', checkRole);
    return () => {
      window.removeEventListener(marketplaceRoleChangeEvent, checkRole);
      window.removeEventListener('storage', checkRole);
    };
  }, [allowSellerRegistration, pathname, role, router]);

  if (!isAllowed) return null;
  return children;
}
