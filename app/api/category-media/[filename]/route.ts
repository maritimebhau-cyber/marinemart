import { open } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { mediaDirectory } from '../../../lib/maritimeContent';

const types: Record<string, string> = {
  jpg: 'image/jpeg', png: 'image/png', gif: 'image/gif',
  webp: 'image/webp', mp4: 'video/mp4', webm: 'video/webm',
};

export async function GET(request: Request, context: { params: Promise<{ filename: string }> }) {
  const { filename } = await context.params;
  const match = /^[a-f0-9-]{36}\.(jpg|png|webp|gif|mp4|webm)$/.exec(filename);
  if (!match) return new Response(null, { status: 404 });
  const file = await open(path.join(mediaDirectory, filename), 'r').catch(() => null);
  if (!file) return new Response(null, { status: 404 });

  const { size } = await file.stat();
  const headers = new Headers({
    'Content-Type': types[match[1]],
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Accept-Ranges': 'bytes',
  });
  // Mobile browsers request individual byte ranges when loading or seeking video.
  const range = request.headers.get('range')?.match(/^bytes=(\d*)-(\d*)$/);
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
