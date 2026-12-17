import { readFileSync } from 'node:fs';
import path from 'node:path';
import { NextRequest } from 'next/server';
import { actor, adminDir, failure, readStore } from '../../../../lib/adminStore';

export async function GET(request: NextRequest, context: { params: Promise<{ filename: string }> }) {
  try {
    const store = readStore();
    actor(request, store);
    const { filename } = await context.params;
    const match = /^[a-f0-9-]{36}\.(jpg|png|pdf)$/.exec(filename);
    const valid = store.records.products.some(row => row.image === filename) ||
      store.records.sellers.some(row => [row.gstinCertificate, row.panCard, row.shopCertificate].includes(filename));
    if (!match || !valid) return new Response(null, { status: 404 });
    const type = match[1] === 'pdf' ? 'application/pdf' : match[1] === 'png' ? 'image/png' : 'image/jpeg';
    return new Response(readFileSync(path.join(adminDir, filename)), { headers: {
      'Content-Type': type, 'Content-Disposition': match[1] === 'pdf' ? 'attachment' : 'inline',
      'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store',
    } });
  } catch (error) { return failure(error); }
}
