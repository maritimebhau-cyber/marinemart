import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { resolveService } from '../app/lib/sellerServices';

const materials = 'Shipbuilding materials & semi-finished goods';

test('both shipbuilding URLs show current public seller data independent of homepage services', async t => {
  const dir = await mkdtemp(path.join(tmpdir(), 'marinemart-category-'));
  const previous = process.env;
  process.env = { ...previous, MARINEMART_DATA_DIR: dir };
  for (const key of ['VERCEL', 'DATABASE_URL', 'POSTGRES_URL', 'BLOB_STORE_ID', 'BLOB_READ_WRITE_TOKEN']) {
    delete process.env[key];
  }
  t.after(async () => {
    process.env = previous;
    await rm(dir, { recursive: true, force: true });
  });

  const { readStore, writeStore } = await import('../app/lib/adminStore');
  const { categoryIdForSlug, categorySuppliers } = await import('../app/lib/categoryDirectory');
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
  const suppliers = await categorySuppliers(category);
  assert.deepEqual(suppliers.map(row => row.id), ['short', 'long', 'legacy']);
  assert.deepEqual(suppliers.map(row => row.services), [[materials, 'Custom hulls, steel'], ['Custom hulls, steel'], []]);
  assert.equal(suppliers[0].phone, seller.publicPhone);
  assert.equal(suppliers[0].email, '');
  assert.doesNotMatch(JSON.stringify(suppliers), /private/);

  seller.listedServices = 'New service';
  store.records.sellers[1].status = 'Blocked';
  await writeStore(store, 'sellers', 'Edit test sellers');
  const updated = await categorySuppliers(category);
  assert.deepEqual(updated.map(row => row.services), [['New service'], []]);
  assert.ok(!category.services.includes('New service'));
  assert.deepEqual(await categorySuppliers({ id: 'marine-supply', name: 'Marine Supply' }), []);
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
