import { randomUUID, createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { NextRequest } from 'next/server';
import { defaults, hasFullAccess, type AdminData, type Records } from '../admin/model';
import { readContent } from './maritimeContent';
import { BlobError } from '@vercel/blob';
import { hasHostedStorage, loadFile, loadWorkspace, saveWorkspace, usesBlobStorage, type Changes } from './adminDatabase';
import samples from './adminSamples.json';

export const adminDir = path.join(process.env.MARINEMART_DATA_DIR || path.join(process.cwd(), '.marinemart'), 'admin');
const filename = path.join(adminDir, 'workspace.json');
export const sessionName = 'marinemart_admin';
export type Actor = AdminData['user'];
export type Store = Omit<AdminData, 'user' | 'categories'> & {
  passwords: Record<string, string>;
  recentImports?: string[];
};

export class AdminError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

function emptyStore(sample: boolean): Store {
  const empty: Records = { admins: [], subadmins: [], buyers: [], sellers: [], leads: [], products: [], orders: [] };
  return { revision: 'initial', sample, records: sample ? structuredClone(samples) : empty,
    passwords: {}, settings: { ...defaults }, activity: [], backups: [] };
}

function requireLocalStorage() {
  if (process.env.VERCEL) {
    throw new AdminError('Admin storage is unavailable. Connect private Vercel Blob or PostgreSQL and redeploy.', 503);
  }
}

function readLocalStore(): Store {
  requireLocalStorage();
  if (existsSync(filename)) return JSON.parse(readFileSync(filename, 'utf8'));
  return emptyStore(process.env.NODE_ENV === 'development');
}

export async function readStore(): Promise<Store> {
  if (!hasHostedStorage()) return readLocalStore();
  return await loadWorkspace() ?? emptyStore(false);
}

// Keep the public catalogue available while a new Vercel project is being configured.
export async function publicListings(section: 'sellers' | 'products') {
  if (process.env.VERCEL && !hasHostedStorage()) return [];
  return (await readStore()).records[section].filter(row => row.status === 'Active');
}

export async function readAdminFile(name: string) {
  if (hasHostedStorage()) return loadFile(name);
  requireLocalStorage();
  const file = path.join(adminDir, name);
  return existsSync(file) ? readFileSync(file) : undefined;
}

export async function writeStore(store: Store, section: Store['activity'][number]['section'], action: string, changes?: Changes) {
  const previous = store.revision;
  const conflict = new AdminError('Newer changes exist. Reload to continue.', 409);
  store.revision = randomUUID();
  store.activity.unshift({ at: new Date().toISOString(), section, action });
  store.activity = store.activity.slice(0, 50);
  if (hasHostedStorage()) {
    if (!await saveWorkspace(previous, store, changes)) throw conflict;
    return;
  }
  if (previous !== readLocalStore().revision) throw conflict;
  mkdirSync(adminDir, { recursive: true });
  const temp = path.join(adminDir, store.revision + '.tmp');
  const added: string[] = [];
  let saved = false;
  try {
    if (changes?.kind === 'files') {
      for (const [name, content] of changes.added) {
        writeFileSync(path.join(adminDir, name), content, { flag: 'wx', mode: 0o600 });
        added.push(name);
      }
    }
    writeFileSync(temp, JSON.stringify(store), { flag: 'wx', mode: 0o600 });
    renameSync(temp, filename);
    saved = true;
  } finally {
    const removed = changes?.kind === 'files' ? changes.removed : [];
    for (const file of saved ? removed : added) {
      if (/^[a-f0-9-]{36}\.(jpg|png|pdf)$/.test(file)) {
        try { rmSync(path.join(adminDir, file), { force: true }); }
        catch (error) { console.error('Admin file cleanup failed', error); }
      }
    }
  }
}

export async function publicData(store: Store, user: Actor): Promise<AdminData> {
  const { revision, sample, settings, activity, records } = store;
  const restricted = !hasFullAccess(user.role);
  const categories = (await readContent()).categories.map(({ id, name, image, mediaType, services }) => ({ id, name, image, mediaType, services }));
  const sellers = records.sellers.map(row => {
    const category = categories.find(item => item.id === row.categoryId);
    return category ? { ...row, category: category.name } : row;
  });
  return {
    revision, sample, user, settings, categories, backups: restricted ? [] : store.backups,
    buyerColumns: store.buyerColumns, sellerColumns: store.sellerColumns,
    activity: restricted ? activity.filter(a => !['admins', 'subadmins', 'settings'].includes(a.section)) : activity,
    records: restricted ? { ...records, sellers, admins: [], subadmins: [] } : { ...records, sellers },
  };
}

export function requireOrigin(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get('host')) {
    throw new AdminError('Use the admin panel on this site.', 403);
  }
}

