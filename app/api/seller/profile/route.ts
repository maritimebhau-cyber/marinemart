import type { NextRequest } from 'next/server';
import { compare, hash } from 'bcryptjs';
import { z } from 'zod';
import { db, LeadError } from '../../../lib/leadStorage';
import {
  createBlobSeller, findBlobSellerByEmail, updateBlobSeller, usesBuyLeadsBlob,
} from '../../../lib/buyLeadsBlob';
import {
  categoryId, currentSeller, failed, json, payload, signIn, signOut, throttle, type Seller,
} from '../../../lib/sellerSession';

const credentials = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  password: z.string().min(10).refine(value => Buffer.byteLength(value) <= 72),
});
const preferences = z.object({
  company: z.string().trim().min(2).max(100),
  categories: z.array(categoryId).min(1).max(42).transform(ids => Array.from(new Set(ids))),
});

export async function GET(request: NextRequest) {
  try {
    const { company, email, categories } = await currentSeller(request);
    return json({ profile: { company, email, categories } });
  } catch (error) {
    if (error instanceof LeadError && error.status === 401) return json({ profile: null });
    return failed(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    throttle(request, 'seller', 10);
    const body = await payload(request);
    const { email, password } = credentials.parse(body);
    if (body.action === 'register') {
      const { company, categories } = preferences.parse(body);
      const passwordHash = await hash(password, 12);
      const seller = usesBuyLeadsBlob()
        ? await createBlobSeller({ company, email, categories, password_hash: passwordHash })
        : (await db().query<Seller>(
          'INSERT INTO mm_sellers (email, company, categories, password_hash) VALUES ($1,$2,$3,$4) ON CONFLICT (email) DO NOTHING RETURNING id, email, company, categories',
          [email, company, categories, passwordHash],
        )).rows[0];
      if (!seller) throw new LeadError('This email already has a seller profile. Please sign in.', 409);
      return await signIn(seller);
    }
    const seller = usesBuyLeadsBlob()
      ? await findBlobSellerByEmail(email)
      : (await db().query<Seller & { password_hash: string }>(
        'SELECT id, company, email, categories, password_hash FROM mm_sellers WHERE email = $1', [email],
      )).rows[0];
    if (body.action !== 'login' || !seller || !await compare(password, seller.password_hash)) {
      throw new LeadError('Check your seller email and password.', 401);
    }
    return await signIn(seller);
  } catch (error) { return failed(error); }
}

export async function PATCH(request: NextRequest) {
  try {
    const { company, categories } = preferences.parse(await payload(request));
    const seller = await currentSeller(request);
    if (usesBuyLeadsBlob()) await updateBlobSeller(seller.id, { company, categories });
    else await db().query('UPDATE mm_sellers SET company = $1, categories = $2 WHERE id = $3', [company, categories, seller.id]);
    return json({ profile: { company, categories, email: seller.email } });
  } catch (error) { return failed(error); }
}

export async function DELETE(request: NextRequest) {
  try { return await signOut(request); }
  catch (error) { return failed(error); }
}
