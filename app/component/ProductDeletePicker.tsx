'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronRight, X } from 'lucide-react';

type Product = { id: string; name: string; category?: string; price?: string; status?: string };

export default function ProductDeletePicker({ products, choose, close }: {
  products: Product[];
  choose: (id: string) => void;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const matches = products.filter(product => product.status !== 'Deleted' &&
    [product.name, product.category, product.id].some(value => value?.toLowerCase().includes(query)));

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog ref={dialog} aria-label="Delete product" onCancel={close}
      className="m-auto w-[min(580px,94vw)] rounded-2xl bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-900/50">
      <div className="flex items-center justify-between gap-3 px-5 pt-4">
        <h2 className="text-lg font-bold">Delete product</h2>
        <button type="button" aria-label="Close" className="rounded-lg p-2 hover:bg-slate-100" onClick={close}><X size={18} /></button>
      </div>
      <div className="px-5 py-3">
        <p className="mb-3 text-sm text-slate-600">Choose a product. You’ll confirm before it’s deleted.</p>
        <input type="search" autoFocus aria-label="Find product to delete" placeholder="Search by product, category or ID"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" value={search} onChange={event => setSearch(event.target.value)} />
      </div>
      <div className="max-h-[45vh] divide-y divide-slate-100 overflow-y-auto border-t border-slate-200">
        {matches.map(product => (
          <button key={product.id} type="button" onClick={() => choose(product.id)}
            className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left text-sm hover:bg-slate-50">
            <span className="min-w-0 break-words">
              <strong className="block">{product.name}</strong>
              <span className="text-xs text-slate-500">{[product.category, product.price, product.status, product.id].filter(Boolean).join(' · ')}</span>
            </span>
            <ChevronRight size={16} className="shrink-0 text-slate-500" />
          </button>
        ))}
        {!matches.length && <p role="status" className="p-5 text-sm text-slate-600">
          {query ? 'No matching products.' : 'No products available to delete.'}
        </p>}
      </div>
    </dialog>
  );
}
