import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { marineCategories, toCategorySlug, type MaritimeContent } from '../component/Home/marineCategories';

const directory = process.env.MARINEMART_DATA_DIR || path.join(process.cwd(), '.marinemart');
const documentPath = path.join(directory, 'categories.json');
export const mediaDirectory = path.join(directory, 'media');
export const mediaPrefix = '/api/category-media/';

const originals = marineCategories.map(category => ({
  ...category, id: toCategorySlug(category.name), mediaType: 'image' as const,
}));

export function readContent(): MaritimeContent {
  if (!existsSync(documentPath)) {
    return { heading: 'Maritime Categories & Services', revision: 'initial', categories: originals };
  }
  const content: MaritimeContent = JSON.parse(readFileSync(documentPath, 'utf8'));
  for (const category of content.categories) {
    category.description ??= originals.find(original => original.id === category.id)?.description;
  }
  return content;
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

// The small read/check/rename transaction runs synchronously on one Node server.
export function saveContent(input: unknown, upload?: { temp: string; filename: string; type: 'image' | 'video' }) {
  const result = update.safeParse(input);
  if (!result.success) throw new CategoryError('Check the heading, category name and service list.');
  const { revision, heading, id, name, services, mediaType, originalImage } = result.data;
  const content = readContent();
  if (content.revision !== revision) {
    throw new CategoryError('Another edit was saved. Reload this page before saving again.', 409);
  }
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

  for (const field of ['image', 'video'] as const) {
    const old = previous[field];
    if (old?.startsWith(mediaPrefix) && old !== category[field]) {
      try {
        rmSync(path.join(mediaDirectory, path.basename(old)), { force: true });
      } catch (error) {
        console.error('Could not remove replaced category media', error);
      }
    }
  }
  return next;
}
