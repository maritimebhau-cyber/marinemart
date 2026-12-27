import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { NextRequest } from 'next/server';
import { POST } from '../app/api/admin/workspace/route';
import { issueSession, readStore, sessionName, type Store } from '../app/lib/adminStore';

test('a Blob conflict reloads the winning changes and retries only with the matching metadata tag', async t => {
  const previous = process.env;
  process.env = { ...previous, BLOB_READ_WRITE_TOKEN: 'vercel_blob_rw_test_fixture',
    MARINEMART_ADMIN_KEY: randomUUID(), MARINEMART_SUPERADMIN_PASSWORD: randomUUID(), VERCEL_BLOB_RETRIES: '0' };
  delete process.env.BLOB_STORE_ID;
  delete process.env.VERCEL_OIDC_TOKEN;
  t.after(() => { process.env = previous; });

  let disk: { store: Store; backupFiles: object } | undefined;
  let tag = 'first';
  const attempts: (string | null)[] = [];
  // Run the real Blob SDK with an isolated in-memory HTTP endpoint.
  t.mock.method(globalThis, 'fetch', async (input: string | URL, init: RequestInit = {}) => {
    if (init.method === 'PUT') {
      const match = new Headers(init.headers).get('x-if-match');
      attempts.push(match);
      if (attempts.length === 1) {
        tag = 'second';
        disk!.store.revision = 'concurrent-edit';
        disk!.store.records.buyers.push({ id: 'other', name: 'Other', status: 'Active' });
      }
      if (match !== tag) return Response.json({ error: { code: 'precondition_failed' } }, { status: 412 });
      disk = JSON.parse(await new Response(init.body).text());
      tag = 'third';
      return Response.json({ etag: tag });
    }
    const url = new URL(input);
    if (url.pathname === '/maritime/categories.json') return new Response(null, { status: 404 });
    if (url.searchParams.has('url')) return Response.json({ etag: tag });
    assert.equal(url.searchParams.get('cache'), '0');
    if (!disk) return new Response(null, { status: 404 });
    return Response.json(disk, { headers: { etag: '"' + tag + '"' } });
  });

  const store = await readStore();
  store.revision = 'original';
  disk = { store, backupFiles: {} };
  const origin = 'https://example.test';
  const headers = { origin, host: 'example.test', cookie: sessionName + '=' + issueSession(store, 'owner') };
  const submit = async () => {
    const body = new FormData();
    body.set('action', JSON.stringify({ revision: 'original', op: 'import', section: 'buyers',
      rows: [{ name: 'Imported', 'custom:City': 'Goa' }] }));
    return POST(new NextRequest(origin + '/api/admin/workspace', { method: 'POST', headers, body }));
  };
  assert.equal((await submit()).status, 200);
  assert.equal((await submit()).status, 200);
  assert.deepEqual(attempts, ['"first"', '"second"', 'second']);
  const result = await readStore();
  assert.deepEqual(result.records.buyers.map(row => row.name), ['Imported', 'Other']);
  assert.equal(result.records.buyers[0]['custom:City'], 'Goa');
});
