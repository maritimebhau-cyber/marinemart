import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { LeadError } from '../../../lib/leadStorage';
import { json, payload, throttle } from '../../../lib/sellerSession';

const directory = path.join(process.env.MARINEMART_DATA_DIR || path.join(process.cwd(), '.marinemart'), 'dealhub');
const cookieName = 'mm_dealhub';
const quote = z.object({
  product: z.string().trim().min(1).max(250),
  supplier: z.string().trim().max(160),
  quantity: z.int().positive(),
  target: z.string().max(24).regex(/^(\d+(\.\d{1,2})?)?$/),
});
const deal = quote.extend({
  id: z.uuid(),
  updatedAt: z.iso.datetime(),
  offer: z.string().trim().min(1).optional(),
  completed: z.boolean().default(false),
  messages: z.array(z.object({
    sender: z.enum(['buyer', 'supplier']),
    text: z.string(),
    time: z.iso.datetime(),
  })).default([]),
});
const action = z.discriminatedUnion('action', [
  quote.extend({ action: z.literal('create') }),
  z.object({ action: z.literal('message'), id: z.uuid(), text: z.string().trim().min(1).max(2000) }),
  z.object({ action: z.literal('accept'), id: z.uuid(), offer: z.string().min(1) }),
]);

export type Deal = z.infer<typeof deal>;
export type DealAction = z.infer<typeof action>;

// Buyers are guests. Only the browser holding the opaque cookie can access its negotiations.
function filename(token: string) {
  return path.join(directory, createHash('sha256').update(token).digest('hex') + '.json');
}

function readDeals(token?: string): Deal[] {
  if (!token || !existsSync(filename(token))) return [];
  return z.array(deal).parse(JSON.parse(readFileSync(filename(token), 'utf8')))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function GET(request: NextRequest) {
  try {
    return json(readDeals(request.cookies.get(cookieName)?.value));
  } catch {
    return json({ error: 'Could not load negotiations. Please try again.' }, 503);
  }
}

export async function POST(request: NextRequest) {
  try {
    throttle(request, 'dealhub', 60);
    const result = action.safeParse(await payload(request));
    if (!result.success) return json({ error: 'Check the negotiation details and try again.' }, 400);
    const input = result.data;
    const cookie = request.cookies.get(cookieName)?.value;
    const existing = cookie && existsSync(filename(cookie)) ? cookie : undefined;
    const token = existing || randomBytes(32).toString('hex');
    const deals = readDeals(existing);
    const updatedAt = new Date().toISOString();
    if (input.action === 'create') {
      deals.unshift(deal.parse({ ...input, id: randomUUID(), updatedAt }));
    } else {
      const index = deals.findIndex(item => item.id === input.id);
      if (index === -1) return json({ error: 'This negotiation is unavailable.' }, 404);
      const [item] = deals.splice(index, 1);
      if (item.completed) return json({ error: 'This deal is already complete.' }, 409);
      if (input.action === 'accept') {
        if (input.offer !== item.offer) return json({ error: 'The offer changed. Please review it again.' }, 409);
        item.completed = true;
      } else {
        item.messages.push({ sender: 'buyer', text: input.text, time: updatedAt });
      }
      deals.unshift({ ...item, updatedAt });
    }

    mkdirSync(directory, { recursive: true });
    const temp = path.join(directory, randomUUID() + '.tmp');
    writeFileSync(temp, JSON.stringify(deals), { flag: 'wx', mode: 0o600 });
    renameSync(temp, filename(token));
    const response = json(deals);
    if (!existing) response.cookies.set(cookieName, token, {
      httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 365 * 86400,
    });
    return response;
  } catch (error) {
    if (error instanceof LeadError) return json({ error: error.message }, error.status);
    return json({ error: 'Could not save this negotiation. Please try again.' }, 503);
  }
}
