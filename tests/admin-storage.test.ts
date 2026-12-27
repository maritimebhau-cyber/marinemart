// Set ADMIN_TEST_DATABASE_URL to a local PostgreSQL database, then run with npx tsx --test.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { Client } from 'pg';
import { NextRequest } from 'next/server';
import { mapRows, matchColumns, readImportFile } from '../app/admin/importFile';
import { POST } from '../app/api/admin/workspace/route';
import { GET as privateFile } from '../app/api/admin/files/[filename]/route';
import { GET as publicImage } from '../app/api/product-images/[filename]/route';
import { readBackup } from '../app/lib/adminBackup';
import { readStore, issueSession, sessionName, writeStore, readAdminFile } from '../app/lib/adminStore';
import { db } from '../app/lib/leadStorage';
import { readBuyerCatalog } from '../app/lib/buyerCatalog';

const connectionString = process.env.ADMIN_TEST_DATABASE_URL;
test('PostgreSQL workspace saves, attachments, backups and concurrent edits', { skip: !connectionString }, async () => {
  const url = new URL(connectionString!);
  assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname));
  const client = new Client({ connectionString });
  const schema = 'mm_test_' + randomUUID().replaceAll('-', '');
  await client.connect();
  await client.query('CREATE SCHEMA ' + schema);
  url.searchParams.set('options', '-c search_path=' + schema);
  process.env.DATABASE_URL = url.toString();
  delete process.env.BLOB_STORE_ID;
  delete process.env.BLOB_READ_WRITE_TOKEN;
  process.env.VERCEL = '1';
  process.env.MARINEMART_ADMIN_KEY = randomUUID();
  process.env.MARINEMART_SUPERADMIN_PASSWORD = randomUUID();
  process.env.MARINEMART_SUBADMIN_PASSWORD = randomUUID();
  try {
    assert.equal((await db().query('SELECT current_schema() AS name')).rows[0].name, schema);
    const [first, second] = await Promise.all([readStore(), readStore()]);
    assert.equal(first.revision, 'initial');
    assert.equal(first.sample, false);
    const origin = 'https://example.test';
    const request = (user: string, body: FormData) => new NextRequest(origin + '/api/admin/workspace', {
      method: 'POST', body, headers: { origin, host: 'example.test', cookie: sessionName + '=' + issueSession(first, user) },
    });
    async function update(action: object, form = new FormData(), user = 'owner') {
      form.set('action', JSON.stringify({ ...action, revision: (await readStore()).revision }));
      return POST(request(user, form));
    }
    const rows = [{ name: 'Test seller', status: 'Active', id: 'external' }];
    const subadmin = 'configured-subadmin';
    const imported = await update({ op: 'import', section: 'sellers', rows }, undefined, subadmin);
    assert.equal(imported.status, 200);
    assert.equal((await imported.json()).passwords, undefined);
    const [seller] = (await readStore()).records.sellers;
    assert.notEqual(seller.id, 'external');
    assert.equal(seller.status, 'Pending');
    assert.equal((await update({ op: 'import', section: 'admins', rows }, undefined, subadmin)).status, 403);
    await assert.rejects(writeStore(second, 'settings', 'stale initial write'), { status: 409 });

    // Exercise the same mapping and multipart request as the import dialog.
    const sellerCsv = await readImportFile(new File([
      'Company name,Business type,Verified seller,Responds quickly,Year established,Email address,Home port,Agent code\r\n' +
      '"Bay, Inc",Ship Chandler / Supplier,TRUE,0,Unknown,not supplied,Mumbai,\r\n' +
      'Harbour,manufacturer,Unconfirmed,y,2008,contact@example.org,Kochi,',
    ], 'sellers-template.csv'));
    const columns = matchColumns('sellers', sellerCsv.headings);
    const sellers = mapRows(sellerCsv.rows, columns);
    const uploaded = await update({ op: 'import', section: 'sellers', rows: sellers, columns });
    assert.equal(uploaded.status, 200);
    assert.deepEqual((await uploaded.json()).sellerColumns, columns);
    const loaded = await readStore();
    assert.deepEqual(loaded.sellerColumns, columns);
    const [bay, harbour] = loaded.records.sellers;
    assert.equal(bay['custom:Home port'], 'Mumbai');
    assert.equal(harbour['custom:Home port'], 'Kochi');
    assert.equal(bay.businessType, 'Ship Chandler / Supplier');
    assert.equal(bay.verified, 'Yes');
    assert.equal(bay.quickReply, 'No');
    assert.equal(bay.yearEstablished, 'Unknown');
    assert.equal(bay.email, 'not supplied');
    assert.equal(harbour.businessType, 'Manufacturer');
    assert.equal(harbour.verified, 'Unconfirmed');
    assert.equal(harbour.quickReply, 'Yes');
    assert.equal(bay.status, 'Pending');
    assert.equal(harbour.status, 'Pending');
    const activate = { op: 'status', section: 'sellers', ids: [bay.id], fields: { status: 'Active' } };
    assert.equal((await update(activate)).status, 400);

    // A reviewer can correct other fields without replacing the imported business type.
    const edit = { op: 'save', section: 'sellers', ids: [bay.id], fields: {
      ...bay, category: 'Marine Supply', gstin: '123456789012345', contact: 'Sam', designation: 'Owner',
      phone: '1234567890', state: 'Goa', city: 'Panaji', pincode: '403001', address: '1 Port Road',
    } };
    const invalidEdit = await update(edit);
    assert.match((await invalidEdit.json()).error, /Year established/);
    const corrected = { ...edit, fields: { ...edit.fields, yearEstablished: '2010', email: 'bay@example.org', 'custom:Home port': 'Goa' } };
    const documents = new FormData();
    for (const key of ['gstinCertificate', 'panCard']) documents.set(key, new File(['%PDF-1.4'], key + '.pdf'));
    const edited = await update(corrected, documents);
    assert.equal(edited.status, 200, await edited.text());
    const [updated] = (await readStore()).records.sellers;
    assert.equal(updated.businessType, bay.businessType);
    assert.equal(updated['custom:Home port'], 'Goa');
    assert.equal((await update({ op: 'delete', section: 'sellers', ids: [bay.id] })).status, 200);

    const csv = new File(['Full name,Email ID\r\n"Bay, Inc",bay@example.org\r\nPort,port@example.org'], 'buyers.csv');
    const parsed = await readImportFile(csv);
    const buyers = mapRows(parsed.rows, matchColumns('buyers', parsed.headings));
    const response = await update({ op: 'import', section: 'buyers', rows: buyers });
    assert.equal(response.status, 200);
    const revisionAfterImport = (await response.json()).revision;
    // Read outside the application pool so an in-memory-only save cannot pass.
    const persisted = await client.query(`SELECT data->'records'->'buyers' AS buyers FROM ${schema}.mm_admin_workspace`);
    assert.deepEqual(persisted.rows[0].buyers.map((row: { name: string }) => row.name), ['Bay, Inc', 'Port']);
    const invalid = await update({ op: 'import', section: 'buyers', rows: [buyers[0], { email: 'invalid' }] });
    assert.equal(invalid.status, 400);
    assert.match((await invalid.json()).error, /Row 3/);
    assert.equal((await readStore()).revision, revisionAfterImport);

    // Two uploads start on the same page revision. Replaying one request must not add it twice.
    function submitFromOriginalPage(action: object) {
      const body = new FormData();
      body.set('action', JSON.stringify({ revision: revisionAfterImport, ...action }));
      return POST(request('owner', body));
    }
    const batch = { op: 'import', section: 'buyers', rows: [{ name: 'East', 'custom:ID': '001', 'custom:Region': 'E' }] };
    const other = { ...batch, rows: [{ name: 'West', 'custom:ID': '002', 'custom:REGION': 'W' }] };
    const responses = await Promise.all([batch, other, batch].map(submitFromOriginalPage));
    assert.deepEqual(responses.map(result => result.status), [200, 200, 200]);
    const merged = await readStore();
    const region = merged.buyerColumns!.filter(key => key.toLowerCase() === 'custom:region');
    assert.equal(region.length, 1);
    const importedBuyers = merged.records.buyers.slice(0, 2);
    assert.equal(merged.records.buyers.length, 4);
    assert.deepEqual(importedBuyers.map(row => row[region[0]]).sort(), ['E', 'W']);
    assert.deepEqual(importedBuyers.map(row => row['custom:ID']).sort(), ['001', '002']);
    assert.ok(importedBuyers.every(row => row.id !== row['custom:ID']));
    assert.equal((await submitFromOriginalPage(batch)).status, 200);
    assert.equal((await readStore()).revision, merged.revision);
    assert.equal((await submitFromOriginalPage({ op: 'delete', section: 'buyers', ids: [importedBuyers[0].id] })).status, 409);
    assert.deepEqual(merged.sellerColumns, columns);

    const form = new FormData();
    const png = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]);
    form.set('image', new File([png], 'image.png'));
    const fields = { name: 'Cable', category: 'Equipment', subCategory: 'Lines', minOrder: '2', status: 'Active' };
    assert.equal((await update({ op: 'save', section: 'products', fields }, form)).status, 200);
    const saved = await readStore();
    const [product] = saved.records.products;
    assert.equal((await readBuyerCatalog()).products[0].id, product.id);
    const context = { params: Promise.resolve({ filename: product.image }) };
    assert.equal((await privateFile(new NextRequest(origin), context)).status, 401);
    const image = await publicImage(new Request(origin), context);
    assert.deepEqual(new Uint8Array(await image.arrayBuffer()), png);

    assert.equal((await update({ op: 'backup' })).status, 200);
    const store = await readStore();
    const [backup] = store.backups;
    const snapshot = await readBackup(store, backup.id);
    assert.equal(backup.size, Buffer.byteLength(JSON.stringify(snapshot)) + png.length);
    assert.deepEqual(snapshot.sellerColumns, columns);
    assert.deepEqual(snapshot.buyerColumns, merged.buyerColumns);
    const more = matchColumns('sellers', ['HOME_PORT', 'Dock'], store.sellerColumns);
    const extra = await update({ op: 'import', section: 'sellers', columns: more, rows: mapRows([['Surat', '01']], more) });
    assert.equal(extra.status, 200);
    const extended = await readStore();
    assert.deepEqual(extended.sellerColumns, [...columns, 'custom:Dock']);
    assert.equal(extended.records.sellers[0]['custom:Dock'], '01');
    assert.equal(extended.records.sellers[0].status, 'Pending');
    assert.equal((await update({ op: 'delete', section: 'products', ids: [product.id] })).status, 200);
    assert.equal(await readAdminFile(product.image), undefined);
    assert.equal((await update({ op: 'restore', ids: [backup.id] })).status, 200);
    assert.deepEqual((await readStore()).sellerColumns, columns);
    assert.deepEqual((await readStore()).buyerColumns, merged.buyerColumns);
    assert.deepEqual(await readAdminFile(product.image), Buffer.from(png));
    assert.equal((await update({ op: 'deleteBackup', ids: [backup.id] })).status, 200);
    assert.equal((await readStore()).backups.length, 0);
    assert.deepEqual(await readAdminFile(product.image), Buffer.from(png));
    await assert.rejects(writeStore(saved, 'settings', 'stale update'), { status: 409 });

    const current = await readStore();
    const revision = current.revision;
    await assert.rejects(writeStore(current, 'products', 'duplicate upload', {
      kind: 'files', added: new Map([[product.image, Buffer.from('invalid')]]), removed: [],
    }), { code: '23505' });
    assert.equal((await readStore()).revision, revision);
    assert.deepEqual(await readAdminFile(product.image), Buffer.from(png));
  } finally {
    await db().end();
    await client.query('DROP SCHEMA ' + schema + ' CASCADE');
    await client.end();
  }
});
