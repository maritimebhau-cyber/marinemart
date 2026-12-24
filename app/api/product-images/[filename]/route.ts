import { publicListings, readAdminFile } from '../../../lib/adminStore';

export async function GET(_request: Request, context: { params: Promise<{ filename: string }> }) {
  const { filename } = await context.params;
  const match = /^[a-f0-9-]{36}\.(jpg|png)$/.exec(filename);
  if (!match || !(await publicListings('products')).some(row => row.image === filename)) {
    return new Response(null, { status: 404 });
  }

  const image = await readAdminFile(filename);
  if (!image) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(image), { headers: {
    'Content-Type': match[1] === 'png' ? 'image/png' : 'image/jpeg',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  } });
}
