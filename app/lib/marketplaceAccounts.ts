import { createHash, randomUUID } from 'node:crypto';
import { mkdir, open, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { compare, hash } from 'bcryptjs';
import { blobConflict, cleanupBlobs, publishJson, readPrivateBlob, usesBlobStorage } from './privateBlob';
import type { MarketplaceRole } from './marketplaceRole';

type Account = {
  id: string;
  role: MarketplaceRole;
  passwordHash: string;
  // Accounts created before contact verification only have the three fields above.
  name?: string;
  phoneKey?: string;
  version?: string;
};
type PhoneIndex = { id: string; primary: string };
type Stored = { data: Account | PhoneIndex; etag?: string };
export type Member = { key: string; version: string; id: string; role: MarketplaceRole; name?: string; verified: boolean };

// Marketplace sign-ups never grant access to imported records or staff accounts.
export function accountPath(contact: string) {
  const id = createHash('sha256').update(contact).digest('hex');
  return 'marketplace/accounts/' + id + '.json';
}

function localPath(key: string) {
  if (process.env.VERCEL) throw new Error('Private account storage is not configured');
  return path.join(process.env.MARINEMART_DATA_DIR || '.marinemart', key);
}

async function read(key: string): Promise<Stored | undefined> {
  if (usesBlobStorage()) {
    const blob = await readPrivateBlob(key);
    if (blob) return { data: await blob.body.json(), etag: blob.etag };
    return;
  }
  try {
    return { data: JSON.parse(await readFile(localPath(key), 'utf8')) };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
    throw error;
  }
}

async function create(key: string, data: Stored['data']) {
  const body = JSON.stringify(data);
  try {
    if (usesBlobStorage()) {
      await publishJson(key, body);
    } else {
      const file = localPath(key);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, body, { flag: 'wx', mode: 0o600 });
    }
    return true;
  } catch (error) {
    if (blobConflict(error, true) || (error as NodeJS.ErrnoException).code === 'EEXIST') return false;
    throw error;
  }
}

function member(key: string, account: Account): Member {
  const { id, role, name, version = id } = account;
  return { key, version, id, role, name, verified: Boolean(account.phoneKey) };
}

async function resolveAccount(key: string) {
  const record = await read(key);
  if (!record) return;
  if ('passwordHash' in record.data) return { key, account: record.data, etag: record.etag };
  const { id, primary } = record.data;
  const target = await read(primary);
  // A phone reservation alone must never point at another user's account.
  if (target && 'passwordHash' in target.data && target.data.id === id && target.data.phoneKey === key) {
    return { key: primary, account: target.data, etag: target.etag };
  }
}

export async function lookupMember(key: string) {
  const record = await resolveAccount(key);
  if (record) return member(record.key, record.account);
}

export async function register(details: { email: string; phone: string; name: string; role: MarketplaceRole }, password: string) {
  const key = accountPath(details.email);
  const phoneKey = accountPath(details.phone);
  if (await read(key)) return;
  const account: Account = {
    id: randomUUID(), name: details.name, role: details.role, phoneKey, passwordHash: await hash(password, 12),
  };
  // Reserve the phone first. Publishing the primary record activates both logins together.
  const reserved = await create(phoneKey, { primary: key, id: account.id });
  if (!reserved) {
    // A previous attempt may have stopped between the two writes. Only the
    // same verified pair can resume it, without replacing an existing account.
    const index = (await read(phoneKey))?.data;
    if (!index || !('primary' in index) || index.primary !== key) return;
    account.id = index.id;
  }
  if (await create(key, account)) return member(key, account);
  // An overlapping attempt for the same pair may have won. Keep its index.
  const winner = await read(key);
  if (reserved && winner && winner.data.id !== account.id) {
    if (usesBlobStorage()) await cleanupBlobs([phoneKey]);
    else await unlink(localPath(phoneKey));
  }
}

export async function authenticate(key: string, password: string) {
  const record = await resolveAccount(key);
  if (record && await compare(password, record.account.passwordHash)) return member(record.key, record.account);
}

export async function resetPassword(key: string, version: string, password: string) {
  const record = await resolveAccount(key);
  if (!record || member(record.key, record.account).version !== version) return false;
  const body = JSON.stringify({ ...record.account, passwordHash: await hash(password, 12), version: randomUUID() });
  if (usesBlobStorage()) {
    if (!record.etag) throw new Error('Missing account revision');
    try { await publishJson(record.key, body, record.etag); }
    catch (error) {
      if (blobConflict(error, false)) return false;
      throw error;
    }
  } else {
    // Serialize competing resets and let readers see only a complete password record.
    const file = localPath(record.key);
    const temp = file + '.reset';
    const lock = await open(temp, 'wx', 0o600);
    let published = false;
    try {
      await lock.writeFile(body);
      await lock.close();
      if ((await lookupMember(record.key))?.version !== version) return false;
      await rename(temp, file);
      published = true;
    } finally {
      await lock.close();
      if (!published) await unlink(temp).catch(() => {});
    }
  }
  return true;
}
