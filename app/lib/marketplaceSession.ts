import { createHash } from 'node:crypto';
import { cache } from 'react';
import { EncryptJWT, jwtDecrypt, type JWTPayload } from 'jose';
import { lookupMember, type Member } from './marketplaceAccounts';

export const marketCookie = 'mm_marketplace';
export const verificationCookie = 'mm_verification';
export const sessionSeconds = 7 * 24 * 60 * 60;
export const cookieOptions = {
  httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/',
};

function cookieKey(purpose: string) {
  const key = process.env.MARINEMART_SESSION_KEY || process.env.MARINEMART_ADMIN_KEY;
  if (!key) throw new Error('Marketplace sessions are not configured');
  return createHash('sha256').update(purpose + ':' + key).digest();
}

export function seal(purpose: string, payload: JWTPayload, expires: number) {
  return new EncryptJWT(payload).setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
    .setAudience(purpose).setExpirationTime(expires).encrypt(cookieKey(purpose));
}

export async function unseal<T>(purpose: string, value?: string) {
  if (!value) return null;
  const result = await jwtDecrypt<T>(value, cookieKey(purpose), {
    audience: purpose, requiredClaims: ['exp'], keyManagementAlgorithms: ['dir'], contentEncryptionAlgorithms: ['A256GCM'],
  }).catch(() => null);
  return result?.payload ?? null;
}

export function issueMarketplaceSession({ key, version }: Member) {
  return seal(marketCookie, { key, version }, Math.floor(Date.now() / 1000) + sessionSeconds);
}

// After password recovery, older cookies no longer match the stored account version.
export const marketplaceSession = cache(async (value?: string) => {
  const data = await unseal<{ key: string; version: string }>(marketCookie, value);
  if (!data) return null;
  const account = await lookupMember(data.key);
  if (!account || account.version !== data.version) return null;
  const { id, role, name, verified } = account;
  return { id, role, name, verified };
});
