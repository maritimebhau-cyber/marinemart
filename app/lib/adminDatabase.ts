import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { PoolClient } from 'pg';
import { db } from './leadStorage';
import { loadBlobFile, loadBlobWorkspace, saveBlobWorkspace } from './adminBlob';
import type { Store } from './adminStore';

// Keep the admin workspace on Blob even if a database is later added for leads.
export const usesBlobStorage = () => Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
export const hasHostedStorage = () => usesBlobStorage() || Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL);

export type Changes =
  | { kind: 'files'; added: Map<string, Buffer>; removed: string[] }
  | { kind: 'backup'; id: string; files: string[]; snapshot: Buffer }
  | { kind: 'restore'; id: string; files: string[] }
  | { kind: 'deleteBackup'; id: string };

export async function loadWorkspace(): Promise<Store | undefined> {
  if (usesBlobStorage()) return loadBlobWorkspace();
  const query = 'SELECT data FROM mm_admin_workspace WHERE id = 1';
  const pool = db();
  try {
    return (await pool.query<{ data: Store }>(query)).rows[0]?.data;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== '42P01') throw error;
    // Only install the schema when missing. Existing deployments need no DDL permissions.
    const schema = await readFile(path.join(process.cwd(), 'db', 'admin.sql'), 'utf8');
    await pool.query(schema);
    return (await pool.query<{ data: Store }>(query)).rows[0]?.data;
  }
}

export async function loadFile(name: string, scope = 'live'): Promise<Buffer | undefined> {
  if (usesBlobStorage()) return loadBlobFile(name, scope);
  const result = await db().query<{ content: Buffer }>(
    'SELECT content FROM mm_admin_files WHERE scope = $1 AND name = $2', [scope, name]);
  return result.rows[0]?.content;
}

async function applyChanges(client: PoolClient, changes: Changes) {
  if (changes.kind === 'files') {
    for (const [name, content] of changes.added) {
      await client.query("INSERT INTO mm_admin_files (scope, name, content) VALUES ('live', $1, $2)", [name, content]);
    }
    if (changes.removed.length) {
      await client.query("DELETE FROM mm_admin_files WHERE scope = 'live' AND name = ANY($1::text[])", [changes.removed]);
    }
    return;
  }

  if (changes.kind === 'deleteBackup') {
    await client.query('DELETE FROM mm_admin_files WHERE scope = $1', [changes.id]);
    return;
  }
  const backup = changes.kind === 'backup';
  if (backup) {
    await client.query("INSERT INTO mm_admin_files (scope, name, content) VALUES ($1, 'records.json', $2)",
      [changes.id, changes.snapshot]);
  } else {
    await client.query("DELETE FROM mm_admin_files WHERE scope = 'live'");
  }
  const result = await client.query(
    `INSERT INTO mm_admin_files (scope, name, content)
     SELECT $1, name, content FROM mm_admin_files WHERE scope = $2 AND name = ANY($3::text[])`,
    [backup ? changes.id : 'live', backup ? 'live' : changes.id, changes.files]);
  if (result.rowCount !== new Set(changes.files).size) throw new Error('Missing file in admin snapshot.');
}

// The revision check and every file change commit together, even across separate function instances.
export async function saveWorkspace(previous: string, store: Store, changes?: Changes): Promise<boolean> {
  if (usesBlobStorage()) return saveBlobWorkspace(previous, store, changes);
  const client = await db().connect();
  try {
    await client.query('BEGIN');
    if (changes?.kind === 'backup') {
      const size = await client.query(
        "SELECT sum(octet_length(content)) AS bytes FROM mm_admin_files WHERE scope = 'live' AND name = ANY($1::text[])",
        [changes.files]);
      store.backups[0].size += Number(size.rows[0].bytes);
    }
    const saved = previous === 'initial'
      ? await client.query(`INSERT INTO mm_admin_workspace (id, data) VALUES (1, $1)
          ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data WHERE mm_admin_workspace.data->>'revision' = 'initial'`, [store])
      : await client.query("UPDATE mm_admin_workspace SET data = $1 WHERE id = 1 AND data->>'revision' = $2", [store, previous]);
    if (!saved.rowCount) {
      await client.query('ROLLBACK');
      return false;
    }
    if (changes) await applyChanges(client, changes);
    await client.query('COMMIT');
    return true;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
