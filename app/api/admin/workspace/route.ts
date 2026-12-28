import { createHash, randomUUID } from 'node:crypto';
import { hash } from 'bcryptjs';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { canAccessSection, directory, hasFullAccess, isSuperAdmin, isTeam, sections, subadminScopes, type Field, type Row, type Section, type SubadminScope } from '../../../admin/model';
import { columnProperty, isCustomKey, mergeColumns, normalizeHeading, savedColumns } from '../../../admin/recordColumns';
import { actor, AdminError, failure, publicData, readStore, requireOrigin, writeStore, type Store } from '../../../lib/adminStore';
import { manageBackup, readBackup } from '../../../lib/adminBackup';

import { settings } from '../../../admin/preferences';
import { readContent } from '../../../lib/maritimeContent';
import { toCategorySlug } from '../../../component/Home/marineCategories';
import { sellerCategory, sellerListingFields } from '../../../lib/sellerServices';

const values = z.record(z.string(), z.string().trim().max(5000));
const action = z.object({
  revision: z.string(),
  op: z.enum(['save', 'delete', 'status', 'sellerListing', 'import', 'settings', 'backup', 'restore', 'deleteBackup']),
  section: z.enum(sections).optional(),
  ids: z.array(z.string()).max(1000).default([]),
  fields: values.default({}), rows: z.array(values).min(1).max(1000).optional(),
  columns: z.array(z.string()).optional(),
  preferences: settings.optional(), password: z.string().max(72).optional(),
});

function normalizePermissions(value: string | undefined): SubadminScope[] {
  return [...new Set((value || '').split(',').filter((item): item is SubadminScope =>
    (subadminScopes as readonly string[]).includes(item)))];
}

function canSubadminSetStatus(section: Section, selected: Row[], status: string) {
  if (section === 'leads') return directory.leads.statuses.includes(status);
  if (section === 'products') return ['Active', 'Inactive'].includes(status) && selected.every(row => row.status === 'Pending');
  if (section === 'sellers') return ['Active', 'Blocked'].includes(status) && selected.every(row => row.status === 'Pending');
  return false;
}

function importValue(field: Field, value: string) {
  if (field.key === 'verified' || field.key === 'quickReply') {
    if (/^(y|true|1)$/i.test(value)) return 'Yes';
    if (/^(n|false|0)$/i.test(value)) return 'No';
  }
  return field.choices?.find(choice => choice.toLowerCase() === value.toLowerCase()) ?? value;
}

function validate(section: Section, fields: Record<string, string>, categories: Map<string, string>,
  { old, importing, custom = [] }: { old?: Row; importing?: boolean; custom?: string[] }): Row {
  const info = directory[section];
  const row: Row = { id: old?.id || randomUUID(), name: '', status: fields.status || info.statuses[0] };
  if (importing) {
    if (isTeam(section)) row.status = 'Inactive';
    else if (section === 'sellers') row.status = 'Pending';
    else row.status = info.statuses.find(status => status.toLowerCase() === row.status.toLowerCase()) || row.status;
  }
  if (!info.statuses.includes(row.status)) throw new AdminError('Choose a valid status.');
  for (const field of info.fields) {
    const raw = field.type === 'file' ? old?.[field.key] || '' : fields[field.key] || '';
    const value = importing ? importValue(field, raw) : raw;
    row[field.key] = value;
    // Pending sellers can keep spreadsheet values for review in the editor.
    if (importing && section === 'sellers') continue;
    if (!importing && !value && field.required && field.type !== 'file') throw new AdminError(`Enter ${field.label.toLowerCase()}.`);
    if (value && field.type === 'email' && !z.email().safeParse(value).success) throw new AdminError('Enter a valid email address.');
    if (value && field.choices && value !== old?.[field.key] && !field.choices.includes(value)) throw new AdminError(`Check ${field.label}.`);
    if (value && field.type === 'number' && (!/^\d+$/.test(value) || (field.key === 'spamScore' && +value > 100))) {
      throw new AdminError(`Check ${field.label}.`);
    }
  }
  for (const key of custom) {
    const value = fields[key] ?? old?.[key];
    if (value) row[key] = value;
  }
  if (importing && !info.fields.some(field => row[field.key]) && !custom.some(key => row[key])) {
    throw new AdminError('Match at least one column with data.');
  }
  if (section === 'sellers' || section === 'products') {
    row.categoryId = old?.category === row.category && old.categoryId
      ? old.categoryId
      : categories.get(row.category.toLowerCase()) || toCategorySlug(row.category);
  }
  if (!importing && section === 'leads' && !row.phone && !row.email) throw new AdminError('Enter a phone number or email address.');
  if (section === 'orders' && row.amount && !/^\d{1,10}(\.\d{1,2})?$/.test(row.amount)) throw new AdminError('Enter an amount such as 125.50.');
  return row;
}

