import { createHash, randomBytes } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db, LeadError } from './leadStorage';
import {
  createBlobSession, deleteBlobSession, findBlobSellerBySession, usesBuyLeadsBlob,
} from './buyLeadsBlob';
import { categoryIds } from './maritimeContent';
import type { SellerProfile } from './leadTypes';

export type Seller = SellerProfile & { id: string };
const cookieName = 'mm_seller';
const cookie = { path: '/', httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production' };
const digest = (token: string) => createHash('sha256').update(token).digest('hex');

// The editor can rename a category but its original ID never changes.
export const categoryId = z.string().max(160).refine(id => categoryIds.has(id));

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export function failed(error: unknown) {
  if (error instanceof LeadError) return json({ error: error.message }, error.status);
  if (error instanceof SyntaxError || error instanceof z.ZodError) return json({ error: 'Check the submitted fields and try again.' }, 400);
  console.error('Buy Leads request failed', error instanceof Error ? error.name : 'unknown error');
  return json({ error: 'Enquiry storage is unavailable. Please try again later.' }, 503);
}

export function checkOrigin(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get('host')) {
    throw new LeadError('Please use the form on MarineMart.', 403);
  }
}

export async function payload(request: NextRequest) {
  checkOrigin(request);
  if (!request.headers.get('content-type')?.startsWith('application/json')) throw new LeadError('Expected JSON.', 415);
  if (Number(request.headers.get('content-length')) > 8192) throw new LeadError('Request too large.', 413);
  const body = await request.text();
  if (body.length > 8192) throw new LeadError('Request too large.', 413);
  return JSON.parse(body);
}

const attempts = new Map<string, { count: number; until: number }>();
export function throttle(request: NextRequest, action: string, limit: number) {
  const now = Date.now();
  for (const [id, item] of attempts) if (item.until <= now) attempts.delete(id);
  const key = action + ':' + (request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for') || 'local');
  const item = attempts.get(key) || { count: 0, until: now + 60000 };
  if (++item.count > limit) throw new LeadError('Please wait a minute before trying again.', 429);
  attempts.set(key, item);
}

export async function signIn({ id, email, company, categories }: Seller) {
  const token = randomBytes(32).toString('hex');
  if (usesBuyLeadsBlob()) await createBlobSession(digest(token), id);
  else {
    await db().query('DELETE FROM mm_seller_sessions WHERE expires_at <= now()');
    await db().query("INSERT INTO mm_seller_sessions (token_hash, seller_id, expires_at) VALUES ($1,$2,now() + interval '7 days')", [digest(token), id]);
  }
  const res = json({ profile: { email, company, categories } });
  res.cookies.set(cookieName, token, { ...cookie, maxAge: 7 * 86400 });
  return res;
}

export async function signOut(request: NextRequest) {
  checkOrigin(request);
  const token = request.cookies.get(cookieName)?.value;
  if (token) {
    if (usesBuyLeadsBlob()) await deleteBlobSession(digest(token));
    else await db().query('DELETE FROM mm_seller_sessions WHERE token_hash = $1', [digest(token)]);
  }
  const res = json({ ok: true });
  res.cookies.set(cookieName, '', { ...cookie, maxAge: 0 });
  return res;
}

export async function currentSeller(request: NextRequest): Promise<Seller> {
  const token = request.cookies.get(cookieName)?.value;
  if (token) {
    if (usesBuyLeadsBlob()) {
      const seller = await findBlobSellerBySession(digest(token));
      if (seller) return seller;
      throw new LeadError('Sign in to your seller profile.', 401);
    }
    const result = await db().query<Seller>(
      'SELECT s.id, s.company, s.email, s.categories FROM mm_seller_sessions t JOIN mm_sellers s ON t.seller_id = s.id WHERE t.token_hash = $1 AND t.expires_at > now()',
      [digest(token)],
    );
    if (result.rows[0]) return result.rows[0];
  }
  throw new LeadError('Sign in to your seller profile.', 401);
}
