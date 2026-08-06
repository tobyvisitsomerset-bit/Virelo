import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.ts';
import { useAuth } from '../lib/auth.tsx';

export function SupportModeBanner() {
  const { supportSession, refresh } = useAuth();
  const navigate = useNavigate();
  const [ending, setEnding] = useState(false);

  if (!supportSession) return null;

  async function handleEnd() {
    if (!supportSession) return;
    setEnding(true);
    try {
      await api.endSupportSession(supportSession.id);
      await refresh();
      navigate('/platform/tenants', { replace: true });
    } finally {
      setEnding(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 bg-brand-600 px-6 py-3 text-white">
      <p className="text-sm font-medium">
        Support Mode — viewing <span className="font-bold">{supportSession.tenantName}</span> as Platform Owner ·
        Reason: {supportSession.reason}
      </p>
      <button
        type="button"
        onClick={handleEnd}
        disabled={ending}
        className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-60"
      >
        {ending ? 'Ending…' : 'End Support Session'}
      </button>
    </div>
  );
}
