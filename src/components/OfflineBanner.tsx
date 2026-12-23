import React, { useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';

export const OfflineBanner: React.FC = () => {
  const [offline, setOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const onOffline = () => setOffline(true);
    const onOnline = () => setOffline(false);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-[#1B1718] text-white border-b border-[#C91852]/50 px-4 py-2.5 text-xs"
    >
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <WifiOff className="w-4 h-4 text-[#F6B3C7] shrink-0" aria-hidden="true" />
          <span>
            You appear offline. Cached pages remain viewable; reconnect to submit orders or save updates.
          </span>
        </div>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="min-h-[32px] px-3 rounded-full bg-[#C91852] hover:bg-[#A51141] text-white font-semibold inline-flex items-center gap-1.5"
        >
          <RefreshCw className="w-3 h-3" aria-hidden="true" />
          <span>Retry</span>
        </button>
      </div>
    </div>
  );
};
