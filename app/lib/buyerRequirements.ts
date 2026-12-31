import { buyerBlobRequirements, usesBuyLeadsBlob } from './buyLeadsBlob';
import { db, LeadError } from './leadStorage';
import type { BuyerRequirement } from './leadTypes';
import { marketplaceSession } from './marketplaceSession';

const pageSize = 12;

async function databaseRequirements(buyerId: string, offset: number) {
  const { rows } = await db().query<BuyerRequirement>(
    'SELECT id, product FROM mm_enquiries ORDER BY created_at DESC, id LIMIT $1 OFFSET $2',
    [pageSize + 1, offset],
  );
  if (!rows.length) return rows;

  try {
    const paid = await db().query<{ id: string } & NonNullable<BuyerRequirement['details']>>(`
      SELECT e.id, e.category_id AS "categoryId", e.location, e.created_at AS created, e.email, e.phone
      FROM mm_enquiries e
      WHERE e.id = ANY($1::uuid[]) AND EXISTS (
        SELECT 1 FROM mm_requirement_payments p
        WHERE p.buyer_id = $2 AND p.enquiry_id = e.id AND p.status = 'succeeded'
      )
    `, [rows.slice(0, pageSize).map(row => row.id), buyerId]);
    for (const { id, ...details } of paid.rows) {
      const row = rows.find(item => item.id === id);
      if (row) row.details = details;
    }
  } catch (error) {
    // Before the payment table is installed, all requirements stay locked.
    if ((error as { code?: string }).code !== '42P01') throw error;
  }
  return rows;
}

export async function buyerRequirements(cookie: string | undefined, page: number) {
  const account = await marketplaceSession(cookie);
  if (!account) throw new LeadError('Sign in to view requirements.', 401);
  if (account.role !== 'buyer') throw new LeadError('A buyer account is required.', 403);

  const offset = (page - 1) * pageSize;
  const rows = usesBuyLeadsBlob()
    ? await buyerBlobRequirements(account.id, offset, pageSize + 1)
    : await databaseRequirements(account.id, offset);
  return { items: rows.slice(0, pageSize), hasNext: rows.length > pageSize };
}