async function appendImport(store: Store, section: Section, rows: Record<string, string>[], columns?: string[]) {
  const property = columnProperty(section);
  const existing = savedColumns(store, section);
  // A concurrent upload may already have created these columns with different capitalization.
  const known = new Map(existing.filter(isCustomKey).map(key => [normalizeHeading(key), key]));
  const canonical = (key: string) => isCustomKey(key) ? known.get(normalizeHeading(key)) ?? key : key;
  const mapped = mergeColumns(section, existing, (columns ?? rows.flatMap(Object.keys)).map(canonical));
  if (property) store[property] = mapped;
  const custom = mapped.filter(isCustomKey);
  const categories = new Map(section === 'sellers' || section === 'products'
    ? (await readContent()).categories.map(c => [c.name.toLowerCase(), c.id]) : []);
  const emails = new Set([...store.records.admins, ...store.records.subadmins].map(r => r.email.toLowerCase()));
  const references = new Set(store.records.orders.map(r => r.reference));
  const imported = rows.map((entry, index) => {
    try {
      const fields = known.size ? Object.fromEntries(Object.entries(entry).map(([key, value]) => [canonical(key), value])) : entry;
      const row = validate(section, fields, categories, { importing: true, custom });
      if (isTeam(section) && row.email) {
        const email = row.email.toLowerCase();
        if (emails.has(email)) throw new AdminError('This email is already assigned to a team member.');
        emails.add(email);
      }
      if (section === 'orders' && row.reference) {
        if (references.has(row.reference)) throw new AdminError('Use a unique order number.');
        references.add(row.reference);
      }
      return row;
    } catch (error) {
      if (error instanceof AdminError) throw new AdminError('Row ' + (index + 2) + ': ' + error.message);
      throw error;
    }
  });
  store.records[section].unshift(...imported);
}

async function attachments(form: FormData, section: Section, row: Row, added: Map<string, Buffer>) {
  for (const field of directory[section].fields.filter(item => item.type === 'file')) {
    if (form.has('remove-' + field.key)) row[field.key] = '';
    const file = form.get(field.key);
    if (file instanceof File && file.size > 0) {
      if (file.size > 5 * 1024 * 1024) throw new AdminError('Files must be smaller than 5 MB each.');
      const bytes = Buffer.from(await file.arrayBuffer());
      const sig = bytes.subarray(0, 8).toString('hex');
      const ext = sig.startsWith('ffd8ff') ? 'jpg' : sig === '89504e470d0a1a0a' ? 'png'
        : section === 'sellers' && sig.startsWith('255044462d') ? 'pdf' : '';
      if (!ext) throw new AdminError('Choose a JPEG or PNG image, or a PDF for seller documents.');
      const filename = randomUUID() + '.' + ext;
      added.set(filename, bytes);
      row[field.key] = filename;
    }
    if (field.required && !row[field.key]) throw new AdminError(`Upload ${field.label}.`);
  }
}

