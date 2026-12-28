import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { NextRequest } from 'next/server';
import { randomUUID } from 'node:crypto';
import { matchSupplierServices, resolveService } from '../app/lib/sellerServices';

const materials = 'Shipbuilding materials & semi-finished goods';

test('both shipbuilding URLs show current public seller data independent of homepage services', async t => {
  const dir = await mkdtemp(path.join(tmpdir(), 'marinemart-category-'));
  const previous = process.env;
  process.env = { ...previous, MARINEMART_DATA_DIR: dir, MARINEMART_ADMIN_KEY: randomUUID(),
    MARINEMART_ADMIN_PASSWORD: randomUUID(), MARINEMART_SUBADMIN_PASSWORD: randomUUID() };
  for (const key of ['VERCEL', 'DATABASE_URL', 'POSTGRES_URL', 'BLOB_STORE_ID', 'BLOB_READ_WRITE_TOKEN']) {
    delete process.env[key];
  }
  t.after(async () => {
    process.env = previous;
    await rm(dir, { recursive: true, force: true });
  });

  const { readStore, writeStore, issueSession, sessionName } = await import('../app/lib/adminStore');
  const { categoryIdForSlug, categoryDirectory } = await import('../app/lib/categoryDirectory');
  const { POST } = await import('../app/api/admin/workspace/route');
  const { readContent } = await import('../app/lib/maritimeContent');
  const id = categoryIdForSlug('shipbuilding');
  assert.equal(id, 'shipbuilding-ship-yard');
  assert.equal(categoryIdForSlug(id), id);
  const category = (await readContent()).categories.find(item => item.id === id)!;
  const store = await readStore();
  const seller = {
    id: 'short', name: 'Harbour Yard', status: 'Active', category: 'Shipbuilding', categoryId: 'shipbuilding',
    listedServices: materials + '\r\n  Custom hulls, steel  \n\nCUSTOM HULLS, STEEL', publicPhone: '+91 1234567890',
    email: 'private@example.org', phone: 'private phone', gstin: 'private id', panCard: 'private.pdf', notes: 'private notes',
  };
  store.records.sellers = [
    seller,
    { ...seller, id: 'long', categoryId: id, category: 'Original category name', listedServices: 'custom hulls, steel' },
    { ...seller, id: 'legacy', categoryId: '', category: category.name, listedServices: '' },
    { ...seller, id: 'other', categoryId: 'dry-docking' },
    { ...seller, id: 'pending', status: 'Pending' },
    { ...seller, id: 'blocked', status: 'Blocked' },
    { ...seller, id: 'deleted', deletedAt: '2026-01-01' },
  ];
  await writeStore(store, 'sellers', 'Add test sellers');
  const { suppliers } = await categoryDirectory(category);
  assert.deepEqual(suppliers.map(row => row.id), ['short', 'long', 'legacy']);
  assert.deepEqual(suppliers.map(row => row.services), [[materials, 'Custom hulls, steel'], ['Custom hulls, steel'], []]);
  assert.equal(suppliers[0].phone, seller.publicPhone);
  assert.equal(suppliers[0].email, '');
  assert.doesNotMatch(JSON.stringify(suppliers), /private/);

  seller.listedServices = 'New service';
  store.records.sellers[1].status = 'Blocked';
  await writeStore(store, 'sellers', 'Edit test sellers');
  const { suppliers: updated } = await categoryDirectory(category);
  assert.deepEqual(updated.map(row => row.services), [['New service'], []]);
  assert.ok(!category.services.includes('New service'));
  const empty = await categoryDirectory({ id: 'marine-supply', name: 'Marine Supply' }, [category]);
  assert.deepEqual(empty.suppliers, []);
  assert.deepEqual(empty.alternatives, [{ id, name: category.name }]);

  store.records.sellers = [{
    ...seller, category: category.name, categoryId: id, listedServices: category.name,
    publicEmail: 'NA', publicPhone: 'NA', city: 'NA', yearEstablished: 'NA', country: 'Canada',
  }];
  await writeStore(store, 'sellers', 'Import category-wide listing');
  const { suppliers: [imported] } = await categoryDirectory(category);
  assert.deepEqual(imported.services, []);
  assert.equal(imported.generalListing, true);
  assert.equal(suppliers[2].generalListing, false);
  assert.equal(imported.country, 'Canada');
  assert.equal(imported.email, '');
  assert.equal(imported.phone, '');
  assert.equal(imported.city, '');
  assert.equal(imported.established, '');

  const pending = { ...seller, status: 'Pending', category: category.name, categoryId: id,
    listedServices: category.name, country: 'Australia', verified: 'Yes', quickReply: 'Yes',
    publicEmail: 'private@example.org', publicPhone: 'private business phone', city: 'private city' };
  store.records.sellers = [pending, { ...pending, id: 'unpublished' },
    { ...pending, id: 'blocked', status: 'Blocked', directoryListed: 'Yes' },
    { ...pending, id: 'deleted', deletedAt: '2026-01-01', directoryListed: 'Yes' }];
  await writeStore(store, 'sellers', 'Import pending companies');
  const change = async (ids: string[], listed: string, actor = 'configured-admin', op = 'sellerListing') => {
    const workspace = await readStore();
    const body = new FormData();
    body.set('action', JSON.stringify({ op, section: 'sellers', ids, revision: workspace.revision,
      fields: op === 'status' ? { status: listed } : { listed } }));
    const cookie = sessionName + '=' + issueSession(workspace, actor);
    return POST(new NextRequest('https://example.test/api/admin/workspace', {
      method: 'POST', body, headers: { origin: 'https://example.test', host: 'example.test', cookie },
    }));
  };
  assert.equal((await change([pending.id], 'Yes', 'configured-subadmin')).status, 403);
  assert.equal((await change([pending.id, 'blocked'], 'Yes')).status, 400);
  assert.deepEqual((await categoryDirectory(category)).suppliers, []);
  assert.equal((await change([pending.id], 'Yes')).status, 200);
  const published = await categoryDirectory(category);
  assert.equal(published.suppliers.length, 1);
  assert.equal(published.suppliers[0].name, pending.name);
  assert.equal(published.suppliers[0].verified, false);
  assert.equal(published.suppliers[0].quickReply, false);
  assert.doesNotMatch(JSON.stringify(published), /private/);
  assert.equal((await readStore()).records.sellers[0].status, 'Pending');
  assert.equal((await change([pending.id], 'Active', 'configured-admin', 'status')).status, 400);
  assert.equal((await change([pending.id], 'No')).status, 200);
  assert.deepEqual((await categoryDirectory(category)).suppliers, []);
  assert.equal((await change([pending.id, 'unpublished'], 'Yes')).status, 200);
  assert.equal((await categoryDirectory(category)).suppliers.length, 2);
  assert.equal((await change([pending.id], 'Blocked', 'configured-admin', 'status')).status, 200);
  assert.equal((await categoryDirectory(category)).suppliers.length, 1);
  assert.equal((await readStore()).records.sellers[0].directoryListed, undefined);
});

