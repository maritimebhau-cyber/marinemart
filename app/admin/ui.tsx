'use client';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { initials } from './model';

export function Dialog({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current!;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    return () => { dialog.close(); document.body.style.overflow = overflow; };
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={event => { event.preventDefault(); close(); }}>
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
        <h2 id={id} className="text-lg font-bold">{title}</h2>
        <button type="button" className="mm-icon" aria-label="Close" onClick={close}><X size={19} /></button>
      </div>
      {children}
    </dialog>
  );
}

export function Badge({ status }: { status: string }) {
  const color = ['Closed', 'Active'].includes(status) ? 'bg-emerald-50 text-emerald-800' :
    ['Pending','Flagged','In Progress'].includes(status) ? 'bg-amber-50 text-amber-800' :
    ['Blocked','Lost'].includes(status) ? 'bg-rose-50 text-rose-700' :
    status === 'Inactive' ? 'bg-slate-100 text-slate-600' : 'bg-sky-50 text-sky-800';
  return <span className={'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ' + color}>
    <span className="size-1.5 rounded-full bg-current" />{status}
  </span>;
}

export function Avatar({ name }: { name: string }) {
  const colors = ['bg-sky-100 text-sky-900','bg-violet-100 text-violet-800','bg-teal-100 text-teal-800','bg-amber-100 text-amber-900'];
  return <span aria-hidden="true" className={'inline-grid size-9 shrink-0 place-items-center rounded-full text-xs font-bold ' + colors[name.charCodeAt(0) % 4]}>{initials(name)}</span>;
}

export function PageTitle({ title, description, children }: {title:string; description:string; children?:ReactNode}) {
  return <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
    <div><h1 className="mm-title">{title}</h1><p className="mt-1.5 text-sm text-slate-600">{description}</p></div>
    <div className="flex flex-wrap items-center gap-2">{children}</div>
  </div>;
}

export function Warning({ message }: { message: string }) {
  return message ? <div role="alert" className="my-3 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-800">{message}</div> : null;
}
