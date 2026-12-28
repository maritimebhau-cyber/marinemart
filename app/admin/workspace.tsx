'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { LoaderCircle } from 'lucide-react';
import Login from './Login';
import type { AdminData, Preferences, Section } from './model';

type Action = {
  op: 'save' | 'delete' | 'status' | 'sellerListing' | 'import' | 'settings' | 'backup' | 'restore' | 'deleteBackup';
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
      if ((action.section === 'sellers' || action.section === 'products') && typeof BroadcastChannel !== 'undefined') {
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
  if (data === null) return <Login mode="admin" onLogin={refresh} />;
  return <Context.Provider value={{ data, busy, update, refresh, logout }}>{children}</Context.Provider>;
}
