import { randomUUID, createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { NextRequest } from 'next/server';
import { defaults, subadminScopes, type AdminData, type Records, type SubadminScope } from '../admin/model';
import { readContent } from './maritimeContent';
import { isPublicSeller, sellerCategory } from './sellerServices';
import { BlobError } from '@vercel/blob';
import { hasHostedStorage, loadFile, loadWorkspace, saveWorkspace, usesBlobStorage, type Changes } from './adminDatabase';
import samples from './adminSamples.json';

export const adminDir = path.join(process.env.MARINEMART_DATA_DIR || path.join(process.cwd(), '.marinemart'), 'admin');
const filename = path.join(adminDir, 'workspace.json');
export const sessionName = 'marinemart_admin';
export type Actor = AdminData['user'];
export type Store = Omit<AdminData, 'user' | 'categories'> & {
  passwords: Record<string, string>;
  rolePermissions?: Record<string, string>;
  recentImports?: string[];
};

export class AdminError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

function emptyStore(sample: boolean): Store {
  const empty: Records = { admins: [], subadmins: [], buyers: [], sellers: [], leads: [], products: [], orders: [] };
  return { revision: 'initial', sample, records: sample ? structuredClone(samples) : empty,
    passwords: {}, rolePermissions: {}, settings: { ...defaults }, activity: [], backups: [] };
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
  return (await readStore()).records[section].filter(row =>
    section === 'sellers' ? isPublicSeller(row) : !row.deletedAt && row.status === 'Active');
}

export async function readAdminFile(name: string) {
  if (hasHostedStorage()) return loadFile(name);
  requireLocalStorage();
  const file = path.join(adminDir, name);
  return existsSync(file) ? readFileSync(file) : undefined;
}

export async function writeStore(store: Store, section: Store['activity'][number]['section'], action: string, changes?: Changes, actorName?: string) {
  const previous = store.revision;
  const conflict = new AdminError('Newer changes exist. Reload to continue.', 409);
  store.revision = randomUUID();
  store.activity.unshift({ at: new Date().toISOString(), section, action, ...(actorName ? { actor: actorName } : {}) });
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

export async function logAdminAction(action: string, actorName: string) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const store = await readStore();
    try {
      await writeStore(store, 'settings', action, undefined, actorName);
      return;
    } catch (error) {
      if (!(error instanceof AdminError) || error.status !== 409 || attempt === 2) throw error;
    }
  }
}

export async function publicData(store: Store, user: Actor): Promise<AdminData> {
  const { revision, sample, settings, activity, records } = store;
  const categories = (await readContent()).categories.map(({ id, name, image, mediaType, services }) => ({ id, name, image, mediaType, services }));
  const sellers = records.sellers.map(row => {
    const category = sellerCategory(row, categories);
    return category ? { ...row, categoryId: category.id, category: category.name } : row;
  });
  const subadmins = [...records.subadmins];
  if (user.role !== 'subadmin' && process.env.MARINEMART_SUBADMIN_PASSWORD && !subadmins.some(row => row.id === 'configured-subadmin')) {
    subadmins.unshift({ id: 'configured-subadmin', name: 'Configured Sub-admin', email: '', phone: '', role: 'Environment account', designation: '',
      status: 'Active', permissions: store.rolePermissions?.['configured-subadmin'] || '' });
  }
  const scopedRecords: Records = user.role !== 'subadmin' ? { ...records, sellers, subadmins, ...(user.role === 'admin' ? { admins: [] } : {}) } : {
    buyers: [],
    sellers: user.permissions.includes('verification') ? sellers.filter(row => !row.deletedAt) : [],
    products: user.permissions.includes('catalog') ? records.products.filter(row => !row.deletedAt).map(row => ({ ...row, uploadedBy: '' })) : [],
    orders: user.permissions.includes('finance') ? records.orders.filter(row => !row.deletedAt).map(row => redactPrivateFields(row, ['name', 'email', 'phone', 'address', 'contact'])) : [],
    leads: user.permissions.includes('moderation') ? records.leads.filter(row => !row.deletedAt).map(row => redactPrivateFields(row, ['name', 'email', 'phone', 'address', 'contact'])) : [],
    admins: [], subadmins: [],
  };
  const scopedUser = {
    ...user,
    permissions: user.role === 'subadmin' ? user.permissions : [],
  };
  return {
    revision, sample, user: scopedUser, settings: user.role === 'subadmin' ? { ...defaults } : settings, categories, backups: user.role === 'subadmin' ? [] : store.backups,
    buyerColumns: user.role === 'subadmin' ? [] : store.buyerColumns,
    sellerColumns: user.role === 'subadmin' && !user.permissions.includes('verification') ? [] : store.sellerColumns,
    activity: user.role === 'subadmin' ? [] : activity,
    records: scopedRecords,
  };
}

function redactPrivateFields(row: AdminData['records']['leads'][number], keys: string[]) {
  const copy = { ...row };
  const hadName = Boolean(copy.name);
  for (const key of Object.keys(copy)) {
    if (keys.includes(key) || /(?:email|phone|address|contact)/i.test(key)) copy[key] = '';
  }
  if (keys.includes('name') && hadName) copy.name = 'Masked user';
  return copy;
}

export function requireOrigin(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get('host')) {
    throw new AdminError('Use the admin panel on this site.', 403);
  }
}

const owner = { id: 'owner', name: 'Super Admin', role: 'superadmin', permissions: [] as SubadminScope[] } as const;
const configuredAccounts = [
  { user: owner, passwordEnv: 'MARINEMART_SUPERADMIN_PASSWORD' },
  { user: { id: 'configured-admin', name: 'Admin', role: 'admin', permissions: [] as SubadminScope[] }, passwordEnv: 'MARINEMART_ADMIN_PASSWORD' },
  { user: { id: 'configured-subadmin', name: 'Sub Admin', role: 'subadmin', permissions: [] as SubadminScope[] }, passwordEnv: 'MARINEMART_SUBADMIN_PASSWORD' },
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

function permissionList(value: string | undefined): SubadminScope[] {
  return [...new Set((value || '').split(',').filter((item): item is SubadminScope =>
    (subadminScopes as readonly string[]).includes(item)))];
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
    if (account) return {
      ...account.user,
      permissions: account.user.role === 'subadmin' ? permissionList(store.rolePermissions?.[id]) : [],
      local: false,
    };
    for (const group of ['admins', 'subadmins'] as const) {
      const user = store.records[group].find(row => row.id === id && row.status === 'Active');
      if (user && store.passwords[id]) {
        const permissions = group === 'subadmins' ? permissionList(user.permissions) : [];
        return { id, name: user.name, role: group === 'admins' ? 'admin' : 'subadmin', local: false, permissions };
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
