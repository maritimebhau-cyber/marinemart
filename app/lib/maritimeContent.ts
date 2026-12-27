import { randomUUID } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { BlobError, copy, put } from '@vercel/blob';
import path from 'node:path';
import { z } from 'zod';
import { marineCategories, toCategorySlug, type MaritimeContent } from '../component/Home/marineCategories';
import { blobConflict, cleanupBlobs, privateOptions, publishJson, readPrivateBlob, usesBlobStorage } from './privateBlob';

const directory = process.env.MARINEMART_DATA_DIR || path.join(process.cwd(), '.marinemart');
const documentPath = path.join(directory, 'categories.json');
export const mediaDirectory = path.join(directory, 'media');
export const mediaPrefix = '/api/category-media/';
const documentBlob = 'maritime/categories.json';
export const mediaBlob = (filename: string) => 'maritime/media/' + filename;
export const categoryIds = new Set(marineCategories.map(category => toCategorySlug(category.name)));
export type CategoryUpload = { filename: string; type: 'image' | 'video' } &
  ({ temp: string } | { staged: string });

const originals = marineCategories.map(category => ({
  ...category, id: toCategorySlug(category.name), mediaType: 'image' as const,
}));

function withDefaults(content?: MaritimeContent): MaritimeContent {
  if (!content) return { heading: 'Maritime Categories & Services', revision: 'initial', categories: originals };
  for (const category of content.categories) {
    category.description ??= originals.find(original => original.id === category.id)?.description;
  }
  return content;
}

function localContent() {
  return withDefaults(!process.env.VERCEL && existsSync(documentPath)
    ? JSON.parse(readFileSync(documentPath, 'utf8')) : undefined);
}

async function blobContent() {
  const result = await readPrivateBlob(documentBlob);
  if (!result) return { content: withDefaults(), etag: undefined };
  const stored: MaritimeContent = await result.body.json();
  if (!result.etag || !stored?.revision || !Array.isArray(stored.categories)) {
    throw new BlobError('Incomplete category directory.');
  }
  return { content: withDefaults(stored), etag: result.etag };
}

export async function readContent() {
  return usesBlobStorage() ? (await blobContent()).content : localContent();
}

export class CategoryError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

const update = z.object({
  revision: z.string(),
  heading: z.string().trim().min(1).max(160),
  id: z.string(),
  name: z.string().trim().min(1).max(160),
  description: z.string().trim().max(500).optional(),
  relatedIds: z.array(z.string().max(160)).max(4).optional(),
  services: z.array(z.string().trim().min(1).max(250)).min(1).max(100),
  mediaType: z.enum(['image', 'video']),
  originalImage: z.boolean(),
});

export async function saveContent(input: unknown, upload?: CategoryUpload) {
  const result = update.safeParse(input);
  if (!result.success) throw new CategoryError('Check the heading, category name and service list.');
  const { revision, heading, id, name, services, mediaType, originalImage } = result.data;
  const hosted = usesBlobStorage();
  if (!hosted && process.env.VERCEL) throw new CategoryError('Connect private Vercel Blob to save categories.', 503);
  // Keep the local read/check/rename synchronous. Blob uses a conditional write across instances.
  const { content, etag } = hosted ? await blobContent() : { content: localContent(), etag: undefined };
  const conflict = new CategoryError('Another edit was saved. Reload this page before saving again.', 409);
  if (content.revision !== revision) throw conflict;
  const previous = content.categories.find(category => category.id === id);
  const original = originals.find(category => category.id === id);
  if (!previous || !original) throw new CategoryError('Category not found.', 404);
  if (upload && upload.type !== mediaType) throw new CategoryError('Choose the matching media type.');

  const relatedIds = result.data.relatedIds ?? previous.relatedIds ?? [];
  if (new Set(relatedIds).size !== relatedIds.length ||
      relatedIds.some(other => other === id || !content.categories.some(item => item.id === other))) {
    throw new CategoryError('Choose up to four different related categories.');
  }
  const category = {
    ...previous, name, services, mediaType, relatedIds,
    description: result.data.description ?? previous.description,
  };
  if (originalImage) category.image = original.image;
  if (upload) category[mediaType] = mediaPrefix + upload.filename;
  if (mediaType === 'video' && !category.video) throw new CategoryError('Choose a video to upload.');

  const next = {
    heading, revision: randomUUID(),
    categories: content.categories.map(item => item.id === id ? category : item),
  };
  const replaced = (['image', 'video'] as const).flatMap(field => {
    const old = previous[field];
    return old?.startsWith(mediaPrefix) && old !== category[field] ? [path.basename(old)] : [];
  });
  if (hosted) {
    if (upload) {
      const target = mediaBlob(upload.filename);
      if ('staged' in upload) await copy(upload.staged, target, privateOptions);
      else await put(target, createReadStream(upload.temp), privateOptions);
    }
    try {
      await publishJson(documentBlob, JSON.stringify(next), etag);
    } catch (error) {
      // A lost response can follow a successful write. Only discard media on a confirmed conflict.
      if (!blobConflict(error, !etag)) throw error;
      if (upload) await cleanupBlobs([mediaBlob(upload.filename)]);
      throw conflict;
    }
    await cleanupBlobs(replaced.map(mediaBlob));
    return next;
  }

  if (upload && !('temp' in upload)) throw new CategoryError('Invalid upload.');
  mkdirSync(directory, { recursive: true });
  const temp = documentPath + '.' + next.revision;
  const destination = upload && path.join(mediaDirectory, upload.filename);
  try {
    writeFileSync(temp, JSON.stringify(next), { flag: 'wx' });
    if (upload && destination) renameSync(upload.temp, destination);
    renameSync(temp, documentPath);
  } catch (error) {
    rmSync(temp, { force: true });
    if (destination) rmSync(destination, { force: true });
    throw error;
  }

  for (const name of replaced) {
    try {
      rmSync(path.join(mediaDirectory, name), { force: true });
    } catch (error) {
      console.error('Could not remove replaced category media', error);
    }
  }
  return next;
}
