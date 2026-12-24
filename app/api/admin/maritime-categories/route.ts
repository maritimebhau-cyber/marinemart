import Busboy from 'busboy';
import { randomUUID } from 'node:crypto';
import { NextRequest } from 'next/server';
import { actor, AdminError, equalSecrets, failure, readStore, requireOrigin } from '../../../lib/adminStore';
import { createWriteStream } from 'node:fs';
import { mkdir, open, rm } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { categoryUploadLimit } from '../../../component/Home/marineCategories';
import { CategoryError, mediaDirectory, saveContent } from '../../../lib/maritimeContent';

async function authorize(request: NextRequest) {
  requireOrigin(request);
  const key = process.env.MARINEMART_ADMIN_KEY;
  if (key && equalSecrets(request.headers.get('x-admin-key') || '', key)) return;
  if (actor(request, await readStore()).role !== 'admin') {
    throw new AdminError('Administrator access required.', 403);
  }
}

// Only serve formats recognized by their bytes. Ignore the supplied filename and extension.
async function identifyUpload(temp: string) {
  const file = await open(temp, 'r');
  const header = Buffer.alloc(32);
  try {
    const { bytesRead } = await file.read(header);
    if (bytesRead < 12) throw new CategoryError('The uploaded file is empty or incomplete.');
  } finally {
    await file.close();
  }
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
  return { temp, filename: randomUUID() + '.' + extension, type };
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
  return saveContent(edit, writing ? await identifyUpload(temp) : undefined);
}

export async function POST(request: NextRequest) {
  const temp = path.join(mediaDirectory, randomUUID() + '.part');
  try {
    await authorize(request);
    if (Number(request.headers.get('content-length')) > categoryUploadLimit + 256 * 1024) {
      throw new CategoryError('Choose a file up to 512 MB.', 413);
    }
    await mkdir(mediaDirectory, { recursive: true });
    const content = await receiveEdit(request, temp);
    return Response.json(content);
  } catch (error) {
    if (error instanceof AdminError) return failure(error);
    if (error instanceof CategoryError) return Response.json({ error: error.message }, { status: error.status });
    if (error instanceof SyntaxError) return Response.json({ error: 'Invalid category form.' }, { status: 400 });
    console.error('Category edit failed', error);
    return Response.json({ error: 'Could not save the category. Please try again.' }, { status: 500 });
  } finally {
    await rm(temp, { force: true }).catch(error => console.error('Upload cleanup failed', error));
  }
}
