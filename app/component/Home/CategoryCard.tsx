'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { categoryHref, type EditableCategory } from './marineCategories';

export default function CategoryCard({ category, preview = false }: {
  category: EditableCategory;
  preview?: boolean;
}) {
  const [playing, setPlaying] = useState(false);
  const video = category.mediaType === 'video' ? category.video : undefined;
  const services = category.services.slice(3);
  const href = categoryHref(category.id);

  function serviceLink(service: string) {
    if (preview) return service;
    return (
      <Link href={categoryHref(category.id, service)} prefetch={false}
        className="pointer-events-auto hover:underline focus-visible:underline underline-offset-2">
        {service}
      </Link>
    );
  }

  return (
    <section className="min-w-0 break-words">
      <h3 className="mb-3 text-lg font-bold text-blue-900">
        {preview ? category.name : (
          <Link href={href} prefetch={false} className="inline-flex items-center gap-1.5 hover:underline underline-offset-4">
            {category.name} <ArrowUpRight size={18} className="shrink-0" />
          </Link>
        )}
      </h3>
      <div className={`grid grid-cols-1 gap-3 ${!preview && services.length ? 'sm:grid-cols-2' : ''}`}>
        <div className="relative flex min-h-[220px] items-end overflow-hidden rounded-xl bg-slate-900 sm:min-h-[210px]">
          {video ? (
            <video
              key={video}
              src={video}
              aria-label={category.name}
              controls
              playsInline
              preload="metadata"
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              className={`absolute inset-0 h-full w-full ${playing ? 'object-contain' : 'object-cover'}`}
            />
          ) : (
            <Image
              src={category.image}
              alt={category.name}
              fill
              unoptimized={!category.image.startsWith('/images/')}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px"
              className="object-cover"
            />
          )}
          {!preview && !video && (
            <Link href={href} prefetch={false} aria-label={`Explore ${category.name}`}
              className="absolute inset-0 focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-teal-400" />
          )}
          <ul inert={Boolean(video && playing)} className={`pointer-events-none relative z-10 m-0 w-full list-disc space-y-1 bg-gradient-to-t from-black/85 via-black/45 to-transparent pl-7 pr-3 pt-9 text-sm font-bold text-white transition-opacity md:text-[15px] ${video ? 'pb-16' : 'pb-2.5'} ${video && playing ? 'opacity-0' : ''}`}>
            {category.services.slice(0, 3).map((service, i) => <li key={i}>{serviceLink(service)}</li>)}
          </ul>
        </div>
        {services.length > 0 && (
          <ul className="m-0 list-disc space-y-1.5 pl-5 text-sm text-blue-900 marker:text-black md:text-[15px]">
            {services.map((service, i) => (
              <li key={i}>{serviceLink(service)}</li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
