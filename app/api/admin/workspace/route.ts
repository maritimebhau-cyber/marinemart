import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { hash } from 'bcryptjs';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { directory, isTeam, sections, type Row, type Section } from '../../../admin/model';
import { actor, adminDir, AdminError, failure, publicData, readStore, requireOrigin, writeStore } from '../../../lib/adminStore';
import { manageBackup, readBackup } from '../../../lib/adminBackup';

import { settings } from '../../../admin/preferences';
import { readContent } from '../../../lib/maritimeContent';
import { toCategorySlug } from '../../../component/Home/marineCategories';

const values = z.record(z.string(), z.string().trim().max(5000));
const action = z.object({
  revision: z.string(),
  op: z.enum(['save', 'delete', 'status', 'import', 'settings', 'backup', 'restore', 'deleteBackup']),
  section: z.enum(sections).optional(),
  ids: z.array(z.string()).max(1000).default([]),
  fields: values.default({}), rows: z.array(values).min(1).max(1000).optional(),
  preferences: settings.optional(), password: z.string().max(72).optional(),
});

function validate(section: Section, fields: Record<string, string>, categories: Map<string, string>,
  { old, importing }: { old?: Row; importing?: boolean }): Row {
  const info = directory[section];
  const row: Row = { id: old?.id || randomUUID(), name: '', status: fields.status || info.statuses[0] };
  if (importing) {
    if (isTeam(section)) row.status = 'Inactive';
    else if (section === 'sellers') row.status = 'Pending';
    else row.status = info.statuses.find(status => status.toLowerCase() === row.status.toLowerCase()) || row.status;
  }
  if (!info.statuses.includes(row.status)) throw new AdminError('Choose a valid status.');
  for (const field of info.fields) {
    let value = field.type === 'file' ? old?.[field.key] || '' : fields[field.key] || '';
    if (importing && value && field.choices) {
      value = field.choices.find(choice => choice.toLowerCase() === value.toLowerCase()) || value;
    }
    if (!importing && !value && field.required && field.type !== 'file') throw new AdminError(`Enter ${field.label.toLowerCase()}.`);
    if (value && field.type === 'email' && !z.email().safeParse(value).success) throw new AdminError('Enter a valid email address.');
    if (value && field.choices && !field.choices.includes(value)) throw new AdminError(`Check ${field.label}.`);
    if (value && field.type === 'number' && (!/^\d+$/.test(value) || (field.key === 'spamScore' && +value > 100))) {
      throw new AdminError(`Check ${field.label}.`);
    }
    row[field.key] = value;
  }
  if (importing && !info.fields.some(field => row[field.key])) throw new AdminError('Match at least one column with data.');
  if (section === 'sellers') row.categoryId = categories.get(row.category.toLowerCase()) || toCategorySlug(row.category);
  if (!importing && section === 'leads' && !row.phone && !row.email) throw new AdminError('Enter a phone number or email address.');
  if (section === 'orders' && row.amount && !/^\d{1,10}(\.\d{1,2})?$/.test(row.amount)) throw new AdminError('Enter an amount such as 125.50.');
  return row;
}

async function attachments(form: FormData, section: Section, row: Row, added: string[]) {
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
      mkdirSync(adminDir, { recursive: true });
      writeFileSync(path.join(adminDir, filename), bytes, { flag: 'wx', mode: 0o600 });
      added.push(filename);
      row[field.key] = filename;
    }
    if (field.required && !row[field.key]) throw new AdminError(`Upload ${field.label}.`);
  }
}

