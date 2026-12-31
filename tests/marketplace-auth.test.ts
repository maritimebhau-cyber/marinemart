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
import { marketCookie, marketplaceSession, seal, verificationCookie } from '../app/lib/marketplaceSession';
import { pendingVerification } from '../app/lib/marketplaceVerification';

const origin = 'https://market.example';
const email = 'buyer@example.com';
const phone = '+919000000001';
const password = 'long-test-password';
const signup = { action: 'register', role: 'seller', name: 'Test Seller', email };

function post(body: object, cookie = '') {
  return new NextRequest(origin + '/api/marketplace/session', {
    method: 'POST', headers: { origin, 'Content-Type': 'application/json', cookie: verificationCookie + '=' + cookie },
    body: JSON.stringify(body),
  });
}

test('Firebase email links verify sign-up and password recovery without a mobile number', async t => {
  const previous = process.env;
  const directory = await mkdtemp(path.join(tmpdir(), 'marinemart-auth-'));
  process.env = { ...previous, MARINEMART_DATA_DIR: directory, MARINEMART_SESSION_KEY: randomUUID(),
    FIREBASE_API_KEY: 'test-key' };
  for (const key of ['VERCEL', 'BLOB_READ_WRITE_TOKEN', 'BLOB_STORE_ID', 'FIREBASE_AUTH_EMULATOR_HOST',
    'FIREBASE_PROJECT_ID', 'FIREBASE_SMS_MODE', 'FIREBASE_TEST_PHONE']) delete process.env[key];
  t.after(async () => {
    process.env = previous;
    await rm(directory, { recursive: true, force: true });
  });

  let link = '';
  let calls = 0;
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    calls++;
    const body = JSON.parse(String(options.body));
    if (url.includes('sendOobCode')) {
      assert.equal(body.requestType, 'EMAIL_SIGNIN');
      assert.equal(body.canHandleCodeInApp, true);
      assert.equal(body.continueUrl.includes(body.email), false);
      link = body.continueUrl + '&oobCode=test-email-code';
      return Response.json({ email: body.email });
    }
    if (url.includes('signInWithEmailLink') && body.oobCode === 'test-email-code') {
      return Response.json({ email: body.email, idToken: 'firebase' });
    }
    if (url.includes('signInWithEmailLink') && body.oobCode === 'other-email') {
      return Response.json({ email: 'other@example.com', idToken: 'firebase' });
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
  const follow = (url = link) => callback(new NextRequest(url, { headers: { cookie: verificationCookie + '=' + cookie } }));
  const login = (contact: string, password: string) => session(post({ action: 'login', contact, password, role: 'buyer' }));

  assert.equal((await verify(post({ action: 'reset', contact: phone }))).status, 400);
  assert.equal((await verify(post({ ...signup, email: '' }))).status, 400);
  assert.equal(calls, 0);
  assert.equal((await session(post({ ...signup, contact: email, password }))).status, 400);
  await advance(await verify(post(signup)), 'email');
  assert.equal((await complete('register')).status, 403);
  assert.equal((await verify(post({ action: 'sms', state, sessionInfo: 'test', code: '123456' }, cookie))).status, 400);
  assert.equal((await callback(new NextRequest(link))).cookies.has(verificationCookie), false);
  assert.equal((await follow(link.replace('test-email-code', 'invalid'))).cookies.has(verificationCookie), false);
  assert.equal((await follow(link.replace('test-email-code', 'other-email'))).cookies.has(verificationCookie), false);
  assert.equal((await complete('register')).status, 403);
  const firstLink = link;
  assert.equal((await verify(post({ action: 'resend', state }, cookie))).status, 429);
  now += 61000;
  await advance(await verify(post({ action: 'resend', state }, cookie)), 'email');
  assert.notEqual(firstLink, link);
  assert.equal((await follow(firstLink)).cookies.has(verificationCookie), false);
  await advance(await follow(), 'password');
  assert.equal((await follow()).cookies.has(verificationCookie), false);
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

  const before = calls;
  const response = await login(email.toUpperCase(), password);
  assert.equal(response.status, 200);
  assert.deepEqual(await marketplaceSession(response.cookies.get(marketCookie)?.value), member);
  assert.equal((await login(phone, password)).status, 401);
  assert.equal(calls, before);

  now += 61000;
  await advance(await verify(post({ action: 'reset', contact: email })), 'email');
  assert.equal((await complete('reset')).status, 403);
  await advance(await follow(), 'password');
  const replacement = randomUUID();
  assert.equal((await complete('reset', replacement)).status, 200);
  assert.equal((await complete('reset', password)).status, 409);
  assert.equal(await marketplaceSession(token), null);
  assert.equal((await login(email, password)).status, 401);
  assert.equal((await login(email, replacement)).status, 200);

  // Older single-contact accounts remain accessible, including email-only recovery.
  const legacy = 'legacy@example.com';
  const file = path.join(directory, accountPath(legacy));
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify({ id: randomUUID(), role: 'buyer', passwordHash: await hash(password, 4) }));
  const oldLogin = await login(legacy, password);
  assert.equal((await marketplaceSession(oldLogin.cookies.get(marketCookie)?.value))?.verified, false);
  await advance(await verify(post({ action: 'reset', contact: legacy })), 'email');
  await advance(await follow(), 'password');
  assert.equal((await complete('reset', replacement)).status, 200);
  const newLogin = await login(legacy, replacement);
  assert.equal((await marketplaceSession(newLogin.cookies.get(marketCookie)?.value))?.verified, true);

  // An older client may still send a phone field. Never link it without proof.
  await advance(await verify(post({ ...signup, role: 'buyer', email: 'other@example.com', phone })), 'email');
  assert.equal('phone' in (await pendingVerification(cookie))!, false);
  await advance(await follow(), 'password');
  assert.equal((await complete('register')).status, 200);
  assert.equal((await login(phone, password)).status, 401);

  const stale = await seal(verificationCookie, { action: 'reset', contact: phone, state, step: 'password' },
    Math.floor(now / 1000) + 60);
  assert.equal(await pendingVerification(stale), null);
});

test('private Blob creates one email account, rejects stale resets and keeps older phone logins', async t => {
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
  assert.equal(files.size, 1);
  assert.equal(files.has(accountPath(phone)), false);
  assert.deepEqual(await authenticate(accountPath(email), password), member);
  const replacement = randomUUID();
  assert.ok(await resetPassword(accountPath(email), member.version, replacement));
  assert.equal(await resetPassword(accountPath(email), member.version, password), false);
  assert.equal(await authenticate(accountPath(email), password), undefined);
  assert.equal((await authenticate(accountPath(email), replacement))?.id, member.id);

  const primary = accountPath('older@example.com');
  const phoneKey = accountPath(phone);
  const id = randomUUID();
  const older = { id, role: 'seller', phoneKey, passwordHash: await hash(password, 4) };
  files.set(primary, { body: JSON.stringify(older), tag: randomUUID() });
  files.set(phoneKey, { body: JSON.stringify({ id, primary }), tag: randomUUID() });
  const linked = await authenticate(phoneKey, password);
  assert.equal(linked?.verified, true);
  assert.deepEqual(linked, await authenticate(primary, password));
  assert.ok(await resetPassword(primary, id, replacement));
  assert.equal(await authenticate(phoneKey, password), undefined);
  assert.equal((await authenticate(phoneKey, replacement))?.id, id);
});
