import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { adminDir, readStore } from '../../../lib/adminStore';

export async function GET(_request: Request, context: { params: Promise<{ filename: string }> }) {
  const { filename } = await context.params;
  const match = /^[a-f0-9-]{36}\.(jpg|png)$/.exec(filename);
  if (!match || !readStore().records.products.some(row => row.status === 'Active' && row.image === filename)) {
    return new Response(null, { status: 404 });
  }

  const image = await readFile(path.join(adminDir, filename)).catch(() => null);
  if (!image) return new Response(null, { status: 404 });
  return new Response(image, { headers: {
    'Content-Type': match[1] === 'png' ? 'image/png' : 'image/jpeg',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  } });
}
