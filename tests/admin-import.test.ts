// Run with npx tsx --test tests/admin-import.test.ts
import assert from 'node:assert/strict';
import test from 'node:test';
import { utils, write } from 'xlsx';
import { mapRows, matchColumns, readImportFile } from '../app/admin/importFile';
import { sections } from '../app/admin/model';

test('every admin section accepts extra, repeated and missing columns without importing IDs', async () => {
  const file = new File(["\ufeffID,name,Extra,Name,\r\n42,\"Bay, Inc\",note,Other,\r\n43,North\r\n44,,unused"], 'contacts.csv');
  const { headings, rows } = await readImportFile(file);
  for (const section of sections) {
    assert.deepEqual(mapRows(rows, matchColumns(section, headings)), [{ name: 'Bay, Inc' }, { name: 'North' }]);
  }
});

test('handles nonstandard extensions, common aliases and escaped phone numbers', async () => {
  const file = new File(["ID\tCOMPANY_NAME\tMobile No.\tEmail ID\tStatus\tPAN Card\n123\tHarbour\t'+123456\tmail@example.org\tActive\tignore"], 'list.data');
  const { headings, rows } = await readImportFile(file);
  assert.deepEqual(mapRows(rows, matchColumns('sellers', headings)), [
    { name: 'Harbour', phone: '+123456', email: 'mail@example.org' },
  ]);
});

test('allows manual mapping for custom columns without creating blank records', async () => {
  const { headings, rows } = await readImportFile(new File(['ID;Trading as;Zone\n1;Fleet;West'], 'data.txt'));
  assert.deepEqual(mapRows(rows, matchColumns('sellers', headings)), []);
  assert.deepEqual(mapRows(rows, ['', 'name', 'state']), [{ name: 'Fleet', state: 'West' }]);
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
