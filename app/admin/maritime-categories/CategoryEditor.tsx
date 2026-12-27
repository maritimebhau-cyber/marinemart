'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import JsonTransfer from '../JsonTransfer';
import { z } from 'zod';
import { ExternalLink, ImageIcon, LoaderCircle, Save, Upload, Video } from 'lucide-react';
import CategoryCard from '../../component/Home/CategoryCard';
import {
  categoryHref, categoryInlineLimit, categoryMediaTypes, categoryUploadLimit, marineCategories, type EditableCategory, type MaritimeContent,
} from '../../component/Home/marineCategories';

const field = 'mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100';
const panel = 'min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6';
const label = 'block text-sm font-semibold text-slate-800';

function editFields(heading: string, category: EditableCategory) {
  return {
    heading, name: category.name, services: category.services.join('\n'),
    description: category.description ?? '', relatedIds: category.relatedIds ?? [],
    mediaType: category.mediaType, originalImage: false,
  };
}

async function submit(body: FormData | object) {
  const response = await fetch('/api/admin/maritime-categories', body instanceof FormData
    ? { method: 'POST', body }
    : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    if (response.status === 413) throw new Error(result?.error || 'The server rejected the file size. Choose a smaller file.');
    throw new Error(result?.error || 'Could not confirm the save. Check the category page before retrying.');
  }
  return result;
}

type EditorProps = { initialContent: MaritimeContent; useBlob: boolean };

export default function CategoryEditor({ initialContent, useBlob }: EditorProps) {
  const selected = useSearchParams().get('category');
  const start = Math.max(0, initialContent.categories.findIndex(item => item.id === selected));
  return <Editor key={start} initialContent={initialContent} start={start} useBlob={useBlob} />;
}

