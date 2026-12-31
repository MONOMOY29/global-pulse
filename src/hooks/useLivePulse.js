import { useState, useEffect, useCallback } from 'react';

const SID_KEY = 'gp_visitor_sid_v1';

function getOrCreateVisitorId() {
  try {
    const existing = window.localStorage.getItem(SID_KEY);
    if (existing) return existing;
    const fresh =
      (window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`)
        .replace(/[^a-zA-Z0-9_-]/g, '');
    window.localStorage.setItem(SID_KEY, fresh);
    return fresh;
  } catch {
    return `anon-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }
}

export function useLivePulse() {
  const [stats, setStats] = useState({
    online: 1,
    totalVisitors: 1,
    peakOnline: 1,
    configured: false,
  });

  useEffect(() => {
    let cancelled = false;
    const sid = getOrCreateVisitorId();

    const ping = async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      try {
        const res = await fetch('/api/pulse', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sid }),
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data && Number.isFinite(data.online)) {
          setStats({
            online: Math.max(1, data.online),
            totalVisitors: Math.max(1, data.totalVisitors || data.online),
            peakOnline: Math.max(1, data.peakOnline || data.online),
            configured: Boolean(data.configured),
          });
        }
      } catch {}
    };

    ping();
    const id = setInterval(ping, 25_000);
    const onVisible = () => {
      if (!document.hidden) ping();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      cancelled = true;
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const submitFeedback = useCallback(async ({ rating, message, city }) => {
    const res = await fetch('/api/pulse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'feedback', rating, message, city }),
    });
    return res.ok;
  }, []);

  return { ...stats, submitFeedback };
}