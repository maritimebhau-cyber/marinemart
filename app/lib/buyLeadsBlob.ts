import { randomUUID } from 'node:crypto';
import { BlobError } from '@vercel/blob';
import { blobConflict, publishJson, readPrivateBlob, usesBlobStorage } from './privateBlob';
import { LeadError } from './leadStorage';
import type { BuyerRequirement } from './leadTypes';

const storePath = 'buy-leads/records.json';

type StoredSeller = {
  id: string;
  company: string;
  email: string;
  categories: string[];
  password_hash: string;
  created_at: string;
};
type StoredSession = { token_hash: string; seller_id: string; expires_at: string };
type StoredEnquiry = {
  id: string;
  category_id: string;
  product: string;
  location: string;
  email: string;
  phone: string;
  created_at: string;
};
type StoredLeadStore = {
  sellers: StoredSeller[];
  sessions: StoredSession[];
  enquiries: StoredEnquiry[];
  saved: Array<{ seller_id: string; enquiry_id: string }>;
  payments?: Array<{ payment_id: string; buyer_id: string; enquiry_id: string; status: string }>;
};

const emptyStore = (): StoredLeadStore => ({ sellers: [], sessions: [], enquiries: [], saved: [] });
export const usesBuyLeadsBlob = () => !process.env.DATABASE_URL && !process.env.POSTGRES_URL && usesBlobStorage();

async function readStore() {
  const result = await readPrivateBlob(storePath);
  if (!result) return { data: emptyStore(), etag: undefined };
  try {
    const data = await result.body.json() as StoredLeadStore;
    if (!Array.isArray(data.sellers) || !Array.isArray(data.sessions) ||
        !Array.isArray(data.enquiries) || !Array.isArray(data.saved) || !result.etag) {
      throw new Error('Incomplete Buy Leads store.');
    }
    return { data, etag: result.etag };
  } catch {
    throw new BlobError('Buy Leads store is incomplete.');
  }
}

async function updateStore<T>(change: (data: StoredLeadStore) => T): Promise<T> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const { data, etag } = await readStore();
    const result = change(data);
    try {
      await publishJson(storePath, JSON.stringify(data), etag);
      return result;
    } catch (error) {
      if (blobConflict(error, !etag)) continue;
      throw error;
    }
  }
  throw new LeadError('Buy Leads are busy. Please try again.', 503);
}

export async function createBlobEnquiry(input: {
  product: string; categoryId: string; location: string; email: string; phone: string;
}) {
  const enquiry = {
    id: randomUUID(), category_id: input.categoryId, product: input.product,
    location: input.location, email: input.email, phone: input.phone, created_at: new Date().toISOString(),
  } satisfies StoredEnquiry;
  await updateStore(data => { data.enquiries.unshift(enquiry); });
  return { id: enquiry.id };
}

export async function createBlobSeller(input: {
  company: string; email: string; categories: string[]; password_hash: string;
}) {
  return updateStore(data => {
    if (data.sellers.some(seller => seller.email === input.email)) {
      throw new LeadError('This email already has a seller profile. Please sign in.', 409);
    }
    const seller: StoredSeller = { id: randomUUID(), ...input, created_at: new Date().toISOString() };
    data.sellers.push(seller);
    return seller;
  });
}

export async function findBlobSellerByEmail(email: string) {
  const { data } = await readStore();
  return data.sellers.find(seller => seller.email === email);
}

export async function updateBlobSeller(id: string, input: { company: string; categories: string[] }) {
  await updateStore(data => {
    const seller = data.sellers.find(item => item.id === id);
    if (!seller) throw new LeadError('Sign in to your seller profile.', 401);
    seller.company = input.company;
    seller.categories = input.categories;
  });
}

export async function createBlobSession(tokenHash: string, sellerId: string) {
  await updateStore(data => {
    data.sessions = data.sessions.filter(session => Date.parse(session.expires_at) > Date.now());
    data.sessions.push({ token_hash: tokenHash, seller_id: sellerId, expires_at: new Date(Date.now() + 7 * 86400000).toISOString() });
  });
}

