import Busboy from 'busboy';
import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { BlobError, get } from '@vercel/blob';
import { generateClientTokenFromReadWriteToken } from '@vercel/blob/client';
import { z } from 'zod';
import { NextRequest } from 'next/server';
import { actor, AdminError, failure, logAdminAction, readStore, requireOrigin, type Actor } from '../../../lib/adminStore';
import { createWriteStream } from 'node:fs';
import { mkdir, open, rm } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { categoryInlineLimit, categoryMediaTypes, categoryUploadLimit } from '../../../component/Home/marineCategories';
import { CategoryError, mediaDirectory, saveContent, type CategoryUpload } from '../../../lib/maritimeContent';
import { cleanupBlobs, usesBlobStorage } from '../../../lib/privateBlob';

async function authorize(request: NextRequest): Promise<Actor> {
  requireOrigin(request);
  const user = actor(request, await readStore());
  if (user.role === 'subadmin' && !user.permissions.includes('content')) {
    throw new AdminError('Administrator access required.', 403);
  }
  return user;
}

// Only serve formats recognized by their bytes. Ignore the supplied filename and extension.
function identifyUpload(header: Buffer): Pick<CategoryUpload, 'filename' | 'type'> {
  if (header.length < 12) throw new CategoryError('The uploaded file is empty or incomplete.');
  const signature = header.toString('hex');
  const prefix = header.toString('latin1');
  let extension: string;
  if (signature.startsWith('ffd8ff')) extension = 'jpg';
  else if (signature.startsWith('89504e470d0a1a0a')) extension = 'png';
  else if (/^GIF8[79]a/.test(prefix)) extension = 'gif';
  else if (prefix.startsWith('RIFF') && prefix.slice(8, 12) === 'WEBP') extension = 'webp';
  else if (signature.startsWith('1a45dfa3')) extension = 'webm';
  else if (/^ftyp(isom|iso[2-9]|mp4[12]|avc1|M4V |dash)/.test(prefix.slice(4))) extension = 'mp4';
  else throw new CategoryError('Use JPEG, PNG, WebP, GIF, MP4 or WebM media.');
  const type: 'image' | 'video' = ['mp4', 'webm'].includes(extension) ? 'video' : 'image';
  return { filename: randomUUID() + '.' + extension, type };
}

// Large uploads go directly to a private staging path. Only the server can publish media.
async function directUpload(request: NextRequest) {
  if (!usesBlobStorage()) throw new CategoryError('Direct uploads require private Vercel Blob.', 503);
  const body = await request.json();
  if (body?.action === 'prepare-upload') {
    if (!process.env.BLOB_READ_WRITE_TOKEN) throw new CategoryError('Configure the Blob read/write token for large uploads.', 503);
    const id = randomUUID();
    const pathname = 'maritime/staging/' + id;
    const token = await generateClientTokenFromReadWriteToken({
      pathname, allowedContentTypes: [...categoryMediaTypes.image, ...categoryMediaTypes.video],
      maximumSizeInBytes: categoryUploadLimit, validUntil: Date.now() + 60 * 60 * 1000,
      addRandomSuffix: false, allowOverwrite: false, ttlDays: 1,
    });
    return Response.json({ id, pathname, token }, { headers: { 'Cache-Control': 'private, no-store' } });
  }
  if (body?.action !== 'publish-upload' || !z.uuid().safeParse(body.id).success) {
    throw new CategoryError('Invalid category upload.');
  }
  const staged = 'maritime/staging/' + body.id;
  const file = await get(staged, { access: 'private', useCache: false, headers: { Range: 'bytes=0-31' } });
  if (!file?.stream) throw new CategoryError('Upload not found. Select the file again.');
  try {
    const reader = file.stream.getReader();
    const header = Buffer.alloc(32);
    let length = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      const copied = Buffer.from(value).copy(header, length);
      length += copied;
      // Drain a normal 32-byte response. If the server ignored Range, stop reading
      // without waiting on other consumers of the framework's cloned stream.
      if (copied < value.length) {
        void reader.cancel().catch(() => {});
        break;
      }
    }
    return Response.json(await saveContent(body.edit, { staged, ...identifyUpload(header.subarray(0, length)) }));
  } finally {
    await cleanupBlobs([staged]);
  }
}