test('service filters distinguish a general category listing from a service match', () => {
  const shipyard = { services: [], generalListing: true };
  const steel = { services: [materials], generalListing: false };
  const ferry = { services: ['Ferries'], generalListing: false };
  const blank = { services: [], generalListing: false };
  const all = [shipyard, steel, ferry, blank];
  assert.deepEqual(matchSupplierServices(all, []), { matches: all, general: false });
  assert.deepEqual(matchSupplierServices(all, [materials]), { matches: [steel], general: false });
  assert.deepEqual(matchSupplierServices([shipyard, ferry], [materials]), { matches: [shipyard], general: true });
  assert.deepEqual(matchSupplierServices([ferry, blank], [materials]), { matches: [], general: false });
});

test('service links prefer exact matches and preserve missing or ambiguous filters', () => {
  const short = 'Shipbuilding materials & semi-finished g';
  assert.equal(resolveService(short, [materials]), materials);
  assert.equal(resolveService('  CUSTOM   hulls  ', ['Custom hulls']), 'Custom hulls');
  assert.equal(resolveService(short, [materials, short]), short);
  assert.equal(resolveService(short, [materials, short + 'ears']), short);
  assert.equal(resolveService('Ferries', [materials]), 'Ferries');
  assert.equal(resolveService('   ', [materials]), '');
});