export function GET(request: NextRequest) {
  try {
    const store = readStore();
    const user = actor(request, store);
    const backup = request.nextUrl.searchParams.get('backup');
    if (backup) {
      if (user.role !== 'admin') throw new AdminError('Administrator access required.', 403);
      return Response.json(readBackup(store, backup), { headers: {
        'Cache-Control': 'private, no-store', 'Content-Disposition': 'attachment; filename="marketplace.json"',
      } });
    }
    return Response.json(publicData(store, user), { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) { return failure(error); }
}

export async function POST(request: NextRequest) {
  const added: string[] = [];
  const removed: string[] = [];
  let saved = false;
  try {
    requireOrigin(request);
    const store = readStore();
    const user = actor(request, store);
    if (Number(request.headers.get('content-length')) > 17 * 1024 * 1024) throw new AdminError('Upload is too large.', 413);
    const form = await request.formData();
    const parsed = action.safeParse(JSON.parse(String(form.get('action'))));
    if (!parsed.success) throw new AdminError('Check the form fields and try again.');
    const { revision, op, section, ids, fields, rows, preferences, password } = parsed.data;
    if (revision !== store.revision) throw new AdminError('Another update was saved. Reload before editing again.', 409);
    if (user.role !== 'admin' && (op === 'settings' || (section && isTeam(section)))) {
      throw new AdminError('Administrator access required.', 403);
    }
    if (op === 'backup' || op === 'restore' || op === 'deleteBackup') {
      if (user.role !== 'admin') throw new AdminError('Administrator access required.', 403);
      manageBackup(store, op, ids[0]);
    } else if (op === 'settings' && preferences) {
      store.settings = preferences;
      writeStore(store, 'settings', 'Updated workspace settings');
    } else if (section) {
      const list = store.records[section];
      const selected = list.filter(item => ids.includes(item.id));
      if (ids.length !== selected.length) throw new AdminError('A selected record no longer exists.', 409);
      const first = selected[0];
      if (isTeam(section) && ids.includes(user.id) && (op === 'delete' || fields.status !== 'Active')) {
        throw new AdminError('You cannot remove your own access.');
      }
      let description: string;
      const categories = new Map(section === 'sellers' ? readContent().categories.map(c => [c.name.toLowerCase(), c.id]) : []);
      if (op === 'save') {
        const row = validate(section, fields, categories, { old: first });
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
      } else if (op === 'import' && rows && !ids.length) {
        const emails = new Set([...store.records.admins, ...store.records.subadmins].map(r => r.email.toLowerCase()));
        const references = new Set(store.records.orders.map(r => r.reference));
        const imported = rows.map((entry, index) => {
          try {
            const row = validate(section, entry, categories, { importing: true });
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
        list.unshift(...imported);
        description = `Imported ${rows.length} ${directory[section].title}`;
      } else if (op === 'delete' && first) {
        store.records[section] = list.filter(row => !ids.includes(row.id));
        if (isTeam(section)) for (const id of ids) delete store.passwords[id];
        description = `Removed ${ids.length === 1 ? first.name : ids.length + ' records'}`;
      } else if (op === 'status' && first && directory[section].statuses.includes(fields.status)) {
        if (section === 'sellers' && fields.status === 'Active' && selected.some(row =>
          directory.sellers.fields.some(field => field.required && field.type === 'file' && !row[field.key]))) {
          throw new AdminError('Upload the required seller documents before activation.');
        }
        for (const row of selected) row.status = fields.status;
        description = `Marked ${ids.length === 1 ? first.name : ids.length + ' records'} as ${fields.status}`;
      } else throw new AdminError('Invalid update.');
      for (const field of directory[section].fields.filter(item => item.type === 'file')) {
        for (const previous of selected) {
          const file = previous[field.key];
          if (file && !store.records[section].some(item => item[field.key] === file)) removed.push(file);
        }
      }
      writeStore(store, section, description);
    } else throw new AdminError('Select a section.');
    saved = true;
    return Response.json(publicData(store, user));
  } catch (error) { return failure(error); }
  finally {
    for (const file of saved ? removed : added) {
      if (/^[a-f0-9-]{36}\.(jpg|png|pdf)$/.test(file)) {
        try { rmSync(path.join(adminDir, file), { force: true }); }
        catch (error) { console.error('Admin file cleanup failed', error); }
      }
    }
  }
}
