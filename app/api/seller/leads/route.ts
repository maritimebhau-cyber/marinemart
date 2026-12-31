import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { currentSeller, failed, json, payload, throttle } from '../../../lib/sellerSession';
import { db, LeadError } from '../../../lib/leadStorage';
import { marketCookie, marketplaceSession } from '../../../lib/marketplaceSession';
import { getBlobLeadContact, listBlobLeads, setBlobLeadSaved, usesBuyLeadsBlob } from '../../../lib/buyLeadsBlob';

const filters = z.object({
  tab: z.enum(['relevant', 'recent', 'saved']).default('relevant'),
  category: z.string().max(160).default(''),
  location: z.string().max(100).default(''),
  q: z.string().trim().max(160).default(''),
  order: z.enum(['newest', 'oldest']).default('newest'),
  page: z.coerce.number().int().min(1).max(100000).default(1),
});

// A separate Buy Leads cookie must never grant a buyer access to the seller feed.
async function leadSeller(request: NextRequest) {
  const account = await marketplaceSession(request.cookies.get(marketCookie)?.value);
  if (!account) throw new LeadError('Sign in to continue.', 401);
  if (account.role !== 'seller') throw new LeadError('A seller account is required.', 403);
  return currentSeller(request);
}

export async function GET(request: NextRequest) {
  try {
    const seller = await leadSeller(request);
    const { tab, category, location, q, order, page } = filters.parse(Object.fromEntries(request.nextUrl.searchParams));
    if (usesBuyLeadsBlob()) {
      return json(await listBlobLeads({ sellerId: seller.id, categories: seller.categories, tab, category, location, q, order, page }));
    }
    const direction = order === 'oldest' ? 'ASC' : 'DESC';
    // The same category restriction applies to every tab, filter, count and page.
    const result = await db().query(`
      WITH matches AS (
        SELECT e.id, e.product, e.category_id AS "categoryId", e.location, e.created_at AS created,
               (b.enquiry_id IS NOT NULL) AS saved
        FROM mm_enquiries e
        LEFT JOIN mm_saved_leads b ON b.seller_id = $1 AND b.enquiry_id = e.id
        WHERE e.category_id = ANY($2::text[])
      ), filtered AS (
        SELECT * FROM matches
        WHERE ($3 = '' OR "categoryId" = $3) AND ($4 = '' OR location = $4)
          AND ($5 = '' OR strpos(lower(product), lower($5)) > 0)
          AND ($6 <> 'saved' OR saved)
          AND ($6 <> 'recent' OR created >= now() - interval '7 days')
      )
      SELECT (SELECT count(*)::int FROM matches) AS matched,
             (SELECT count(*)::int FROM matches WHERE saved) AS "savedCount",
             ARRAY(SELECT DISTINCT location FROM matches WHERE location <> '' ORDER BY location) AS locations,
             (SELECT count(*)::int FROM filtered) AS total,
             COALESCE((SELECT json_agg(t) FROM (
               SELECT * FROM filtered ORDER BY created ${direction}, id LIMIT 12 OFFSET $7
             ) t), '[]'::json) AS leads
    `, [seller.id, seller.categories, category, location, q, tab, (page - 1) * 12]);
    return json(result.rows[0]);
  } catch (error) { return failed(error); }
}

const operation = z.object({ id: z.uuid(), action: z.enum(['contact', 'save', 'unsave']) });

export async function POST(request: NextRequest) {
  try {
    throttle(request, 'lead-action', 60);
    const { id, action } = operation.parse(await payload(request));
    const seller = await leadSeller(request);
    if (usesBuyLeadsBlob()) {
      if (action === 'contact') return json(await getBlobLeadContact({ id, categories: seller.categories }));
      await setBlobLeadSaved({ sellerId: seller.id, enquiryId: id, saved: action === 'save' });
      return json({ saved: action === 'save' });
    }
    const result = await db().query(
      'SELECT email, phone FROM mm_enquiries WHERE id = $1 AND category_id = ANY($2::text[])',
      [id, seller.categories],
    );
    if (!result.rows[0]) throw new LeadError('This enquiry is unavailable.', 404);
    if (action === 'contact') return json(result.rows[0]);
    await db().query(action === 'save'
      ? 'INSERT INTO mm_saved_leads (seller_id, enquiry_id) VALUES ($1,$2) ON CONFLICT DO NOTHING'
      : 'DELETE FROM mm_saved_leads WHERE seller_id = $1 AND enquiry_id = $2', [seller.id, id]);
    return json({ saved: action === 'save' });
  } catch (error) { return failed(error); }
}
