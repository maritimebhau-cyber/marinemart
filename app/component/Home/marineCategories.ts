import categoryDefaults from './categoryDefaults.json';

export interface MarineCategory {
  name: string;
  description?: string;
  image: string;
  services: string[];
}

export type EditableCategory = MarineCategory & {
  id: string;
  relatedIds?: string[];
  mediaType: 'image' | 'video';
  video?: string;
};

export interface MaritimeContent {
  heading: string;
  revision: string;
  categories: EditableCategory[];
}

export const categoryUploadLimit = 512 * 1024 * 1024;
// Leave room for the form fields under Vercel's default request body limit.
export const categoryInlineLimit = 4 * 1024 * 1024;
export const categoryMediaTypes = {
  image: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  video: ['video/mp4', 'video/webm'],
};

export function categoryHref(id: string, service?: string) {
  return `/categories/${encodeURIComponent(id)}` + (service ? `?service=${encodeURIComponent(service)}` : '');
}

export function toCategorySlug(label: string): string {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export const marineCategories: MarineCategory[] = categoryDefaults;
