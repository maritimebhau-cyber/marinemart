import { randomUUID } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, rmdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { adminDir, AdminError, writeStore, type Store } from './adminStore';
import { hasHostedStorage, loadFile } from './adminDatabase';

const marketplace = ['buyers', 'sellers', 'products', 'orders', 'leads'] as const;
type Backup = Pick<Store, 'settings' | 'buyerColumns' | 'sellerColumns'> & {records: Pick<Store['records'], typeof marketplace[number]>};
const snapshotFiles = (data: Backup) => [
  ...data.records.products.map(product => product.image),
  ...data.records.sellers.flatMap(seller => [seller.gstinCertificate, seller.panCard, seller.shopCertificate]),
].filter(file => /^[a-f0-9-]{36}\.(jpg|png|pdf)$/.test(file));

function backupPath(id: string) {
  if (!/^[a-f0-9-]{36}$/.test(id)) throw new AdminError('Invalid backup.');
  return path.join(adminDir, 'backups', id);
}

export async function readBackup(store: Store, id: string): Promise<Backup> {
  if (!store.backups.some(backup => backup.id === id)) throw new AdminError('Backup not found.', 404);
  if (hasHostedStorage()) {
    const data = await loadFile('records.json', id);
    if (!data) throw new AdminError('Backup not found.', 404);
    return JSON.parse(data.toString('utf8'));
  }
  return JSON.parse(readFileSync(path.join(backupPath(id), 'records.json'), 'utf8'));
}

export async function manageBackup(store: Store, op: 'backup' | 'restore' | 'deleteBackup', selected: string, actorName?: string) {
  const id = op === 'backup' ? randomUUID() : selected;
  const dir = backupPath(id);
  const filename = path.join(dir, 'records.json');
  if (op === 'backup') {
    const { buyers, sellers, products, leads, orders } = store.records;
    const snapshot = {
      records: {buyers, sellers, products, leads, orders}, settings: store.settings,
      buyerColumns: store.buyerColumns, sellerColumns: store.sellerColumns,
    };
    const data = Buffer.from(JSON.stringify(snapshot));
    const files = snapshotFiles(snapshot);
    let size = data.length;
    if (!hasHostedStorage()) {
      mkdirSync(dir, { recursive: true, mode: 0o700 });
      writeFileSync(filename, data, { flag: 'wx', mode: 0o600 });
      for (const file of files) {
        copyFileSync(path.join(adminDir, file), path.join(dir, file));
        size += statSync(path.join(dir, file)).size;
      }
    }
    store.backups.unshift({ id, at: new Date().toISOString(), size });
    await writeStore(store, 'settings', 'Created a marketplace backup', { kind: 'backup', id, files, snapshot: data }, actorName);
    return;
  }
  const backup = await readBackup(store, id);
  const files = snapshotFiles(backup);
  if (op === 'restore') {
    const previous = snapshotFiles(store);
    if (!hasHostedStorage()) for (const file of files) copyFileSync(path.join(dir, file), path.join(adminDir, file));
    for (const section of marketplace) store.records[section] = backup.records[section];
    store.buyerColumns = backup.buyerColumns;
    store.sellerColumns = backup.sellerColumns;
    delete store.recentImports;
    store.settings = backup.settings;
    await writeStore(store, 'settings', 'Restored marketplace records and settings', { kind: 'restore', id, files }, actorName);
    if (hasHostedStorage()) return;
    for (const file of previous) if (!files.includes(file)) unlinkSync(path.join(adminDir, file));
  } else {
    store.backups = store.backups.filter(item => item.id !== id);
    await writeStore(store, 'settings', 'Deleted a marketplace backup', { kind: 'deleteBackup', id }, actorName);
    if (hasHostedStorage()) return;
    for (const file of files) unlinkSync(path.join(dir, file));
    unlinkSync(filename);
    rmdirSync(dir);
  }
}