export async function GET(request: NextRequest) {
  try {
    const store = await readStore();
    const user = actor(request, store);
    const backup = request.nextUrl.searchParams.get('backup');
    if (backup) {
      if (!hasFullAccess(user.role)) throw new AdminError('Administrator access required.', 403);
      return Response.json(await readBackup(store, backup), { headers: {
        'Cache-Control': 'private, no-store', 'Content-Disposition': 'attachment; filename="marketplace.json"',
      } });
    }
    return Response.json(await publicData(store, user), { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) { return failure(error); }
}

export async function POST(request: NextRequest) {
  const added = new Map<string, Buffer>();
  const removed: string[] = [];
  try {
    requireOrigin(request);
    let store = await readStore();
    let user = actor(request, store);
    if (Number(request.headers.get('content-length')) > 17 * 1024 * 1024) throw new AdminError('Upload is too large.', 413);
    const form = await request.formData();
    const parsed = action.safeParse(JSON.parse(String(form.get('action'))));
    if (!parsed.success) throw new AdminError('Check the form fields and try again.');
    const { revision, op, section, ids, fields, rows, columns, preferences, password } = parsed.data;
    const canAppend = op === 'import' && section && columnProperty(section) && rows && !ids.length;
    if (!canAppend && revision !== store.revision) throw new AdminError('Another update was saved. Reload before editing again.', 409);
    if (!hasFullAccess(user.role) && (op === 'settings' || (section && isTeam(section)))) {
      throw new AdminError('Administrator access required.', 403);
    }
    if (section && !canAccessSection(user, section)) throw new AdminError('This account does not have access to that section.', 403);
    if (user.role === 'subadmin' && op === 'import') throw new AdminError('Sub-admins cannot import records.', 403);
    if (user.role === 'admin' && section === 'subadmins' && op !== 'save') {
      throw new AdminError('Admins can only assign permissions to an existing sub-admin.', 403);
    }
    if (op === 'import' && section && rows && !ids.length) {
      // Bind retries to the original request. A fresh, intentional upload has a new revision.
      const key = createHash('sha256').update(JSON.stringify([user.id, revision, section, columns, rows])).digest('hex');
      for (let attempt = 0; ; attempt++) {
        if (canAppend && store.recentImports?.includes(key)) break;
        await appendImport(store, section, rows, columns);
        if (canAppend) store.recentImports = [key, ...(store.recentImports ?? [])].slice(0, 50);
        try {
          await writeStore(store, section, `Imported ${rows.length} ${directory[section].title}`, undefined, user.name);
          break;
        } catch (error) {
          if (!canAppend || !(error instanceof AdminError) || error.status !== 409) throw error;
          // Discard the rejected snapshot. Never resubmit it over another editor's changes.
          store = await readStore();
          user = actor(request, store);
          if (store.recentImports?.includes(key)) break;
          if (attempt >= 2) throw new AdminError('Could not save the import. Your file is still selected. Try Import again.', 409);
        }
      }
    } else if (op === 'backup' || op === 'restore' || op === 'deleteBackup') {
      if (!hasFullAccess(user.role)) throw new AdminError('Administrator access required.', 403);
      await manageBackup(store, op, ids[0], user.name);
    } else if (op === 'settings' && preferences) {
      if (!hasFullAccess(user.role)) throw new AdminError('Administrator access required.', 403);
      store.settings = preferences;
      await writeStore(store, 'settings', 'Updated workspace settings', undefined, user.name);
    } else if (section) {
      if (section === 'subadmins' && ids.length === 1 && ids[0] === 'configured-subadmin' && process.env.MARINEMART_SUBADMIN_PASSWORD) {
        if (op !== 'save' || Object.keys(fields).some(key => key !== 'permissions') || !('permissions' in fields)) {
          throw new AdminError('The configured sub-admin can only receive permission changes here.', 403);
        }
        store.rolePermissions ??= {};
        store.rolePermissions['configured-subadmin'] = normalizePermissions(fields.permissions).join(',');
        await writeStore(store, section, `Updated permissions for Configured Sub-admin`, undefined, user.name);
        return Response.json(await publicData(store, user));
      }
      const list = store.records[section];
      const selected = list.filter(item => ids.includes(item.id));
      if (ids.length !== selected.length) throw new AdminError('A selected record no longer exists.', 409);
      const first = selected[0];
      if (!canAccessSection(user, section)) throw new AdminError('This account does not have access to that section.', 403);
      if (user.role === 'subadmin' && (op === 'import' || (op === 'delete' && !(section === 'leads' && user.permissions.includes('moderation'))))) {
        throw new AdminError('This sub-admin permission allows review and status updates only.', 403);
      }
      if (user.role === 'subadmin' && op === 'save') throw new AdminError('This sub-admin permission allows review and status updates only.', 403);
      if (user.role === 'admin' && section === 'subadmins') {
        if (op !== 'save' || !first || ids.length !== 1 || Object.keys(fields).some(key => key !== 'permissions') || !('permissions' in fields)) {
          throw new AdminError('Admins can only assign permissions to an existing sub-admin.', 403);
        }
        first.permissions = normalizePermissions(fields.permissions).join(',');
        await writeStore(store, section, `Updated permissions for ${first.name}`, undefined, user.name);
        return Response.json(await publicData(store, user));
      }
      if (isTeam(section) && !isSuperAdmin(user.role)) {
        throw new AdminError('Only the Super Admin can create, remove or edit staff accounts.', 403);
      }
      if (isTeam(section) && ids.includes(user.id) && (op === 'delete' || fields.status !== 'Active')) {
        throw new AdminError('You cannot remove your own access.');
      }
      let description: string;
      const maritime = section === 'sellers' || section === 'products' ? (await readContent()).categories : [];
      const categories = new Map(maritime.map(c => [c.name.toLowerCase(), c.id]));
      if (op === 'sellerListing') {
        if (!hasFullAccess(user.role)) throw new AdminError('Administrator access required.', 403);
        if (section !== 'sellers' || !first || !['Yes', 'No'].includes(fields.listed) ||
          selected.some(row => row.status !== 'Pending' || row.deletedAt)) {
          throw new AdminError('Select pending sellers to update their category listings.');
        }
        const publish = fields.listed === 'Yes';
        // A pending import can have a directory entry before its account documents arrive.
        // Only the listing fields can be edited here. Activation still requires a full review.
        const edits = Object.keys(fields).filter(key => key !== 'listed');
        if (edits.length) {
          if (selected.length !== 1 || edits.some(key => !sellerListingFields.includes(key))) {
            throw new AdminError('Edit one seller listing at a time using only public listing fields.');
          }
          for (const key of edits) first[key] = fields[key];
          if ('category' in fields) first.categoryId = categories.get(first.category.toLowerCase()) || '';
        }
        for (const row of selected) {
          if (publish || edits.length) {
            const category = sellerCategory(row, maritime);
            if (!row.name?.trim() || !category) {
              throw new AdminError('Enter a company name and select a maritime category.');
            }
            row.categoryId = category.id;
          }
          row.directoryListed = fields.listed;
        }
        description = edits.length ? `Updated listing for ${first.name}` :
          `${publish ? 'Published' : 'Hid'} ${selected.length} pending seller listings`;
      } else if (op === 'save') {
        const custom = savedColumns(store, section).filter(isCustomKey);
        const row = validate(section, fields, categories, { old: first, custom });
        if (section === 'sellers' && first?.directoryListed === 'No' && row.status !== 'Active') {
          row.directoryListed = 'No';
        }
        if (section === 'subadmins') row.permissions = normalizePermissions(fields.permissions).join(',');
        if (section === 'products' && user.role === 'superadmin') row.status = 'Active';
        if (section === 'orders' && list.some(item => item.reference === row.reference && item.id !== row.id)) {
          throw new AdminError('Use a unique order number.');
        }
        if (isTeam(section)) {
          if ([...store.records.admins, ...store.records.subadmins].some(other =>
            other.id !== row.id && other.email.toLowerCase() === row.email.toLowerCase())) {
            throw new AdminError('This email is already assigned to a team member.');
          }
          if (password) {
            const policy = store.settings;
            if (password.length < policy.minPassword || Buffer.byteLength(password) > 72 ||
              (policy.requireNumbers && !/\d/.test(password)) || (policy.requireUppercase && !/[A-Z]/.test(password)) ||
              (policy.requireSpecial && !/[^a-zA-Z0-9]/.test(password))) throw new AdminError('Check the password requirements.');
            store.passwords[row.id] = await hash(password, 12);
          }
        }
        await attachments(form, section, row, added);
        if (first) list[list.indexOf(first)] = row;
        else list.unshift(row);
        description = `${first ? 'Updated' : 'Added'} ${row.name}`;
      } else if (op === 'delete' && first) {
        if (selected.some(row => row.status === 'Deleted')) throw new AdminError('This record is already in Deleted.');
        for (const row of selected) {
          row.deletedStatus = row.status;
          // An explicitly hidden seller stays hidden when restored to Pending.
          if (row.directoryListed === 'Yes') delete row.directoryListed;
          row.deletedAt = new Date().toISOString();
          row.deletedBy = user.name;
          row.status = 'Deleted';
        }
        description = `Soft-deleted ${ids.length === 1 ? first.name : ids.length + ' records'}`;
      } else if (op === 'status' && first && (directory[section].statuses.includes(fields.status) || fields.status === '__restore__')) {
        if (fields.status === '__restore__' && selected.some(row => row.status !== 'Deleted')) throw new AdminError('Only deleted records can be restored.');
        if (user.role === 'subadmin' && !canSubadminSetStatus(section, selected, fields.status)) {
          throw new AdminError('This status change is outside the assigned review permissions.', 403);
        }
        const targetStatus = fields.status === '__restore__' ? first.deletedStatus || directory[section].statuses[0] : fields.status;
        if (section === 'sellers' && targetStatus === 'Active' && selected.some(row =>
          directory.sellers.fields.some(field => field.required && field.type === 'file' && !row[field.key]))) {
          throw new AdminError('Upload the required seller documents before activation.');
        }
        for (const row of selected) {
          row.status = fields.status === '__restore__' ? row.deletedStatus || directory[section].statuses[0] : targetStatus;
          if (row.status === 'Active' || (row.status === 'Blocked' && row.directoryListed === 'Yes')) delete row.directoryListed;
          delete row.deletedAt;
          delete row.deletedBy;
          delete row.deletedStatus;
        }
        description = fields.status === '__restore__'
          ? `Restored ${ids.length === 1 ? first.name : ids.length + ' records'}`
          : `Marked ${ids.length === 1 ? first.name : ids.length + ' records'} as ${fields.status}`;
      } else throw new AdminError('Invalid update.');
      for (const field of directory[section].fields.filter(item => item.type === 'file')) {
        for (const previous of selected) {
          const file = previous[field.key];
          if (file && !store.records[section].some(item => item[field.key] === file)) removed.push(file);
        }
      }
      await writeStore(store, section, description, { kind: 'files', added, removed }, user.name);
    } else throw new AdminError('Select a section.');
    return Response.json(await publicData(store, user));
  } catch (error) { return failure(error); }
}