async function receiveEdit(request: Request, temp: string) {
  const contentType = request.headers.get('content-type') || '';
  if (!request.body || !contentType.startsWith('multipart/form-data;')) {
    throw new CategoryError('Expected a category form.');
  }
  const parser = Busboy({
    headers: { 'content-type': contentType },
    limits: { files: 1, fields: 1, fieldSize: 128 * 1024, fileSize: categoryUploadLimit + 1 },
  });
  let data = '';
  let invalid = false;
  let oversized = false;
  let writing: Promise<void> | undefined;
  parser.on('field', (name, value, info) => {
    if (name !== 'edit' || info.valueTruncated) invalid = true;
    data = value;
  });
  parser.on('filesLimit', () => { invalid = true; });
  parser.on('fieldsLimit', () => { invalid = true; });
  parser.on('file', (name, stream) => {
    if (name !== 'media') invalid = true;
    stream.on('limit', () => { oversized = true; });
    writing = pipeline(stream, createWriteStream(temp, { flags: 'wx' }));
    writing.catch(error => parser.destroy(error));
  });

  const body = Readable.fromWeb(request.body as import('node:stream/web').ReadableStream);
  try {
    await pipeline(body, parser);
  } finally {
    await writing;
  }
  if (oversized) throw new CategoryError('Choose a file up to 512 MB.', 413);
  if (invalid || !data) throw new CategoryError('Invalid category form.');
  const edit: unknown = JSON.parse(data);
  if (!writing) return saveContent(edit);
  const file = await open(temp, 'r');
  const header = Buffer.alloc(32);
  const { bytesRead } = await file.read(header).finally(() => file.close());
  return saveContent(edit, { temp, ...identifyUpload(header.subarray(0, bytesRead)) });
}

export async function POST(request: NextRequest) {
  const hosted = usesBlobStorage();
  const temp = path.join(hosted ? tmpdir() : mediaDirectory, randomUUID() + '.part');
  try {
    const user = await authorize(request);
    if (!hosted && process.env.VERCEL) throw new CategoryError('Connect private Vercel Blob to save categories.', 503);
    if (request.headers.get('content-type')?.startsWith('application/json')) {
      if (Number(request.headers.get('content-length')) > 128 * 1024) throw new CategoryError('Category details are too large.', 413);
      return await directUpload(request);
    }
    if (hosted && Number(request.headers.get('content-length')) > categoryInlineLimit + 256 * 1024) {
      throw new CategoryError('Reload the editor to upload large files directly to storage.', 413);
    }
    if (Number(request.headers.get('content-length')) > categoryUploadLimit + 256 * 1024) {
      throw new CategoryError('Choose a file up to 512 MB.', 413);
    }
    if (!hosted) await mkdir(mediaDirectory, { recursive: true });
    const content = await receiveEdit(request, temp);
    await logAdminAction('Updated maritime categories', user.name);
    return Response.json(content);
  } catch (error) {
    if (error instanceof AdminError) return failure(error);
    if (error instanceof CategoryError) return Response.json({ error: error.message }, { status: error.status });
    if (error instanceof SyntaxError) return Response.json({ error: 'Invalid category form.' }, { status: 400 });
    console.error('Category edit failed', error instanceof Error ? error.name : 'Unknown error');
    if (error instanceof BlobError || hosted) {
      return Response.json({ error: 'Could not confirm the save in private storage. Check the category page before retrying.' }, { status: 503 });
    }
    return Response.json({ error: 'Could not write the category. Check the server storage and try again.' }, { status: 500 });
  } finally {
    await rm(temp, { force: true }).catch(error => console.error('Upload cleanup failed', error));
  }
}
