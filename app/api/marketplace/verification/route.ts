import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verificationCookie } from '../../../lib/marketplaceSession';
import {
  failure, pendingVerification, readInput, recovery, reply, saveFlow,
  sendLink, signup, startFlow, verifyEmail, verifyPhone,
} from '../../../lib/marketplaceVerification';

const actions = z.discriminatedUnion('action', [
  signup, recovery,
  z.object({ action: z.literal('resend'), state: z.uuid() }),
  z.object({ action: z.literal('sms'), state: z.uuid(), sessionInfo: z.string().min(1).max(4096), code: z.string().regex(/^\d{6}$/) }),
]);

export async function POST(request: NextRequest) {
  try {
    const result = actions.safeParse(await readInput(request));
    if (!result.success) return reply({ error: 'Check your details and try again.' }, 400);
    const input = result.data;
    if (input.action === 'register' || input.action === 'reset') return await startFlow(request, input);
    const flow = await pendingVerification(request.cookies.get(verificationCookie)?.value);
    if (!flow || input.state !== flow.state) return reply({ error: 'Verification expired. Please start again.' }, 403);
    if (input.action === 'sms' && flow.step === 'phone') {
      await verifyPhone(flow, input.sessionInfo, input.code);
    } else if (input.action === 'resend' && flow.step === 'email') {
      flow.state = randomUUID();
      await sendLink(request, flow);
    } else {
      return reply({ error: 'Complete the current verification step first.' }, 403);
    }
    return await saveFlow(flow);
  } catch (error) { return failure(error); }
}

// Firebase sends the browser back with a single-use code. Never forward it to a page or client script.
export async function GET(request: NextRequest) {
  const redirect = (suffix = '') => {
    const response = NextResponse.redirect(new URL('/verify' + suffix, request.url), 303);
    response.headers.set('Cache-Control', 'private, no-store');
    response.headers.set('Referrer-Policy', 'no-referrer');
    return response;
  };
  const params = request.nextUrl.searchParams;
  const code = params.get('oobCode');
  const flow = await pendingVerification(request.cookies.get(verificationCookie)?.value);
  if (!flow || flow.step !== 'email' || params.get('state') !== flow.state || !code || code.length > 2048) {
    return redirect('?error=link');
  }
  try {
    await verifyEmail(flow, code);
    flow.state = randomUUID();
    return await saveFlow(flow, redirect());
  } catch { return redirect('?error=link'); }
}
