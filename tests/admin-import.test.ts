// Run with npx tsx --test tests/admin-import.test.ts
import assert from 'node:assert/strict';
import test from 'node:test';
import { utils, write } from 'xlsx';
import { buildCsv } from '../app/admin/csv';
import { mapRows, matchColumns, readImportFile } from '../app/admin/importFile';
import { recordName, sections } from '../app/admin/model';
import { mergeColumns, savedColumns } from '../app/admin/recordColumns';

test('sheet IDs never replace application IDs, including in repeated or incomplete columns', async () => {
  const file = new File(["\ufeffID,name,Extra,Name,\r\n42,\"Bay, Inc\",note,Other,\r\n43,North\r\n44,,unused"], 'contacts.csv');
  const { headings, rows } = await readImportFile(file);
  for (const section of sections) {
    const mapped = mapRows(rows, matchColumns(section, headings));
    if (section === 'buyers') {
      assert.deepEqual(mapped, [
        { 'custom:ID': '42', name: 'Bay, Inc', 'custom:Extra': 'note', 'custom:Name (2)': 'Other' },
        { 'custom:ID': '43', name: 'North' }, { 'custom:ID': '44', 'custom:Extra': 'unused' },
      ]);
      continue;
    }
    assert.deepEqual(mapped, section === 'sellers' ? [
      { name: 'Bay, Inc', 'custom:Extra': 'note', 'custom:Name (2)': 'Other' },
      { name: 'North' }, { 'custom:Extra': 'unused' },
    ] : [{ name: 'Bay, Inc' }, { name: 'North' }]);
  }
});

test('maps all eight buyer headings, keeps leading zeros and reuses columns on export', async () => {
  const csv = 'ID,Name,Department,City,Age,Salary_INR,Performance_Score,Join_Date\r\n007,Sam,Sales,Kochi,28,50000,94,2024-03-12';
  const { headings, rows } = await readImportFile(new File([csv], 'buyers.csv'));
  const mapping = matchColumns('buyers', headings);
  assert.equal(mapping.filter(Boolean).length, 8);
  const [buyer] = mapRows(rows, mapping);
  assert.equal(buyer['custom:ID'], '007');
  assert.equal(buyer.name, 'Sam');
  assert.equal(buyer['custom:City'], 'Kochi');
  const exported = buildCsv('buyers', [{ ...buyer, id: 'internal', status: 'Active', name: buyer.name }], mapping);
  const sheet = await readImportFile(new File([exported], 'buyers.csv'));
  assert.deepEqual(mapRows(sheet.rows, matchColumns('buyers', sheet.headings, mapping)), [{...buyer, status: 'Active'}]);
  assert.deepEqual(matchColumns('buyers', ['salary inr', 'PASSWORD'], mapping), ['custom:Salary_INR', '']);
});

test('handles nonstandard extensions, common aliases and escaped phone numbers', async () => {
  const file = new File(["ID\tCOMPANY_NAME\tMobile No.\tEmail ID\tStatus\tPAN Card\n123\tHarbour\t'+123456\tmail@example.org\tActive\tignore"], 'list.data');
  const { headings, rows } = await readImportFile(file);
  assert.deepEqual(mapRows(rows, matchColumns('sellers', headings)), [
    { name: 'Harbour', phone: '+123456', email: 'mail@example.org' },
  ]);
});

test('creates seller columns without a template and still allows remapping or skipping', async () => {
  const { headings, rows } = await readImportFile(new File(['ID;Trading as;Zone\n1;Fleet;West'], 'data.txt'));
  const [seller] = mapRows(rows, matchColumns('sellers', headings));
  assert.deepEqual(seller, { 'custom:Trading as': 'Fleet', 'custom:Zone': 'West' });
  assert.equal(recordName({ ...seller, id: '1', name: '', status: 'Pending' }), 'Fleet');
  assert.deepEqual(mapRows(rows, ['', 'name', 'state']), [{ name: 'Fleet', state: 'West' }]);
  assert.deepEqual(mapRows(rows, ['', '', '']), []);
});

