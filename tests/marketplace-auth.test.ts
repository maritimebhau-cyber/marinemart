import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { hash } from 'bcryptjs';
import { NextRequest } from 'next/server';
import { POST as session } from '../app/api/marketplace/session/route';
import { GET as callback, POST as verify } from '../app/api/marketplace/verification/route';
import { accountPath, authenticate, register, resetPassword } from '../app/lib/marketplaceAccounts';
import { marketCookie, marketplaceSession, verificationCookie } from '../app/lib/marketplaceSession';
import { pendingVerification } from '../app/lib/marketplaceVerification';

const origin = 'https://market.example';
const email = 'buyer@example.com';
const phone = '+919000000001';
const password = 'long-test-password';
const signup = { action: 'register', role: 'seller', name: 'Test Seller', phone, email };

function post(body: object, cookie = '') {
  return new NextRequest(origin + '/api/marketplace/session', {
    method: 'POST', headers: { origin, 'Content-Type': 'application/json', cookie: verificationCookie + '=' + cookie },
    body: JSON.stringify(body),
  });
}

test('marketplace requires both proofs, accepts either password login and revokes old sessions on reset', async t => {
  const previous = process.env;
  const directory = await mkdtemp(path.join(tmpdir(), 'marinemart-auth-'));
  process.env = { ...previous, MARINEMART_DATA_DIR: directory, MARINEMART_SESSION_KEY: randomUUID(),
    FIREBASE_API_KEY: 'test-key', FIREBASE_PROJECT_ID: 'demo', FIREBASE_SMS_MODE: 'live' };
  for (const key of ['VERCEL', 'BLOB_READ_WRITE_TOKEN', 'BLOB_STORE_ID', 'FIREBASE_AUTH_EMULATOR_HOST']) delete process.env[key];
  t.after(async () => {
    process.env = previous;
    await rm(directory, { recursive: true, force: true });
  });

  let link = '';
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    calls++;
    const body = JSON.parse(String(options.body));
    if (url.includes('sendOobCode')) {
      link = body.continueUrl + '&oobCode=test-email-code';
      return Response.json({ email: body.email });
    }
    if (url.includes('signInWithEmailLink') && body.oobCode === 'test-email-code') {
      return Response.json({ email: body.email, idToken: 'firebase' });
    }
    if (url.includes('signInWithPhoneNumber') && body.code === '123456') {
      return Response.json({ phoneNumber: body.sessionInfo === 'correct' ? phone : '+919000000002', idToken: 'firebase' });
    }
    return Response.json({ error: { message: 'INVALID_CODE' } }, { status: 400 });
  });

  let cookie = '';
  let state = '';
  async function advance(response: Awaited<ReturnType<typeof verify>>, step: string) {
    assert.equal(response.cookies.has(marketCookie), false);
    const pending = response.cookies.get(verificationCookie);
    assert.ok(pending?.httpOnly);
    cookie = pending.value;
    const flow = await pendingVerification(cookie);
    assert.equal(flow?.step, step);
    state = flow!.state;
  }
  const complete = (action: string, value = password) => session(post({ action, state, password: value }, cookie));
  const sms = (sessionInfo: string, code = '123456') => verify(post({ action: 'sms', state, sessionInfo, code }, cookie));
  const follow = () => callback(new NextRequest(link, { headers: { cookie: verificationCookie + '=' + cookie } }));
  const login = (contact: string, password: string) => session(post({ action: 'login', contact, password, role: 'buyer' }));

  delete process.env.FIREBASE_SMS_MODE;
  assert.equal((await verify(post(signup))).status, 503);
  assert.equal(calls, 0);
  process.env.FIREBASE_SMS_MODE = 'live';
  assert.equal((await session(post({ ...signup, contact: email, password }))).status, 400);
  await advance(await verify(post(signup)), 'email');
  assert.equal((await complete('register')).status, 403);
  assert.equal((await sms('correct')).status, 403);
  assert.equal((await callback(new NextRequest(link))).cookies.has(verificationCookie), false);
  await advance(await follow(), 'phone');
  assert.equal((await complete('register')).status, 403);
  assert.equal((await sms('wrong')).status, 400);
  assert.equal((await sms('correct', '000000')).status, 400);
  await advance(await sms('correct'), 'password');
  assert.equal((await complete('reset')).status, 403);
  const created = await complete('register');
  assert.equal(created.status, 200);
  const token = created.cookies.get(marketCookie)!.value;
  const member = await marketplaceSession(token);
  assert.equal(member?.role, 'seller');
  assert.equal(member?.name, 'Test Seller');
  assert.ok(member?.verified);
  assert.equal(await marketplaceSession(cookie), null);
  assert.equal((await complete('register')).status, 409);
  assert.equal(await register({ ...signup, role: 'buyer', email: 'other@example.com' }, password), undefined);

  const before = calls;
  for (const contact of [email.toUpperCase(), phone]) {
    const response = await login(contact, password);
    assert.equal(response.status, 200);
    assert.deepEqual(await marketplaceSession(response.cookies.get(marketCookie)?.value), member);
  }
  assert.equal(calls, before);

  await advance(await verify(post({ action: 'reset', contact: phone })), 'phone');
  assert.equal((await complete('reset')).status, 403);
  await advance(await sms('correct'), 'password');
  const replacement = randomUUID();
  assert.equal((await complete('reset', replacement)).status, 200);
  assert.equal((await complete('reset', password)).status, 409);
  assert.equal(await marketplaceSession(token), null);
  assert.equal((await login(phone, password)).status, 401);
  assert.equal((await login(email, replacement)).status, 200);

  // Older single-contact accounts remain accessible, including email-only recovery.
  const legacy = 'legacy@example.com';
  const file = path.join(directory, accountPath(legacy));
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify({ id: randomUUID(), role: 'buyer', passwordHash: await hash(password, 4) }));
  assert.equal((await login(legacy, password)).status, 200);
  await advance(await verify(post({ action: 'reset', contact: legacy })), 'email');
  await advance(await follow(), 'password');
  assert.equal((await complete('reset', replacement)).status, 200);
  assert.equal((await login(legacy, replacement)).status, 200);
});

