import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { NextRequest } from 'next/server';
import { randomUUID } from 'node:crypto';
import { categoryIdForSlug, matchSupplierServices, resolveService, sellerCategory } from '../app/lib/sellerServices';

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
  const { categoryDirectory } = await import('../app/lib/categoryDirectory');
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
    { ...seller, id: 'hidden', status: 'Pending', directoryListed: 'No' },
    { ...seller, id: 'incomplete', status: 'Pending', name: '', contact: 'private name' },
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
  assert.deepEqual(empty.services, []);

  store.records.sellers = [{
    ...seller, category: category.name, categoryId: id, listedServices: category.name,
    publicEmail: 'NA', publicPhone: 'NA', city: 'NA', yearEstablished: 'NA', country: 'Canada',
  }];
  await writeStore(store, 'sellers', 'Import category-wide listing');
  const { suppliers: [imported] } = await categoryDirectory(category);
  assert.deepEqual(imported.services, []);
  assert.deepEqual(matchSupplierServices([imported], [materials]), []);
  assert.equal(imported.country, 'Canada');
  assert.equal(imported.email, '');
  assert.equal(imported.phone, '');
  assert.equal(imported.city, '');
  assert.equal(imported.established, '');

  const pending = { ...seller, status: 'Pending', category: category.name, categoryId: id,
    listedServices: category.name, country: 'Australia', verified: 'Yes', quickReply: 'Yes',
    publicEmail: 'private@example.org', publicPhone: 'private business phone', city: 'private city' };
  store.records.sellers = [pending, { ...pending, id: 'unpublished', directoryListed: 'No' },
    { ...pending, id: 'blocked', status: 'Blocked', directoryListed: 'Yes' },
    { ...pending, id: 'deleted', deletedAt: '2026-01-01', directoryListed: 'Yes' }];
  await writeStore(store, 'sellers', 'Import pending companies');
  const change = async (ids: string[], listed: string, actor = 'configured-admin', op = 'sellerListing', fields = {}) => {
    const workspace = await readStore();
    const body = new FormData();
    body.set('action', JSON.stringify({ op, section: 'sellers', ids, revision: workspace.revision,
      fields: op === 'status' ? { status: listed } : { listed, ...fields } }));
    const cookie = sessionName + '=' + issueSession(workspace, actor);
    return POST(new NextRequest('https://example.test/api/admin/workspace', {
      method: 'POST', body, headers: { origin: 'https://example.test', host: 'example.test', cookie },
    }));
  };
  assert.equal((await change([pending.id], 'No', 'configured-subadmin')).status, 403);
  assert.equal((await change([pending.id, 'blocked'], 'No')).status, 400);
  // Existing pending companies with no visibility flag appear without an admin action.
  const published = await categoryDirectory(category);
  assert.equal(published.suppliers.length, 1);
  assert.equal(published.suppliers[0].name, pending.name);
  assert.equal(published.suppliers[0].country, 'Australia');
  assert.deepEqual(published.suppliers[0].services, []);
  assert.equal(published.suppliers[0].verified, false);
  assert.equal(published.suppliers[0].quickReply, false);
  assert.doesNotMatch(JSON.stringify(published), /private/);
  assert.equal((await readStore()).records.sellers[0].status, 'Pending');
  assert.equal((await change([pending.id], 'Active', 'configured-admin', 'status')).status, 400);
  assert.equal((await change([pending.id], 'No')).status, 200);
  assert.equal((await readStore()).records.sellers[0].directoryListed, 'No');
  assert.equal((await change([pending.id], '', 'configured-admin', 'delete')).status, 200);
  assert.equal((await change([pending.id], '__restore__', 'configured-admin', 'status')).status, 200);
  assert.deepEqual((await categoryDirectory(category)).suppliers, []);
  assert.equal((await change([pending.id, 'unpublished'], 'Yes')).status, 200);
  assert.equal((await categoryDirectory(category)).suppliers.length, 2);
  assert.equal((await change([pending.id], 'Blocked', 'configured-admin', 'status')).status, 200);
  assert.equal((await categoryDirectory(category)).suppliers.length, 1);
  assert.equal((await readStore()).records.sellers[0].directoryListed, undefined);

  const engineering = (await readContent()).categories.find(item => item.id === 'marine-engineering-repair')!;
  const edit = (fields: Record<string, string>) => change(['unpublished'], 'Yes', 'configured-admin', 'sellerListing', fields);
  assert.equal((await edit({ status: 'Active' })).status, 400);
  assert.equal((await edit({ publicEmail: 'bad@example.org' })).status, 400);
  assert.equal((await edit({ category: 'No such category' })).status, 400);
  assert.equal((await edit({ name: 'Harbour Repairs', category: engineering.name, country: 'India',
    businessType: 'Service provider', listedServices: 'Afloat repairs\nEngine testing' })).status, 200);
  assert.deepEqual((await categoryDirectory(category)).suppliers, []);
  const moved = await categoryDirectory(engineering);
  assert.deepEqual(moved.services, ['Afloat repairs', 'Engine testing']);
  assert.equal(moved.suppliers[0].name, 'Harbour Repairs');
  assert.equal(moved.suppliers[0].type, 'Service provider');
  assert.equal(moved.suppliers[0].country, 'India');
  assert.doesNotMatch(JSON.stringify(moved), /private/);
  const saved = (await readStore()).records.sellers[1];
  assert.equal(saved.categoryId, engineering.id);
  assert.equal(saved.status, 'Pending');
  assert.equal(saved.publicEmail, pending.publicEmail);
  assert.equal((await edit({ listedServices: 'Hull repairs' })).status, 200);
  assert.deepEqual((await categoryDirectory(engineering)).services, ['Hull repairs']);
  assert.equal((await change(['unpublished'], 'No')).status, 200);
  assert.deepEqual(await categoryDirectory(engineering), { suppliers: [], services: [], hasListings: false });

  // Exercise the same import operation as Manage Seller with category-wide listings.
  const current = await readStore();
  const body = new FormData();
  body.set('action', JSON.stringify({
    op: 'import', section: 'sellers', revision: current.revision,
    rows: [
      { name: 'Harbour Shipyard', businessType: category.name, category: category.name,
        listedServices: category.name, country: 'Argentina', publicPhone: 'private number' },
      { name: 'Repair Shop', category: engineering.name, listedServices: 'Afloat repairs', country: 'India' },
      { name: 'Unassigned', category: 'Unmatched category' },
    ],
  }));
  const response = await POST(new NextRequest('https://example.test/api/admin/workspace', {
    method: 'POST', body, headers: { origin: 'https://example.test', host: 'example.test',
      cookie: sessionName + '=' + issueSession(current, 'configured-admin') },
  }));
  assert.equal(response.status, 200);
  const [yard, shop] = (await readStore()).records.sellers;
  assert.equal(yard.status, 'Pending');
  assert.equal(shop.status, 'Pending');
  const shipyards = await categoryDirectory(category);
  assert.deepEqual(shipyards.suppliers.map(row => row.name), ['Harbour Shipyard']);
  assert.equal(shipyards.suppliers[0].phone, '');
  assert.deepEqual((await categoryDirectory(engineering)).suppliers.map(row => row.name), ['Repair Shop']);
  assert.deepEqual((await categoryDirectory(engineering)).services, ['Afloat repairs']);

  await t.test('Dry Docking stays empty until assigned a public seller and follows subadmin review', async () => {
    const { categories } = await readContent();
    const docking = categories.find(item => item.id === 'dry-docking')!;
    const directory = () => categoryDirectory(docking, categories);
    const empty = { suppliers: [], services: [], hasListings: true };
    assert.deepEqual(await directory(), empty);
    const all = await categoryDirectory(docking, categories, true);
    assert.deepEqual(all.suppliers.map(row => row.categoryId), [category.id, engineering.id]);

    const workspace = await readStore();
    workspace.rolePermissions = { 'configured-subadmin': 'verification' };
    await writeStore(workspace, 'subadmins', 'Assign seller verification');
    assert.equal((await change([shop.id], 'Yes', 'configured-admin', 'sellerListing', {
      category: docking.name, listedServices: 'Tank cleaning',
    })).status, 200);
    const listed = await directory();
    assert.deepEqual(listed.suppliers.map(row => row.id), [shop.id]);
    assert.deepEqual(listed.services, ['Tank cleaning']);
    assert.deepEqual((await categoryDirectory(engineering, categories)).suppliers, []);

    assert.equal((await change([shop.id], 'Blocked', 'configured-subadmin', 'status')).status, 200);
    assert.deepEqual(await directory(), empty);
    assert.deepEqual((await categoryDirectory(category, categories)).suppliers.map(row => row.id), [yard.id]);
  });
});

test('seller filters and directory resolve imported labels and preserve explicit category IDs', () => {
  const marine = { id: 'marine-engineering-repair', name: 'Marine Engineering & Repair' };
  const other = { id: 'dry-docking', name: 'Dock services' };
  const categories = [marine, other];
  assert.equal(sellerCategory({ category: ' Marine Engineering AND Repair ' }, categories), marine);
  assert.equal(sellerCategory({ category: 'Dock services' }, categories), other);
  assert.equal(sellerCategory({ category: marine.name, categoryId: 'dry-docking' }, categories), other);
  assert.equal(sellerCategory({ category: 'Ship repairs' }, categories), undefined);
});

test('service filters only return sellers offering at least one selected service', () => {
  const shipyard = { services: [] };
  const steel = { services: [materials] };
  const ferry = { services: ['Ferries'] };
  const all = [shipyard, steel, ferry];
  assert.deepEqual(matchSupplierServices(all, []), all);
  assert.deepEqual(matchSupplierServices(all, [materials]), [steel]);
  assert.deepEqual(matchSupplierServices(all, [materials, 'ferries']), [steel, ferry]);
  assert.deepEqual(matchSupplierServices([shipyard, ferry], [materials]), []);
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