test('reuses columns on repeat uploads and keeps data under duplicate or blank headings', async () => {
  const book = utils.book_new();
  utils.book_append_sheet(book, utils.aoa_to_sheet([
    ['Company', 'Home port', 'Home port', '', 'Empty field'], ['Acme', 'Kochi', 'Goa', '0045'],
  ]));
  const file = new File([write(book, { bookType: 'xlsx', type: 'array' })], 'sellers.xlsx');
  const { headings, rows } = await readImportFile(file);
  const mapping = matchColumns('sellers', headings);
  const saved = mergeColumns('sellers', [], mapping);
  assert.deepEqual(saved, ['name', 'custom:Home port', 'custom:Home port (2)', 'custom:Column 4', 'custom:Empty field']);
  assert.deepEqual(mapRows(rows, mapping), [{
    name: 'Acme', 'custom:Home port': 'Kochi', 'custom:Home port (2)': 'Goa', 'custom:Column 4': '0045',
  }]);
  const next = matchColumns('sellers', ['HOME_PORT', 'home-port', 'Business type'], saved);
  assert.deepEqual(next, ['custom:Home port', 'custom:Home port (2)', 'businessType']);
  assert.deepEqual(mergeColumns('sellers', saved, next), [...saved, 'businessType']);
  assert.deepEqual(savedColumns({ sellerColumns: saved }, 'buyers'), []);
});

test('keeps system, password and document columns out of the seller schema', () => {
  const blocked = ['id', 'Status', 'Password', 'categoryId', 'PAN Card', 'GSTIN certificate', '__proto__', 'constructor'];
  assert.deepEqual(matchColumns('sellers', blocked), blocked.map(() => ''));
  assert.deepEqual(mergeColumns('sellers', [], [...blocked, ...blocked.map(name => 'custom:' + name)]), []);
});

test('seller export and template preserve custom columns and escape spreadsheet formulas', async () => {
  const saved = ['custom:=Rate', 'custom:Notes from port'];
  const row = { id: 'a', name: 'Marine', status: 'Pending', 'custom:=Rate': '=11+1', 'custom:Notes from port': 'Dock, 4\nWest' };
  assert.match(buildCsv('sellers', [], saved), /"'=Rate",Notes from port/);
  assert.doesNotMatch(buildCsv('sellers', [], saved), /,Status/);
  const csv = buildCsv('sellers', [row], saved);
  assert.match(csv, /"'=11\+1"/);
  const { headings, rows } = await readImportFile(new File([csv], 'sellers.csv'));
  assert.deepEqual(mapRows(rows, matchColumns('sellers', headings, saved)), [
    { name: 'Marine', 'custom:=Rate': '=11+1', 'custom:Notes from port': 'Dock, 4\nWest' },
  ]);
});

test('reads the first worksheet, preserving formatted text', async () => {
  for (const bookType of ['xlsx', 'xls', 'ods'] as const) {
    const book = utils.book_new();
    utils.book_append_sheet(book, utils.aoa_to_sheet([['ID', 'Company name', 'Postal Code'], [123, 'Shipyard', '004101']]), 'Sellers');
    utils.book_append_sheet(book, utils.aoa_to_sheet([['Name'], ['Other']]), 'Other');
    const file = new File([write(book, { bookType, type: 'array' })], 'data.' + bookType);
    const { headings, rows } = await readImportFile(file);
    assert.deepEqual(mapRows(rows, matchColumns('sellers', headings)), [{ name: 'Shipyard', pincode: '004101' }]);
  }
});

test('reads partial JSON records without accepting credentials or staff activation', async () => {
  const data = [{ ID: 'owner', email: 'staff@example.org', password: 'ignore', status: 'Active' }, { name: 'Team' }];
  const { headings, rows } = await readImportFile(new File([JSON.stringify(data)], 'data.json'));
  for (const section of ['admins', 'subadmins'] as const) {
    assert.deepEqual(mapRows(rows, matchColumns(section, headings)), [{ email: 'staff@example.org' }, { name: 'Team' }]);
  }
});

test('still catches unreadable files and respects the row and size limits', async () => {
  const file = (data: string) => readImportFile(new File([data], 'upload'));
  await assert.rejects(file('name,email\n'), /data row/);
  await assert.rejects(file('%PDF-1.4\n1 0 obj'), /rows and columns/);
  await assert.rejects(file('name\n' + 'a'.repeat(2 * 1024 * 1024)), /2 MB/);
  await assert.rejects(file('name\n' + 'name\n'.repeat(1001)), /1,000/);
  assert.equal((await file('name\n' + 'name\n'.repeat(1000))).rows.length, 1000);
});
