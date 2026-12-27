import { BlobError, BlobPreconditionFailedError, del, get, head, put } from '@vercel/blob';

export const usesBlobStorage = () => Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
export const privateOptions = { access: 'private', addRandomSuffix: false } as const;

export async function readPrivateBlob(path: string) {
  const result = await get(path, { access: 'private', useCache: false });
  if (!result) return;
  if (result.statusCode !== 200) throw new BlobError('Unexpected storage response.');
  return { body: new Response(result.stream), etag: result.blob.etag };
}

export async function cleanupBlobs(paths: string[]) {
  if (!paths.length) return;
  try { await del(paths); }
  catch { console.error('Could not remove unused private files.'); }
}

export async function publishJson(path: string, body: string, etag?: string) {
  const json = { ...privateOptions, contentType: 'application/json' };
  if (!etag) return put(path, body, { ...json, allowOverwrite: false });
  try {
    return await put(path, body, { ...json, ifMatch: etag });
  } catch (error) {
    if (!(error instanceof BlobPreconditionFailedError)) throw error;
    // get() exposes the HTTP ETag, which can be quoted differently from the write API's tag.
    // Only retry with the metadata spelling of the same tag, never with a newer version.
    const { etag: current } = await head(path);
    const unquote = (tag: string) => tag.replace(/^(?:W\/)?"([^"]+)"$/, '$1');
    if (!current || current === etag || unquote(current) !== unquote(etag)) throw error;
    return put(path, body, { ...json, ifMatch: current });
  }
}

export function blobConflict(error: unknown, creating: boolean) {
  return error instanceof BlobPreconditionFailedError ||
    (creating && error instanceof BlobError && /already exists/i.test(error.message));
}
