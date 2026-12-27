import { NextRequest } from 'next/server';
import { canAccessSection } from '../../../../admin/model';
import { actor, failure, readAdminFile, readStore } from '../../../../lib/adminStore';

export async function GET(request: NextRequest, context: { params: Promise<{ filename: string }> }) {
  try {
    const store = await readStore();
    const user = actor(request, store);
    const { filename } = await context.params;
    const match = /^[a-f0-9-]{36}\.(jpg|png|pdf)$/.exec(filename);
    const canReadArchived = user.role !== 'subadmin';
    const valid = (canAccessSection(user, 'products') && store.records.products.some(row => (canReadArchived || !row.deletedAt) && row.image === filename)) ||
      (canAccessSection(user, 'sellers') && store.records.sellers.some(row => (canReadArchived || !row.deletedAt) && [row.gstinCertificate, row.panCard, row.shopCertificate].includes(filename)));
    if (!match || !valid) return new Response(null, { status: 404 });
    const type = match[1] === 'pdf' ? 'application/pdf' : match[1] === 'png' ? 'image/png' : 'image/jpeg';
    const content = await readAdminFile(filename);
    if (!content) return new Response(null, { status: 404 });
    return new Response(new Uint8Array(content), { headers: {
      'Content-Type': type, 'Content-Disposition': match[1] === 'pdf' ? 'attachment' : 'inline',
      'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store',
    } });
  } catch (error) { return failure(error); }
}
