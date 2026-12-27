import { open } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { BlobNotFoundError, get, head } from '@vercel/blob';
import { mediaBlob, mediaDirectory } from '../../../lib/maritimeContent';
import { usesBlobStorage } from '../../../lib/privateBlob';

const types: Record<string, string> = {
  jpg: 'image/jpeg', png: 'image/png', gif: 'image/gif',
  webp: 'image/webp', mp4: 'video/mp4', webm: 'video/webm',
};

export async function GET(request: Request, context: { params: Promise<{ filename: string }> }) {
  const { filename } = await context.params;
  const match = /^[a-f0-9-]{36}\.(jpg|png|webp|gif|mp4|webm)$/.exec(filename);
  if (!match) return new Response(null, { status: 404 });
  const headers = new Headers({
    'Content-Type': types[match[1]],
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Accept-Ranges': 'bytes',
  });
  // Mobile browsers request individual byte ranges when loading or seeking video.
  const range = request.headers.get('range')?.match(/^bytes=(\d*)-(\d*)$/);
  if (usesBlobStorage()) {
    const key = mediaBlob(filename);
    try {
      if (request.method === 'HEAD') {
        const { size } = await head(key);
        headers.set('Content-Length', String(size));
        return new Response(null, { headers });
      }
      const result = await get(key, {
        access: 'private', headers: range ? { Range: range[0] } : undefined,
      });
      if (!result?.stream) return new Response(null, { status: 404 });
      // The SDK exposes the upstream range in the headers, even for a 206 response.
      const partial = result.headers.get('content-range');
      if (partial) headers.set('Content-Range', partial);
      if (result.blob.size) headers.set('Content-Length', String(result.blob.size));
      return new Response(result.stream, { headers, status: partial ? 206 : 200 });
    } catch (error) {
      if (error instanceof BlobNotFoundError) return new Response(null, { status: 404 });
      if (range && error instanceof Error && error.message.includes('416')) {
        const { size } = await head(key);
        return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
      }
      return new Response(null, { status: 503 });
    }
  }
  if (process.env.VERCEL) return new Response(null, { status: 404 });
  const file = await open(path.join(mediaDirectory, filename), 'r').catch(() => null);
  if (!file) return new Response(null, { status: 404 });
  const { size } = await file.stat();
  let start = 0;
  let end = size - 1;
  if (range) {
    if (range[1]) {
      start = Number(range[1]);
      if (range[2]) end = Math.min(end, Number(range[2]));
    } else {
      start = Math.max(0, size - Number(range[2]));
    }
    if (start > end) {
      await file.close();
      return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    }
    headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  }
  headers.set('Content-Length', String(end - start + 1));
  const status = range ? 206 : 200;
  if (request.method === 'HEAD') {
    await file.close();
    return new Response(null, { headers, status });
  }
  const stream = Readable.toWeb(file.createReadStream({ start, end }));
  return new Response(stream as ReadableStream, { status, headers });
}
