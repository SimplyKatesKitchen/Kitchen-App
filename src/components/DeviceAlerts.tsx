import React, { useState } from 'react';
import { Bell, BellOff } from 'lucide-react';
import {
  enabled,
  permissionState,
  toggleAlerts,
} from '../lib/deviceAlerts';

export function DeviceAlerts({ uid }: { uid: string }) {
  const [on, setOn] = useState(() => enabled(uid));
  const [perm, setPerm] = useState(() => permissionState());
  const [message, say] = useState('');

  const statusLabel = on
    ? 'Active on this device'
    : perm === 'denied'
      ? 'Blocked in browser settings'
      : perm === 'unsupported'
        ? 'Unavailable in this browser'
        : 'Off on this device';

  return (
    <section className="rounded-3xl bg-[#FDF3F5] border border-[#EBC8D3] p-5 text-sm text-[#1B1718] space-y-2.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-white border border-[#EBC8D3] flex items-center justify-center shrink-0 text-[#C91852]">
            {on ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
          </div>
          <div>
            <p className="font-semibold text-[#1B1718]">
              Device order alerts ·{' '}
              <span className={on ? 'text-[#3C4D20]' : 'text-[#625A5C]'}>
                {statusLabel}
              </span>
            </p>
            <p className="text-xs text-[#625A5C] mt-0.5 leading-relaxed">
              While the app is open, show a private device alert when an order
              changes. Closing the app can stop device alerts — background push,
              automated email, and SMS alerts are not enabled yet. Add pickups
              to your calendar for an offline reminder.
            </p>
          </div>
        </div>

        <button
          type="button"
          className={`min-h-[42px] px-4 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            on
              ? 'bg-white border border-[#EBC8D3] text-[#982043] hover:bg-[#F9E5EB]'
              : 'bg-[#1B1718] text-white hover:bg-[#C91852]'
          }`}
          aria-pressed={on}
          onClick={async () => {
            try {
              const next = await toggleAlerts(uid);
              setOn(next);
              setPerm(permissionState());
              say(
                next
                  ? 'Device order alerts turned on for this browser.'
                  : 'Device order alerts turned off on this device.'
              );
            } catch (e) {
              setPerm(permissionState());
              say(
                e instanceof Error
                  ? e.message
                  : 'Check notification settings.'
              );
            }
          }}
        >
          {on ? 'Turn off device alerts' : 'Turn on device alerts'}
        </button>
      </div>

      {message && (
        <p role="status" className="text-xs font-medium text-[#982043]">
          {message}
        </p>
      )}
    </section>
  );
}
