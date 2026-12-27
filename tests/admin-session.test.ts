import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { hash } from 'bcryptjs';
import { NextRequest } from 'next/server';

test('admin sign-in assigns server roles, isolates passwords and expires sessions', async t => {
  const previous = process.env;
  const directory = mkdtempSync(path.join(tmpdir(), 'marinemart-login-'));
  process.env = {
    ...previous, MARINEMART_DATA_DIR: directory, MARINEMART_ADMIN_KEY: randomUUID(),
    MARINEMART_SUPERADMIN_PASSWORD: randomUUID(), MARINEMART_ADMIN_PASSWORD: randomUUID(),
    MARINEMART_SUBADMIN_PASSWORD: randomUUID(),
  };
  for (const key of ['BLOB_STORE_ID', 'BLOB_READ_WRITE_TOKEN', 'DATABASE_URL', 'POSTGRES_URL', 'VERCEL']) {
    delete process.env[key];
  }
  t.after(() => {
    process.env = previous;
    rmSync(directory, { recursive: true, force: true });
  });

  const { adminDir, readStore, writeStore } = await import('../app/lib/adminStore');
  const { POST } = await import('../app/api/admin/session/route');
  const { GET } = await import('../app/api/admin/workspace/route');
  assert.equal(adminDir, path.join(directory, 'admin'));
  const store = await readStore();
  const email = 'staff@example.test';
  const staffPassword = randomUUID();
  const id = randomUUID();
  store.records.admins.push({ id, name: 'Staff', email, status: 'Active' });
  store.passwords[id] = await hash(staffPassword, 4);
  await writeStore(store, 'admins', 'Added staff');

  const origin = 'https://example.test';
  const login = (body: object) => POST(new NextRequest(origin + '/api/admin/session', {
    method: 'POST', headers: { origin, host: 'example.test' }, body: JSON.stringify(body),
  }));
  const workspace = (cookie: string, query = '') => GET(new NextRequest(origin + '/api/admin/workspace' + query, {
    headers: { cookie },
  }));
  async function signIn(credentials: object) {
    const response = await login(credentials);
    assert.equal(response.status, 200);
    const header = response.headers.get('set-cookie')!;
    assert.match(header, /HttpOnly/i);
    return header.split(';')[0];
  }

  const accounts = [
    ['superadmin', 'Super Admin', 'MARINEMART_SUPERADMIN_PASSWORD'],
    ['admin', 'Admin', 'MARINEMART_ADMIN_PASSWORD'],
    ['subadmin', 'Sub Admin', 'MARINEMART_SUBADMIN_PASSWORD'],
  ] as const;
  const cookies = new Map<string, string>();
  for (const [username, name, variable] of accounts) {
    for (const other of [...accounts.map(account => account[2]), 'MARINEMART_ADMIN_KEY']) {
      if (other !== variable) assert.equal((await login({ username, password: process.env[other] })).status, 401);
    }
    const cookie = await signIn({ username, password: process.env[variable], role: 'superadmin' });
    cookies.set(username, cookie);
    const response = await workspace(cookie);
    assert.equal(response.status, 200);
    const data = await response.json();
    assert.equal(data.user.role, username);
    assert.equal(data.user.name, name);
    assert.equal(data.passwords, undefined);
    assert.equal(data.records.admins.some((row: { id: string }) => row.id === id), username !== 'subadmin');
  }
  assert.equal((await workspace(cookies.get('subadmin')!, '?backup=private')).status, 403);
  const staff = await signIn({ email, password: staffPassword });
  assert.equal((await (await workspace(staff)).json()).user.id, id);

  process.env.MARINEMART_ADMIN_PASSWORD = randomUUID();
  assert.equal((await workspace(cookies.get('admin')!)).status, 401);
  assert.equal((await workspace(cookies.get('superadmin')!)).status, 200);
  delete process.env.MARINEMART_SUBADMIN_PASSWORD;
  assert.equal((await workspace(cookies.get('subadmin')!)).status, 401);
  assert.equal((await login({ username: 'subadmin', password: '' })).status, 401);

  const later = Date.now() + store.settings.sessionMinutes * 60000;
  t.mock.method(Date, 'now', () => later);
  assert.equal((await workspace(cookies.get('superadmin')!)).status, 401);
});