export async function deleteBlobSession(tokenHash: string) {
  await updateStore(data => { data.sessions = data.sessions.filter(session => session.token_hash !== tokenHash); });
}

export async function findBlobSellerBySession(tokenHash: string) {
  const { data } = await readStore();
  const session = data.sessions.find(item => item.token_hash === tokenHash && Date.parse(item.expires_at) > Date.now());
  const seller = session && data.sellers.find(item => item.id === session.seller_id);
  if (!seller) return undefined;
  const { id, company, email, categories } = seller;
  return { id, company, email, categories };
}

export async function buyerBlobRequirements(buyerId: string, offset: number, limit: number): Promise<BuyerRequirement[]> {
  const { data } = await readStore();
  const paid = new Set(data.payments?.filter(payment =>
    payment.buyer_id === buyerId && payment.payment_id && payment.status === 'succeeded'
  ).map(payment => payment.enquiry_id));
  return data.enquiries.slice(offset, offset + limit).map(row => {
    const title = { id: row.id, product: row.product };
    if (!paid.has(row.id)) return title;
    return { ...title, details: {
      categoryId: row.category_id, location: row.location, created: row.created_at, email: row.email, phone: row.phone,
    } };
  });
}

export async function listBlobLeads(input: {
  sellerId: string; categories: string[]; tab: string; category: string;
  location: string; q: string; order: string; page: number;
}) {
  const { data } = await readStore();
  const relevant = data.enquiries.filter(enquiry => input.categories.includes(enquiry.category_id));
  const savedIds = new Set(data.saved.filter(item => item.seller_id === input.sellerId).map(item => item.enquiry_id));
  const matched = relevant.map(enquiry => ({
    id: enquiry.id, product: enquiry.product, categoryId: enquiry.category_id,
    location: enquiry.location, created: enquiry.created_at, saved: savedIds.has(enquiry.id),
  }));
  const cutoff = Date.now() - 7 * 86400000;
  const filtered = matched.filter(lead =>
    (!input.category || lead.categoryId === input.category) &&
    (!input.location || lead.location === input.location) &&
    (!input.q || lead.product.toLowerCase().includes(input.q.toLowerCase())) &&
    (input.tab !== 'saved' || lead.saved) &&
    (input.tab !== 'recent' || Date.parse(lead.created) >= cutoff));
  filtered.sort((a, b) => {
    const difference = Date.parse(a.created) - Date.parse(b.created) || a.id.localeCompare(b.id);
    return input.order === 'oldest' ? difference : -difference;
  });
  return {
    matched: matched.length,
    savedCount: matched.filter(lead => lead.saved).length,
    locations: [...new Set(matched.map(lead => lead.location).filter(Boolean))].sort(),
    total: filtered.length,
    leads: filtered.slice((input.page - 1) * 12, input.page * 12),
  };
}

export async function getBlobLeadContact(input: { id: string; categories: string[] }) {
  const { data } = await readStore();
  const enquiry = data.enquiries.find(item => item.id === input.id && input.categories.includes(item.category_id));
  if (!enquiry) throw new LeadError('This enquiry is unavailable.', 404);
  return { email: enquiry.email, phone: enquiry.phone };
}

export async function setBlobLeadSaved(input: { sellerId: string; enquiryId: string; saved: boolean }) {
  await updateStore(data => {
    const enquiry = data.enquiries.find(item => item.id === input.enquiryId);
    const seller = data.sellers.find(item => item.id === input.sellerId);
    if (!enquiry || !seller || !seller.categories.includes(enquiry.category_id)) {
      throw new LeadError('This enquiry is unavailable.', 404);
    }
    const exists = data.saved.some(item => item.seller_id === input.sellerId && item.enquiry_id === input.enquiryId);
    if (input.saved && !exists) data.saved.push({ seller_id: input.sellerId, enquiry_id: input.enquiryId });
    if (!input.saved && exists) {
      data.saved = data.saved.filter(item => !(item.seller_id === input.sellerId && item.enquiry_id === input.enquiryId));
    }
  });
}
