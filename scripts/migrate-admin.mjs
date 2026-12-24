// Run explicitly from the project root, with writes to the file workspace paused.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { Client } from 'pg';

const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (!connectionString) throw new Error('Set DATABASE_URL or POSTGRES_URL first.');
const directory = path.resolve(process.env.MARINEMART_DATA_DIR || '.marinemart', 'admin');
const workspace = JSON.parse(await readFile(path.join(directory, 'workspace.json'), 'utf8'));
if (workspace.sample && !['127.0.0.1', 'localhost', '[::1]'].includes(new URL(connectionString).hostname)) {
  throw new Error('This workspace contains development samples. Keep it in a local database.');
}
const client = new Client({ connectionString, connectionTimeoutMillis: 8000 });

async function copyFiles(scope, folder, records) {
  const names = new Set([
    ...records.products.map(row => row.image),
    ...records.sellers.flatMap(row => [row.gstinCertificate, row.panCard, row.shopCertificate]),
  ].filter(Boolean));
  for (const name of names) {
    if (!/^[a-f0-9-]{36}\.(jpg|png|pdf)$/.test(name)) throw new Error('Invalid attachment filename.');
    const content = await readFile(path.join(folder, name));
    await client.query('INSERT INTO mm_admin_files (scope, name, content) VALUES ($1, $2, $3)', [scope, name, content]);
  }
}

try {
  await client.connect();
  await client.query('BEGIN');
  await client.query(await readFile(new URL('../db/admin.sql', import.meta.url), 'utf8'));
  const result = await client.query(
    'INSERT INTO mm_admin_workspace (id, data) VALUES (1, $1) ON CONFLICT DO NOTHING', [workspace]);
  if (!result.rowCount) throw new Error('The destination already has an admin workspace. Nothing was changed.');
  await copyFiles('live', directory, workspace.records);
  for (const { id } of workspace.backups) {
    if (!/^[a-f0-9-]{36}$/.test(id)) throw new Error('Invalid backup identifier.');
    const folder = path.join(directory, 'backups', id);
    const content = await readFile(path.join(folder, 'records.json'));
    await client.query("INSERT INTO mm_admin_files (scope, name, content) VALUES ($1, 'records.json', $2)", [id, content]);
    await copyFiles(id, folder, JSON.parse(content.toString('utf8')).records);
  }
  await client.query('COMMIT');
  console.log('Copied the admin workspace, attachments and backups. Original files are unchanged.');
} catch (error) {
  await client.query('ROLLBACK').catch(() => {});
  console.error('Migration failed.', error.code || error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
