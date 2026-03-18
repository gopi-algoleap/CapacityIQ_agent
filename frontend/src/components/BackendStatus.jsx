import React, { useEffect, useState } from 'react';
import { isOfflineMode, pingBackend } from '../services/api';

function BackendStatus() {
  const [online, setOnline] = useState(!isOfflineMode);

  useEffect(() => {
    let cancelled = false;

    const check = async () => {
      const ok = await pingBackend();
      if (!cancelled) {
        setOnline(ok);
      }
    };

    check();
    const id = setInterval(check, 30000);

    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  const dotColor = online ? '#10b981' : '#f59e0b';
  const label = online ? 'Backend Connected' : 'Demo Mode (Offline)';

  return (
    <div className="fixed bottom-3 left-3 z-20 rounded-full bg-slate-900/90 px-3 py-1.5 text-[11px] text-slate-200 shadow-lg shadow-black/50 border border-slate-700/70">
      <span
        className="mr-2 inline-block h-2 w-2 rounded-full"
        style={{ backgroundColor: dotColor }}
      />
      <span>{label}</span>
    </div>
  );
}

export default BackendStatus;

