import { BlobError, BlobPreconditionFailedError, del, get, head, put } from '@vercel/blob';
import type { Changes } from './adminDatabase';
import type { Store } from './adminStore';

const workspacePath = 'admin/workspace.json';
const options = { access: 'private', addRandomSuffix: false } as const;
const filePath = (name: string) => 'admin/files/' + name;
const backupPath = (id: string) => 'admin/backups/' + id + '.json';

// Files have immutable, server-generated UUIDs. Backups reference the same files
// so a restore never changes an attachment while another request is reading it.
type BackupFiles = Record<string, string[]>;
type Workspace = { store: Store; backupFiles: BackupFiles };
type Version = { etag: string; backupFiles: BackupFiles; paths: Set<string> };
const versions = new WeakMap<Store, Version>();

function references(store: Store, backupFiles: BackupFiles) {
  const names = [
    ...store.records.products.map(row => row.image),
    ...store.records.sellers.flatMap(row => [row.gstinCertificate, row.panCard, row.shopCertificate]),
    ...Object.values(backupFiles).flat(),
  ];
  return new Set([...names.filter(Boolean).map(filePath), ...Object.keys(backupFiles).map(backupPath)]);
}

async function read(path: string) {
  const result = await get(path, { access: 'private', useCache: false });
  if (!result) return;
  if (result.statusCode !== 200) throw new BlobError('Unexpected storage response.');
  return { body: new Response(result.stream), etag: result.blob.etag };
}

export async function loadBlobWorkspace() {
  const result = await read(workspacePath);
  if (!result) return;
  const { store, backupFiles }: Workspace = await result.body.json();
  if (!result.etag || !store?.revision || !backupFiles) throw new BlobError('Incomplete workspace.');
  versions.set(store, { etag: result.etag, backupFiles, paths: references(store, backupFiles) });
  return store;
}

export async function loadBlobFile(name: string, scope: string) {
  const result = await read(scope === 'live' ? filePath(name) : backupPath(scope));
  if (result) return Buffer.from(await result.body.arrayBuffer());
}

async function cleanup(paths: string[]) {
  if (!paths.length) return;
  try { await del(paths); }
  catch { console.error('Could not remove unused private admin files.'); }
}

async function publishWorkspace(body: string, version?: Version) {
  const json = { ...options, contentType: 'application/json' };
  if (!version) return put(workspacePath, body, { ...json, allowOverwrite: false });
  try {
    return await put(workspacePath, body, { ...json, ifMatch: version.etag });
  } catch (error) {
    if (!(error instanceof BlobPreconditionFailedError)) throw error;
    // get() exposes the HTTP ETag, which can be quoted differently from the write API's tag.
    // Only retry with the metadata spelling of the same tag, never with a newer version.
    const { etag } = await head(workspacePath);
    const unquote = (tag: string) => tag.replace(/^(?:W\/)?"([^"]+)"$/, '$1');
    if (!etag || etag === version.etag || unquote(etag) !== unquote(version.etag)) throw error;
    return put(workspacePath, body, { ...json, ifMatch: etag });
  }
}

export async function saveBlobWorkspace(previous: string, store: Store, changes?: Changes) {
  const version = versions.get(store);
  if (!version && previous !== 'initial') return false;
  const backupFiles = { ...version?.backupFiles };
  const staged: string[] = [];
  try {
    if (changes?.kind === 'files') {
      for (const [name, content] of changes.added) {
        const path = filePath(name);
        await put(path, content, options);
        staged.push(path);
      }
    } else if (changes?.kind === 'backup') {
      const path = backupPath(changes.id);
      await put(path, changes.snapshot, options);
      staged.push(path);
      backupFiles[changes.id] = changes.files;
    } else if (changes?.kind === 'deleteBackup') {
      delete backupFiles[changes.id];
    }
  } catch (error) {
    await cleanup(staged);
    throw error;
  }

  // This single conditional write publishes the complete import. The first
  // write is create-only. Later writes require the exact version we loaded.
  try {
    await publishWorkspace(JSON.stringify({ store, backupFiles }), version);
  } catch (error) {
    if (error instanceof BlobPreconditionFailedError ||
        (!version && error instanceof BlobError && /already exists/i.test(error.message))) {
      await cleanup(staged);
      return false;
    }
    // An interrupted response can follow a successful write. Keep its files.
    throw error;
  }
  if (version && changes) {
    const retained = references(store, backupFiles);
    await cleanup([...version.paths].filter(path => !retained.has(path)));
  }
  return true;
}
