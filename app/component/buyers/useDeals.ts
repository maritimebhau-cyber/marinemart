import { useEffect, useState } from 'react';
import type { Deal, DealAction } from '../../api/buyer/deals/route';

const endpoint = '/api/buyer/deals';

export function useDeals(active: 'home' | 'dealhub' | null) {
  const [deals, setDeals] = useState<Deal[]>();
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!active || saving) return;
    const controller = new AbortController();
    const { signal } = controller;
    let loading = false;
    async function refresh() {
      if (document.hidden || loading) return;
      loading = true;
      try {
        const response = await fetch(endpoint, { cache: 'no-store', signal });
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!signal.aborted) {
          setDeals(data);
          setLoadError(false);
        }
      } catch {
        if (!signal.aborted) setLoadError(true);
      } finally {
        loading = false;
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [active, saving]);

  async function save(action: DealAction): Promise<string> {
    setSaving(true);
    try {
      const response = await fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(action),
      });
      const data = await response.json();
      if (!response.ok) return data.error || 'Could not save this negotiation.';
      setDeals(data);
      setLoadError(false);
      return '';
    } catch {
      return 'Could not save this negotiation. Please try again.';
    } finally {
      setSaving(false);
    }
  }

  return { deals, loadError, saving, save };
}