const owner = { id: 'owner', name: 'Super Admin', role: 'superadmin' } as const;
const configuredAccounts = [
  { user: owner, passwordEnv: 'MARINEMART_SUPERADMIN_PASSWORD' },
  { user: { id: 'configured-admin', name: 'Admin', role: 'admin' }, passwordEnv: 'MARINEMART_ADMIN_PASSWORD' },
  { user: { id: 'configured-subadmin', name: 'Sub Admin', role: 'subadmin' }, passwordEnv: 'MARINEMART_SUBADMIN_PASSWORD' },
] as const;

export function configuredLogin(username: string, password: string) {
  const account = configuredAccounts.find(({ user }) => user.role === username);
  const expected = account && process.env[account.passwordEnv];
  return expected && equalSecrets(password, expected) ? account.user.id : undefined;
}

export function localAccess(request: NextRequest) {
  return process.env.NODE_ENV === 'development' && !hasHostedStorage() && !process.env.MARINEMART_ADMIN_KEY &&
    !configuredAccounts.some(account => process.env[account.passwordEnv]) &&
    /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(request.headers.get('host') || '');
}

export function equalSecrets(a: string, b: string) {
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}

export function requireAdminKey() {
  const key = process.env.MARINEMART_ADMIN_KEY;
  if (!key) {
    console.error('Admin sign-in requires MARINEMART_ADMIN_KEY. Set it in the server environment and redeploy.');
    throw new AdminError('Admin sign-in is unavailable. Please contact the site owner.', 503);
  }
  return key;
}

function sign(store: Store, id: string, issued: string) {
  const key = requireAdminKey();
  const account = configuredAccounts.find(({ user }) => user.id === id);
  const password = account ? process.env[account.passwordEnv] : store.passwords[id];
  if (!password) throw new AdminError('Sign in to open the admin panel.', 401);
  return createHmac('sha256', key).update(JSON.stringify([id, issued, password])).digest('hex');
}

export function issueSession(store: Store, id: string) {
  const issued = Date.now().toString();
  return [id, issued, sign(store, id, issued)].join('.');
}

export function actor(request: NextRequest, store: Store): Actor {
  if (localAccess(request)) return { ...owner, local: true };
  const [id, issued, signature] = request.cookies.get(sessionName)?.value.split('.') || [];
  if (id && issued && signature && Date.now() - Number(issued) < store.settings.sessionMinutes * 60000 &&
      equalSecrets(signature, sign(store, id, issued))) {
    const account = configuredAccounts.find(({ user }) => user.id === id);
    if (account) return { ...account.user, local: false };
    for (const group of ['admins', 'subadmins'] as const) {
      const user = store.records[group].find(row => row.id === id && row.status === 'Active');
      if (user && store.passwords[id]) {
        return { id, name: user.name, role: group === 'admins' ? 'admin' : 'subadmin', local: false };
      }
    }
  }
  throw new AdminError('Sign in to open the admin panel.', 401);
}

export function failure(error: unknown) {
  if (error instanceof AdminError) return Response.json({ error: error.message }, { status: error.status });
  if (error instanceof BlobError || (usesBlobStorage() && error instanceof Error && 'code' in error)) {
    console.error('Private admin storage request failed', error.name);
    return Response.json({ error: 'Private storage is unavailable. Refresh to check your records before retrying.' }, { status: 503 });
  }
  if (hasHostedStorage() && error instanceof Error && 'code' in error) {
    console.error('Admin database request failed', error.code);
    return Response.json({ error: 'Admin database unavailable. Check the PostgreSQL connection and table permissions.' }, { status: 503 });
  }
  console.error('Admin request failed', error);
  return Response.json({ error: 'The request failed. Check server storage and try again.' }, { status: 500 });
}
