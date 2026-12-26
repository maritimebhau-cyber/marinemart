'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Anchor, ArrowRight, LoaderCircle } from 'lucide-react';
import Link from 'next/link';
import type { AdminData, Preferences, Section } from './model';

type Action = {
  op: 'save' | 'delete' | 'status' | 'import' | 'settings' | 'backup' | 'restore' | 'deleteBackup';
  section?: Section;
  ids?: string[];
  fields?: Record<string, string>;
  password?: string;
  preferences?: Preferences;
  rows?: Record<string, string>[];
  columns?: string[];
};
type Workspace = {
  data: AdminData;
  busy: boolean;
  update: (action: Action, form?: FormData) => Promise<void>;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
};
const Context = createContext<Workspace | null>(null);

export function useWorkspace() {
  const workspace = useContext(Context);
  if (!workspace) throw new Error('Missing admin workspace.');
  return workspace;
}

function Login({ onLogin }: { onLogin: () => Promise<void> }) {
  const [loginType, setLoginType] = useState<'admin' | 'staff' | 'subadmin'>('admin');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const setLogin = (type: typeof loginType) => {
    setLoginType(type);
    setMessage('');
  };
  return (
    <div className="grid min-h-screen place-items-center bg-[#0b233a] px-5 py-10">
      <div className="w-full max-w-md rounded-2xl bg-white p-7 shadow-xl sm:p-10">
        <Link href="/" className="inline-flex items-center gap-2 text-xl font-bold text-slate-900">
          <Anchor className="text-teal-700" /> MarineMart
        </Link>
        <h1 className="mb-2 mt-8 text-2xl font-bold">Admin sign in</h1>
        <p className="mb-6 text-sm text-slate-600">{loginType === 'staff'
          ? 'Use the email and password assigned to your staff account.'
          : `Sign in with the ${loginType === 'admin' ? 'administrator' : 'sub-admin'} username and password.`}</p>
        <form className="space-y-5" onSubmit={async event => {
          event.preventDefault();
          const body = Object.fromEntries(new FormData(event.currentTarget));
          setBusy(true);
          try {
            const result = await fetch('/api/admin/session', { method: 'POST', body: JSON.stringify(body) });
            if (!result.ok) setMessage((await result.json()).error);
            else await onLogin();
          } catch { setMessage('Could not connect. Try again.'); }
          finally { setBusy(false); }
        }}>
          {loginType === 'staff'
            ? <label className="mm-field">Email address<input type="email" autoComplete="username" name="email" required /></label>
            : <label className="mm-field">Username<input autoComplete="username" name="username" required /></label>}
          <label className="mm-field">Password<input key={loginType} name="password" type="password" autoComplete="current-password" required /></label>
          {message && <p role="alert" className="text-sm text-red-700">{message}</p>}
          <button disabled={busy} type="submit" className="mm-primary w-full">Sign in <ArrowRight size={16} /></button>
        </form>
        <div className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold text-teal-700">
          {loginType !== 'admin' && <button onClick={() => setLogin('admin')} className="hover:underline">Administrator sign-in</button>}
          {loginType !== 'staff' && <button onClick={() => setLogin('staff')} className="hover:underline">Staff sign-in</button>}
          {loginType !== 'subadmin' && <button onClick={() => setLogin('subadmin')} className="hover:underline">Sub-admin sign-in</button>}
        </div>
      </div>
    </div>
  );
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AdminData | null>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/workspace', { cache: 'no-store' });
      if (response.status === 401) setData(null);
      else if (!response.ok) {
        const message = (await response.json().catch(() => null))?.error;
        setError(message || 'Could not load admin records.');
        return;
      }
      else setData(await response.json());
      setError('');
    } catch { setError('Could not load admin records.'); }
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(refresh, 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  const update = async (action: Action, form = new FormData()) => {
    if (!data || busy) throw new Error('Wait for the current save to finish.');
    form.set('action', JSON.stringify({ ...action, revision: data.revision }));
    setBusy(true);
    try {
      const response = await fetch('/api/admin/workspace', { method: 'POST', body: form });
      if (response.status === 401) { setData(null); return; }
      if (response.status === 413) throw new Error('The upload is too large for the server. Try a smaller file or fewer rows.');
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to save. Please try again.');
      setData(result);
      if (action.section === 'sellers' && typeof BroadcastChannel !== 'undefined') {
        const channel = new BroadcastChannel('maritime-categories');
        channel.postMessage(result.revision);
        channel.close();
      }
    } finally { setBusy(false); }
  };
  const logout = async () => {
    const result = await fetch('/api/admin/session', { method: 'DELETE' });
    if (result.ok) window.location.replace('/');
    else setError('Could not sign out.');
  };
  if (error) return <div className="grid min-h-screen place-content-center gap-3"><p role="alert">{error}</p><button className="mm-primary" onClick={refresh}>Retry</button></div>;
  if (data === undefined) return <div role="status" className="flex min-h-screen items-center justify-center gap-2 text-sm text-slate-600"><LoaderCircle className="animate-spin" size={18} /> Loading admin panel…</div>;
  if (data === null) return <Login onLogin={refresh} />;
  return <Context.Provider value={{ data, busy, update, refresh, logout }}>{children}</Context.Provider>;
}