function Editor({ initialContent: content, start, useBlob }: EditorProps & { start: number }) {
  const [index, setIndex] = useState(start);
  const category = content.categories[index];
  const [draft, setDraft] = useState(() => editFields(content.heading, category));
  const [upload, setUpload] = useState<{ file: File; url: string }>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const saved = useRef(false);
  const isVideo = draft.mediaType === 'video';
  const dirty = Boolean(upload) || JSON.stringify(draft) !== JSON.stringify(editFields(content.heading, category));
  const services = draft.services.split('\n').map(line => line.trim()).filter(Boolean);
  const preview: EditableCategory = {
    ...category,
    name: draft.name.trim() || 'Category name',
    services,
    mediaType: draft.mediaType,
    image: draft.originalImage ? marineCategories[index].image : category.image,
  };
  if (upload) preview[draft.mediaType] = upload.url;

  useEffect(() => () => {
    if (upload) URL.revokeObjectURL(upload.url);
  }, [upload]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { if (!saved.current) event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function reset(nextIndex: number) {
    setIndex(nextIndex);
    setDraft(editFields(content.heading, content.categories[nextIndex]));
    setUpload(undefined);
    setError('');
  }

  function change(values: Partial<typeof draft>) {
    setDraft({ ...draft, ...values });
    setError('');
  }

  function chooseFile(file: File) {
    if (!categoryMediaTypes[draft.mediaType].includes(file.type)) {
      setError(isVideo ? 'Choose an MP4 or WebM video.' : 'Choose a JPEG, PNG, WebP or GIF image.');
      return;
    }
    if (!file.size || file.size > categoryUploadLimit) {
      setError('Choose a non-empty file up to 512 MB.');
      return;
    }
    setUpload({ file, url: URL.createObjectURL(file) });
    change({ originalImage: false });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.heading.trim() || !draft.name.trim() || !services.length) {
      setError('Enter a section heading, category name and at least one service.');
      return;
    }
    if (services.length > 100 || services.some(service => service.length > 250)) {
      setError('Use up to 100 services with at most 250 characters per line.');
      return;
    }
    if (isVideo && !preview.video) {
      setError('Choose a video before saving.');
      return;
    }
    const edit = { ...draft, services, id: category.id, revision: content.revision };
    setSaving(true);
    setError('');
    try {
      let updated: MaritimeContent;
      if (useBlob && upload && upload.file.size > categoryInlineLimit) {
        const { put } = await import('@vercel/blob/client');
        const { id, pathname, token } = await submit({ action: 'prepare-upload' });
        try {
          await put(pathname, upload.file, { access: 'private', token, contentType: upload.file.type, multipart: true });
        } catch {
          throw new Error('The media upload failed. Your file is still selected. Check your connection and retry.');
        }
        updated = await submit({ action: 'publish-upload', id, edit });
      } else {
        const form = new FormData();
        form.set('edit', JSON.stringify(edit));
        if (upload) form.set('media', upload.file);
        updated = await submit(form);
      }
      if (!updated.revision || updated.revision === content.revision) {
        throw new Error('Could not confirm the save. Check the category page before retrying.');
      }
      saved.current = true;
      try {
        const channel = new BroadcastChannel('maritime-categories');
        channel.postMessage(updated.revision);
        channel.close();
      } catch { /* Other tabs can refresh manually when cross-tab messages are unavailable. */ }
      window.location.replace('/#maritime-categories');
    } catch (error) {
      setError(error instanceof Error && !(error instanceof TypeError) ? error.message
        : 'Could not confirm the save. Check your connection and reload to verify the changes.');
      setSaving(false);
    }
  }

  return (
    <div className="mm-media">
      <div className="mm-page">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="mb-1 text-xs font-bold uppercase tracking-widest text-indigo-600">Homepage and category pages</p>
            <h1 className="mm-title">Maritime Categories &amp; Services</h1>
          </div>
          <JsonTransfer name="category" busy={saving} error={setError}
            value={{id:category.id,heading:draft.heading,name:draft.name,description:draft.description,relatedIds:draft.relatedIds,services}}
            load={value=>{
              const parsed=z.object({
                id:z.literal(category.id), heading:z.string().trim().min(1).max(160),
                description:z.string().trim().max(500).optional(), relatedIds:z.array(z.string()).max(4).optional(),
                name:z.string().trim().min(1).max(160), services:z.array(z.string().trim().min(1).max(250)).min(1).max(100),
              }).parse(value);
              change({heading:parsed.heading,name:parsed.name,services:parsed.services.join('\n'),
                description:parsed.description ?? draft.description,relatedIds:parsed.relatedIds ?? draft.relatedIds});
            }}/>
          <a href="/#maritime-categories" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm font-semibold text-indigo-700 hover:underline">
            View homepage <ExternalLink size={16} />
          </a>
          <a href={categoryHref(category.id)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm font-semibold text-indigo-700 hover:underline">
            View category page <ExternalLink size={16} />
          </a>
        </div>

        <form onSubmit={save}>
          <fieldset disabled={saving} className="min-w-0">
            <div className={`${panel} mb-5 grid gap-5 sm:grid-cols-2`}>
              <label className={label}>
                Select category
                <select className={field} value={index} onChange={event => {
                  if (!dirty || window.confirm('Discard unsaved changes and switch categories?')) {
                    reset(Number(event.target.value));
                  }
                }}>
                  {content.categories.map((item, i) => <option key={item.id} value={i}>{item.name}</option>)}
                </select>
              </label>
              <label className={label}>
                Section heading
                <input className={field} value={draft.heading} required maxLength={160} onChange={event => change({ heading: event.target.value })} />
              </label>
            </div>

            <div className="grid items-start gap-5 xl:grid-cols-[1.35fr_1fr]">
              <div className={`${panel} space-y-5`}>
                <label className={label}>
                  Category name
                  <input className={field} value={draft.name} required maxLength={160} onChange={event => change({ name: event.target.value })} />
                </label>
                <label className={label}>
                  Category page description
                  <textarea className={field} rows={3} maxLength={500} value={draft.description}
                    onChange={event => change({ description: event.target.value })} />
                </label>
                <div>
                  <label className={label} htmlFor="services">Services</label>
                  <p id="service-hint" className="mt-1 text-xs leading-5 text-slate-600">
                    Enter one per line. Each service links to the category page. The first three appear over the media.
                  </p>
                  <textarea id="services" aria-describedby="service-hint" className={`${field} leading-6`} rows={7} required value={draft.services} onChange={event => change({ services: event.target.value })} />
                </div>
                <fieldset>
                  <legend className={label}>Related categories</legend>
                  <p className="mt-1 text-xs leading-5 text-slate-600">Choose up to four or leave all blank for automatic suggestions.</p>
                  <div className="grid gap-x-3 sm:grid-cols-2">
                    {[0, 1, 2, 3].map(slot => (
                      <select key={slot} aria-label={`Related category ${slot + 1}`} className={field}
                        value={draft.relatedIds[slot] ?? ''} onChange={event => {
                          const next = [...draft.relatedIds];
                          next[slot] = event.target.value;
                          change({ relatedIds: next.filter(Boolean) });
                        }}>
                        <option value="">Select category</option>
                        {content.categories.filter(item => item.id !== category.id).map(item => (
                          <option key={item.id} value={item.id} disabled={draft.relatedIds.includes(item.id) && item.id !== draft.relatedIds[slot]}>
                            {item.name}
                          </option>
                        ))}
                      </select>
                    ))}
                  </div>
                </fieldset>
                <div>
                  <h2 className={label}>Category media</h2>
                  <div className="my-3 flex gap-2">
                    {(['image', 'video'] as const).map(type => (
                      <button
                        type="button" key={type} aria-pressed={draft.mediaType === type}
                        className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 py-2 text-sm font-semibold text-slate-600 aria-pressed:border-indigo-600 aria-pressed:bg-indigo-50 aria-pressed:text-indigo-700"
                        onClick={() => {
                          if (type === draft.mediaType) return;
                          if (upload && !window.confirm('Discard the selected file and change media type?')) return;
                          setUpload(undefined);
                          change({ mediaType: type, originalImage: false });
                        }}
                      >
                        {type === 'image' ? <><ImageIcon size={17} /> Image</> : <><Video size={17} /> Video</>}
                      </button>
                    ))}
                  </div>
                  <label className="flex cursor-pointer flex-col items-center gap-1 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-center hover:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500">
                    <Upload size={20} className="mb-1 text-indigo-600" />
                    <span className="text-sm font-semibold text-indigo-700">Choose {isVideo ? 'video' : 'image'}</span>
                    <span className="text-xs text-slate-600">{isVideo ? 'MP4 or WebM · Any duration' : 'JPEG, PNG, WebP or GIF'} · Up to 512 MB</span>
                    <input type="file" className="sr-only" accept={categoryMediaTypes[draft.mediaType].join(',')} onChange={event => {
                      const file = event.target.files?.[0];
                      if (file) chooseFile(file);
                      event.target.value = '';
                    }} />
                  </label>
                  {upload && (
                    <div className="mt-2 flex justify-between gap-3 text-sm">
                      <span className="truncate">{upload.file.name}</span>
                      <button className="font-semibold text-indigo-700" type="button" onClick={() => { setUpload(undefined); setError(''); }}>Remove</button>
                    </div>
                  )}
                  {!isVideo && preview.image !== marineCategories[index].image && !upload && (
                    <button className="mt-2 text-sm font-semibold text-indigo-700" type="button" onClick={() => change({ originalImage: true })}>Use original image</button>
                  )}
                </div>
                {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
                <p className="text-sm text-slate-600">Saving updates the category page and opens the maritime categories section on the homepage.</p>
                <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-4 text-sm font-semibold">
                  <button type="button" disabled={!dirty} onClick={() => reset(index)} className="rounded-lg px-3 py-2.5 text-slate-700 hover:bg-slate-100 disabled:opacity-50">Discard changes</button>
                  <button type="submit" disabled={!dirty} className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-white hover:bg-indigo-700 disabled:opacity-50">
                    {saving ? <LoaderCircle className="animate-spin" size={16} /> : <Save size={16} />}
                    {saving ? 'Saving…' : 'Save changes'}
                  </button>
                </div>
              </div>
              <div className={`${panel} xl:sticky xl:top-20`}>
                <h2 className="mb-4 border-b border-slate-200 pb-3 text-sm font-semibold text-slate-600">Category preview</h2>
                {isVideo && !preview.video ? (
                  <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-xl bg-slate-100 p-4 text-center text-sm text-slate-600">
                    <Video size={30} /> Choose a video to preview it here.
                  </div>
                ) : (
                  <CategoryCard key={preview.video || preview.image} category={preview} preview />
                )}
                {draft.description && <p className="mt-4 break-words text-sm leading-6 text-slate-600">{draft.description}</p>}
              </div>
            </div>
          </fieldset>
        </form>
      </div>
    </div>
  );
}
