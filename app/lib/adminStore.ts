import { randomUUID, createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { NextRequest } from 'next/server';
import { defaults, type AdminData, type Records } from '../admin/model';
import { readContent } from './maritimeContent';
import samples from './adminSamples.json';

export const adminDir = path.join(process.env.MARINEMART_DATA_DIR || path.join(process.cwd(), '.marinemart'), 'admin');
const filename = path.join(adminDir, 'workspace.json');
export const sessionName = 'marinemart_admin';
export type Actor = AdminData['user'];
export type Store = Omit<AdminData, 'user' | 'categories'> & { passwords: Record<string, string> };

export class AdminError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

export function readStore(): Store {
  if (existsSync(filename)) return JSON.parse(readFileSync(filename, 'utf8'));
  const sample = process.env.NODE_ENV === 'development';
  const empty: Records = { admins: [], subadmins: [], buyers: [], sellers: [], leads: [], products: [], orders: [] };
  return { revision: 'initial', sample, records: sample ? structuredClone(samples) : empty,
    passwords: {}, settings: defaults, activity: [], backups: [] };
}

export function writeStore(store: Store, section: Store['activity'][number]['section'], action: string) {
  if (store.revision !== readStore().revision) throw new AdminError('Newer changes exist. Reload to continue.', 409);
  store.revision = randomUUID();
  store.activity.unshift({ at: new Date().toISOString(), section, action });
  store.activity = store.activity.slice(0, 50);
  mkdirSync(adminDir, { recursive: true });
  const temp = path.join(adminDir, store.revision + '.tmp');
  writeFileSync(temp, JSON.stringify(store), { flag: 'wx', mode: 0o600 });
  renameSync(temp, filename);
}

export function publicData(store: Store, user: Actor): AdminData {
  const { revision, sample, settings, activity, records } = store;
  const restricted = user.role !== 'admin';
  const categories = readContent().categories.map(({ id, name, image, mediaType, services }) => ({ id, name, image, mediaType, services }));
  const sellers = records.sellers.map(row => {
    const category = categories.find(item => item.id === row.categoryId);
    return category ? { ...row, category: category.name } : row;
  });
  return {
    revision, sample, user, settings, categories, backups: restricted ? [] : store.backups,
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

export function localAccess(request: NextRequest) {
  return process.env.NODE_ENV === 'development' && !process.env.MARINEMART_ADMIN_KEY &&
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
  const password = id === 'configured-subadmin'
    ? process.env.MARINEMART_SUBADMIN_PASSWORD || ''
    : store.passwords[id] || '';
  return createHmac('sha256', key).update(JSON.stringify([id, issued, password])).digest('hex');
}

export function issueSession(store: Store, id: string) {
  const issued = Date.now().toString();
  return [id, issued, sign(store, id, issued)].join('.');
}

export function actor(request: NextRequest, store: Store): Actor {
  const owner = { id: 'owner', name: 'Super Admin', role: 'admin' as const };
  if (localAccess(request)) return { ...owner, local: true };
  const [id, issued, signature] = request.cookies.get(sessionName)?.value.split('.') || [];
  if (id && issued && signature && Date.now() - Number(issued) < store.settings.sessionMinutes * 60000 &&
      equalSecrets(signature, sign(store, id, issued))) {
    if (id === 'owner') return { ...owner, local: false };
    if (id === 'configured-subadmin' && process.env.MARINEMART_SUBADMIN_PASSWORD) {
      return { id, name: 'Sub Admin', role: 'subadmin', local: false };
    }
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
  console.error('Admin request failed', error);
  return Response.json({ error: 'The request failed. Check server storage and try again.' }, { status: 500 });
}
