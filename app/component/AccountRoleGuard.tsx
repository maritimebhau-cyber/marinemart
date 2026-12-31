import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { MarketplaceRole } from '../lib/marketplaceRole';
import { marketCookie, marketplaceSession } from '../lib/marketplaceSession';

export default async function AccountRoleGuard({ role, children }: {
  role: MarketplaceRole;
  children: ReactNode;
}) {
  const session = await marketplaceSession((await cookies()).get(marketCookie)?.value);
  if (!session) redirect('/?signin=login&type=' + role);
  if (session.role !== role) {
    redirect(session.role === 'seller' ? '/sellerdashboard/gstverifyform' : '/component/seller');
  }
  return children;
}
