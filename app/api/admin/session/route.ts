import { NextRequest, NextResponse } from 'next/server';
import { compare } from 'bcryptjs';
import { AdminError, equalSecrets, failure, issueSession, readStore, requireOrigin, sessionName } from '../../../lib/adminStore';

const attempts = new Map<string, { expires: number; count: number }>();

export async function POST(request: NextRequest) {
  try {
    requireOrigin(request);
    const key = process.env.MARINEMART_ADMIN_KEY;
    if (!key) throw new AdminError('Set MARINEMART_ADMIN_KEY on the server to enable sign-in.', 403);
    if (Number(request.headers.get('content-length')) > 4096) throw new AdminError('Invalid login.');
    const body = await request.json();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const now = Date.now();
    for (const [name, entry] of attempts) if (entry.expires < now) attempts.delete(name);
    const bucket = attempts.get(email) || { expires: now + 60000, count: 0 };
    if (bucket.count >= 8) throw new AdminError('Too many attempts. Try again in a minute.', 429);
    attempts.set(email, { ...bucket, count: bucket.count + 1 });
    const store = readStore();
    const staff = [...store.records.admins, ...store.records.subadmins]
      .find(row => row.email?.toLowerCase() === email && row.status === 'Active');
    const id = email ? staff?.id : 'owner';
    const valid = id && (id === 'owner' ? equalSecrets(password, key)
      : store.passwords[id] && await compare(password, store.passwords[id]));
    if (!id || !valid) throw new AdminError('Check your sign-in details.', 401);
    attempts.delete(email);
    const response = NextResponse.json({ ok: true });
    response.cookies.set(sessionName, issueSession(store, id), {
      path: '/', httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict',
      maxAge: store.settings.sessionMinutes * 60,
    });
    return response;
  } catch (error) { return failure(error); }
}

export async function DELETE(request: NextRequest) {
  try {
    requireOrigin(request);
    const response = NextResponse.json({ ok: true });
    response.cookies.delete(sessionName);
    return response;
  } catch (error) { return failure(error); }
}
