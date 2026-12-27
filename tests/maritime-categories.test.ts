import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { NextRequest } from 'next/server';
import { POST } from '../app/api/admin/maritime-categories/route';
import { GET as media } from '../app/api/category-media/[filename]/route';
import { issueSession, readStore, sessionName } from '../app/lib/adminStore';
import { readContent } from '../app/lib/maritimeContent';

const origin = 'https://example.test';
const pathname = '/api/admin/maritime-categories';

test('private category storage publishes media and edits together and preserves the public URL', async t => {
  const previous = process.env;
  process.env = { ...previous, VERCEL: '1', MARINEMART_ADMIN_KEY: randomUUID(), MARINEMART_ADMIN_PASSWORD: randomUUID(),
    MARINEMART_SUBADMIN_PASSWORD: randomUUID(), BLOB_READ_WRITE_TOKEN: 'vercel_blob_rw_test_fixture',
    VERCEL_BLOB_RETRIES: '0' };
  delete process.env.BLOB_STORE_ID;
  delete process.env.VERCEL_OIDC_TOKEN;
  delete process.env.DATABASE_URL;
  delete process.env.POSTGRES_URL;
  t.after(() => { process.env = previous; });

  // Use the installed SDK against an isolated in-memory Blob service.
  const disk = new Map<string, Buffer>();
  let version = 0;
  let conflict = false;
  t.mock.method(globalThis, 'fetch', async (input: string | URL, init: RequestInit = {}) => {
    const url = new URL(input);
    const headers = new Headers(init.headers);
    if (init.method === 'PUT') {
      const path = url.searchParams.get('pathname')!;
      const source = url.searchParams.get('fromUrl');
      if (path === 'maritime/categories.json') {
        assert.equal(headers.get('x-if-match'), version ? 'v' + version : null);
        if (conflict) return Response.json({ error: { code: 'precondition_failed' } }, { status: 412 });
        version++;
      }
      disk.set(path, source ? disk.get(source)! : Buffer.from(await new Response(init.body).arrayBuffer()));
      return Response.json({ pathname: path, etag: 'v' + version });
    }
    if (init.method === 'POST' && url.pathname.endsWith('/delete')) {
      for (const path of (await new Response(init.body).json()).urls) disk.delete(path);
      return Response.json({});
    }
    if (url.searchParams.has('url')) return Response.json({ etag: 'v' + (version + 1) });
    const path = url.pathname.slice(1);
    if (path === 'maritime/categories.json') assert.equal(url.searchParams.get('cache'), '0');
    const bytes = disk.get(path);
    if (!bytes) return new Response(null, { status: 404 });
    const range = headers.get('range')?.match(/^bytes=0-(\d+)$/);
    if (range) {
      const end = Number(range[1]);
      const response = new Response(new Uint8Array(bytes.subarray(0, end + 1)), { status: 206,
        headers: { 'content-range': 'bytes 0-' + end + '/' + bytes.length, 'content-length': String(end + 1) } });
      // Next.js may clone the upstream response before the handler reads it.
      return response.clone();
    }
    return new Response(new Uint8Array(bytes), { headers: { etag: 'v' + version, 'content-length': String(bytes.length) } });
  });

  const store = await readStore();
  const admin = { cookie: sessionName + '=' + issueSession(store, 'configured-admin') };
  const send = (body: FormData | object, auth: Record<string, string> = admin) => {
    const headers = { origin, host: 'example.test', ...auth };
    return POST(new NextRequest(origin + pathname, body instanceof FormData
      ? { method: 'POST', body, headers }
      : { method: 'POST', body: JSON.stringify(body), headers: { ...headers, 'Content-Type': 'application/json' } }));
  };
  const initial = await readContent();
  const category = initial.categories.find(item => item.id === 'shipbuilding-ship-yard')!;
  const edit = { id: category.id, name: 'Shipbuilding services', revision: initial.revision, heading: 'Marine services',
    mediaType: 'image', description: 'Shipyard services', services: ['New construction'], originalImage: false };
  const png = readFileSync('public/images/boat.png');
  const upload = (revision: string, bytes = png) => {
    const form = new FormData();
    form.set('edit', JSON.stringify({ ...edit, revision }));
    form.set('media', new Blob([new Uint8Array(bytes)], { type: 'image/png' }), '44. maritime_finance_v2.png');
    return send(form);
  };

  const cookie = sessionName + '=' + issueSession(store, 'configured-subadmin');
  assert.equal((await send({ action: 'prepare-upload' }, { cookie })).status, 403);
  assert.equal((await upload(edit.revision, Buffer.from('not a valid image'))).status, 400);
  const response = await upload(edit.revision);
  assert.equal(response.status, 200);
  const saved = await readContent();
  assert.deepEqual(await response.json(), saved);
  assert.deepEqual(saved.categories.map(item => item.id), initial.categories.map(item => item.id));
  const updated = saved.categories.find(item => item.id === category.id)!;
  assert.equal(saved.heading, edit.heading);
  assert.equal(updated.name, edit.name);
  assert.deepEqual(updated.services, edit.services);
  assert.match(updated.image, /^\/api\/category-media\/[\da-f-]{36}\.png$/);
  const params = Promise.resolve({ filename: updated.image.split('/').pop()! });
  const image = await media(new Request(origin + updated.image), { params });
  assert.equal(image.headers.get('Content-Type'), 'image/png');
  assert.deepEqual(Buffer.from(await image.arrayBuffer()), png);
  const partial = await media(new Request(origin + updated.image, { headers: { range: 'bytes=0-15' } }), { params });
  assert.equal(partial.status, 206);
  assert.deepEqual(Buffer.from(await partial.arrayBuffer()), png.subarray(0, 16));
  assert.equal((await upload(edit.revision)).status, 409);
  conflict = true;
  assert.equal((await upload(saved.revision)).status, 409);
  const directoryFiles = () => [...disk.keys()].filter(path => path.startsWith('maritime/'));
  assert.equal(directoryFiles().length, 2);
  conflict = false;

  const prepare = await send({ action: 'prepare-upload' });
  assert.equal(prepare.status, 200);
  const token = await prepare.json();
  assert.ok(token.pathname.startsWith('maritime/staging/'));
  const large = Buffer.concat([png, Buffer.alloc(5 * 1024 * 1024)]);
  disk.set(token.pathname, large);
  assert.equal((await send({ action: 'publish-upload', id: token.id, edit: { ...edit, revision: saved.revision } })).status, 200);
  assert.equal(directoryFiles().length, 2);
  assert.equal((await media(new Request(origin + updated.image), { params })).status, 404);
  const fresh = (await readContent()).categories.find(item => item.id === category.id)!;
  assert.deepEqual(disk.get('maritime/media/' + fresh.image.split('/').pop()), large);
  delete process.env.BLOB_READ_WRITE_TOKEN;
  const unavailable = await upload(saved.revision);
  assert.equal(unavailable.status, 503);
  assert.match((await unavailable.json()).error, /private Vercel Blob/);
});
