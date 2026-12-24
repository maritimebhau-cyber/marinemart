import { readBuyerCatalog } from '../../lib/buyerCatalog';
import BuyerDashboard from './BuyerDashboard';

export const dynamic = 'force-dynamic';

export default async function BuyerPage({ searchParams }: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const { q, category } = await searchParams;
  return (
    <BuyerDashboard
      catalog={await readBuyerCatalog()}
      initialQuery={typeof q === 'string' ? q : undefined}
      initialCategory={typeof category === 'string' ? category : undefined}
    />
  );
}