test('private Blob keeps one password for both contacts and rejects stale changes', async t => {
  const previous = process.env;
  process.env = { ...previous, VERCEL: '1', BLOB_READ_WRITE_TOKEN: 'vercel_blob_rw_test_fixture', VERCEL_BLOB_RETRIES: '0' };
  delete process.env.BLOB_STORE_ID;
  delete process.env.VERCEL_OIDC_TOKEN;
  t.after(() => { process.env = previous; });
  const files = new Map<string, { body: string; tag: string }>();
  t.mock.method(globalThis, 'fetch', async (input: string | URL, init: RequestInit = {}) => {
    const url = new URL(input);
    const key = url.searchParams.get('pathname') ?? url.pathname.slice(1);
    const file = files.get(key);
    if (init.method === 'PUT') {
      const match = new Headers(init.headers).get('x-if-match');
      if (file && file.tag !== match) return Response.json({ error: { code: 'precondition_failed' } }, { status: 412 });
      const tag = randomUUID();
      files.set(key, { body: await new Response(init.body).text(), tag });
      return Response.json({ etag: tag });
    }
    if (!file) return new Response(null, { status: 404 });
    assert.equal(url.searchParams.get('cache'), '0');
    return new Response(file.body, { headers: { etag: file.tag } });
  });

  const member = await register({ ...signup, role: 'buyer' }, password);
  assert.ok(member);
  assert.equal(files.size, 2);
  assert.equal([...files.values()].filter(file => file.body.includes('passwordHash')).length, 1);
  assert.deepEqual(await authenticate(accountPath(phone), password), member);
  const replacement = randomUUID();
  assert.ok(await resetPassword(accountPath(phone), member.version, replacement));
  assert.equal(await resetPassword(accountPath(email), member.version, password), false);
  assert.equal(await authenticate(accountPath(phone), password), undefined);
  assert.equal((await authenticate(accountPath(email), replacement))?.id, member.id);
});
