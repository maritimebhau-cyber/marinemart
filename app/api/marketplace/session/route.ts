import { NextRequest } from 'next/server';
import { z } from 'zod';
import { accountPath, authenticate, register, resetPassword } from '../../../lib/marketplaceAccounts';
import {
  cookieOptions, issueMarketplaceSession, marketCookie, sessionSeconds, verificationCookie,
} from '../../../lib/marketplaceSession';
import { failure, loginContact, pendingVerification, readInput, reply, throttle } from '../../../lib/marketplaceVerification';

const password = z.string().min(10).max(72).refine(value => Buffer.byteLength(value) <= 72);
const credentials = z.discriminatedUnion('action', [
  z.object({ action: z.literal('login'), contact: loginContact, password }),
  z.object({ action: z.enum(['register', 'reset']), state: z.uuid(), password }),
]);

export async function POST(request: NextRequest) {
  try {
    const input = credentials.safeParse(await readInput(request));
    if (!input.success) return reply({ error: 'Check your details. Passwords need at least 10 characters and at most 72 bytes.' }, 400);
    const data = input.data;
    let account;
    if (data.action === 'login') {
      const key = accountPath(data.contact);
      const clearAttempts = throttle('login:' + key, 8);
      account = await authenticate(key, data.password);
      if (!account) return reply({ error: 'Incorrect email, mobile number or password.' }, 401);
      clearAttempts();
    } else {
      const flow = await pendingVerification(request.cookies.get(verificationCookie)?.value);
      if (!flow || flow.step !== 'password' || data.action !== flow.action || flow.state !== data.state) {
        return reply({ error: 'Complete verification before setting your password.' }, 403);
      }
      if (flow.action === 'reset') {
        const changed = await resetPassword(accountPath(flow.contact), flow.version, data.password);
        if (!changed) return reply({ error: 'No matching account or this reset has expired. Please start again.' }, 409);
        const response = reply({ ok: true });
        response.cookies.set(verificationCookie, '', { ...cookieOptions, maxAge: 0 });
        response.cookies.set(marketCookie, '', { ...cookieOptions, maxAge: 0 });
        return response;
      }
      account = await register(flow, data.password);
      if (!account) return reply({ error: 'This email is already registered. Sign in or reset your password.' }, 409);
    }
    const response = reply({ role: account.role });
    response.cookies.set(marketCookie, await issueMarketplaceSession(account), {
      ...cookieOptions, maxAge: sessionSeconds,
    });
    response.cookies.set(verificationCookie, '', { ...cookieOptions, maxAge: 0 });
    return response;
  } catch (error) { return failure(error); }
}

export async function DELETE(request: NextRequest) {
  if (request.headers.get('origin') !== request.nextUrl.origin) return reply({ error: 'Invalid origin.' }, 403);
  const response = reply({ ok: true });
  for (const name of [marketCookie, verificationCookie, 'mm_seller', 'mm_dealhub']) {
    response.cookies.set(name, '', { ...cookieOptions, maxAge: 0 });
  }
  return response;
}
