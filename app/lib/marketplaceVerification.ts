import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { accountPath, lookupMember } from './marketplaceAccounts';
import { cookieOptions, seal, unseal, verificationCookie } from './marketplaceSession';

const email = z.string().trim().toLowerCase().pipe(z.email().max(254));
const phone = z.string().regex(/^\+[1-9]\d{7,14}$/).refine(value => !value.startsWith('+91') || /^\+91\d{10}$/.test(value));
// Existing members can still sign in with a previously linked number and password.
export const loginContact = z.union([email, phone]);
export const signup = z.object({
  action: z.literal('register'), name: z.string().trim().min(2).max(80),
  role: z.enum(['buyer', 'seller']), email, next: z.string().max(512).nullish(),
});
export const recovery = z.object({ action: z.literal('reset'), contact: email });
type Flow = (z.infer<typeof signup> | (z.infer<typeof recovery> & { version: string })) & {
  state: string;
  step: 'email' | 'password';
  exp: number;
};

export async function pendingVerification(value?: string) {
  const flow = await unseal<Flow>(verificationCookie, value);
  // Expire in-flight SMS challenges and phone resets from the previous flow.
  if (!flow || (flow.step !== 'email' && flow.step !== 'password') || !email.safeParse(flowEmail(flow)).success) return null;
  return flow;
}

export function flowEmail(flow: Flow) {
  return flow.action === 'reset' ? flow.contact : flow.email;
}

export function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export async function saveFlow(flow: Flow, response: NextResponse = reply({ ok: true })) {
  const token = await seal(verificationCookie, flow, flow.exp);
  response.cookies.set(verificationCookie, token, { ...cookieOptions, expires: new Date(flow.exp * 1000) });
  return response;
}

export class VerificationError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

export function failure(error: unknown) {
  if (error instanceof VerificationError) return reply({ error: error.message }, error.status);
  return reply({ error: 'Account services are unavailable. Please try again later.' }, 503);
}

export async function readInput(request: NextRequest) {
  if (request.headers.get('origin') !== request.nextUrl.origin) throw new VerificationError('Invalid origin.', 403);
  if (!request.headers.get('content-type')?.startsWith('application/json') ||
      Number(request.headers.get('content-length')) > 8192) throw new VerificationError('Invalid request.');
  const body = await request.text();
  if (body.length > 8192) throw new VerificationError('Invalid request.');
  try { return JSON.parse(body) as unknown; } catch { throw new VerificationError('Invalid request.'); }
}

const limits = new Map<string, { count: number; until: number }>();

export function throttle(key: string, limit: number, seconds = 60) {
  const now = Date.now();
  for (const [name, item] of limits) if (now >= item.until) limits.delete(name);
  const bucket = limits.get(key) ?? { count: 0, until: now + seconds * 1000 };
  limits.set(key, bucket);
  if (++bucket.count > limit) throw new VerificationError('Please wait a minute before trying again.', 429);
  return () => limits.delete(key);
}

// Only a local development server can connect to the Firebase Auth emulator.
function emulatorOrigin() {
  if (process.env.NODE_ENV !== 'development' || process.env.VERCEL) return;
  const address = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  if (address && /^127\.0\.0\.1:\d{1,5}$/.test(address)) return 'http://' + address;
}

async function firebase(method: 'sendOobCode' | 'signInWithEmailLink', body: object) {
  const emulator = emulatorOrigin();
  const apiKey = emulator ? 'demo-key' : process.env.FIREBASE_API_KEY;
  if (!apiKey) throw new VerificationError('Email verification is not set up yet. Please try again later.', 503);
  const host = emulator ? emulator + '/identitytoolkit.googleapis.com' : 'https://identitytoolkit.googleapis.com';
  const response = await fetch(host + '/v1/accounts:' + method + '?key=' + encodeURIComponent(apiKey), {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    cache: 'no-store', signal: AbortSignal.timeout(12000),
  });
  const data = await response.json();
  if (!response.ok) {
    if (response.status === 429 || /TOO_MANY_ATTEMPTS|QUOTA_EXCEEDED/.test(data.error?.message)) {
      throw new VerificationError('Too many verification requests. Please try again later.', 429);
    }
    if (method === 'sendOobCode') throw new VerificationError('We couldn’t send the verification email. Please try again later.', 503);
    throw new VerificationError('This email link is invalid or expired. Request a new link.');
  }
  return data;
}

export async function sendLink(request: NextRequest, flow: Flow) {
  const address = flowEmail(flow);
  throttle('link:' + accountPath(address), 1);
  // Hostinger translates the request origin to Vercel. Return to the host that owns the cookie.
  const host = request.headers.get('x-marinemart-host');
  const origin = host === 'marine-mart.com' || host === 'www.marine-mart.com' ? 'https://' + host : request.nextUrl.origin;
  const url = new URL('/api/marketplace/verification', origin);
  url.searchParams.set('state', flow.state);
  await firebase('sendOobCode', {
    requestType: 'EMAIL_SIGNIN', email: address, continueUrl: url.href, canHandleCodeInApp: true,
  });
}

export async function startFlow(request: NextRequest, input: z.infer<typeof signup> | z.infer<typeof recovery>) {
  const state = randomUUID();
  const exp = Math.floor(Date.now() / 1000) + 15 * 60;
  const flow: Flow = input.action === 'register'
    ? { ...input, step: 'email', state, exp }
    : { ...input, step: 'email', state, exp,
        version: (await lookupMember(accountPath(input.contact)))?.version ?? randomUUID() };
  await sendLink(request, flow);
  return saveFlow(flow);
}

export async function verifyEmail(flow: Flow, code: string) {
  const email = flowEmail(flow);
  const result = await firebase('signInWithEmailLink', { email, oobCode: code });
  if (!result.idToken || result.email?.toLowerCase() !== email) throw new VerificationError('Invalid email link.');
  flow.step = 'password';
}
