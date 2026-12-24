import React, { useEffect, useState } from 'react';
import {
  Bell,
  BellOff,
  CheckCircle2,
  Share,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  enabled as foregroundEnabled,
  permissionState,
  toggleAlerts as toggleForegroundAlerts,
} from '../lib/deviceAlerts';
import {
  DEFAULT_PUSH_TOPICS,
  fetchVapidStatus,
  getCurrentBrowserSubscription,
  getPushSupportState,
  loadMyPushSubscription,
  subscribeDeviceToPush,
  unsubscribeDeviceFromPush,
  updatePushTopics,
} from '../lib/webPush';
import type { PushTopicKey, PushTopics } from '../types';

const TOPIC_OPTIONS: Array<{
  key: PushTopicKey;
  label: string;
  desc: string;
}> = [
  {
    key: 'orders',
    label: 'Order & Pickup Updates',
    desc: 'Confirmed, preparing, and ready-for-pickup alerts',
  },
  {
    key: 'messages',
    label: 'Direct Messages',
    desc: 'Replies from Simply Kate’s kitchen team',
  },
  {
    key: 'announcements',
    label: 'Weekly Menu & Pop-Up Drops',
    desc: 'Fresh menu launches and special kitchen alerts',
  },
];

export function DeviceAlerts({ uid }: { uid: string }) {
  const { isAdmin } = useAuth();
  const [support, setSupport] = useState(() => getPushSupportState());
  const [serverReady, setServerReady] = useState<boolean | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [pushActive, setPushActive] = useState(false);
  const [fgOn, setFgOn] = useState(() => foregroundEnabled(uid));
  const [topics, setTopics] = useState<PushTopics>(DEFAULT_PUSH_TOPICS);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setSupport(getPushSupportState());
    setFgOn(foregroundEnabled(uid));

    const hydrate = async () => {
      const [vapid, browserSub, record] = await Promise.all([
        fetchVapidStatus(),
        getCurrentBrowserSubscription(),
        loadMyPushSubscription(uid),
      ]);
      if (cancelled) return;
      setServerReady(vapid.configured);
      setPreviewMode(Boolean(vapid.previewMode));
      setPushActive(Boolean(browserSub && record));
      if (record?.topics) {
        setTopics(record.topics);
      }
    };

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [uid]);

  const handleTogglePush = async () => {
    setBusy(true);
    setMessage('');
    setError('');
    try {
      if (pushActive) {
        await unsubscribeDeviceFromPush(uid);
        if (fgOn) {
          const nextFg = await toggleForegroundAlerts(uid).catch(() => false);
          setFgOn(nextFg);
        }
        setPushActive(false);
        setSupport(getPushSupportState());
        setMessage('Push notifications turned off for this device.');
        return;
      }

      // If browser supports background Web Push and server keys are active, subscribe fully
      if (support.supported && serverReady !== false) {
        try {
          const { record } = await subscribeDeviceToPush({
            uid,
            role: isAdmin ? 'admin' : 'customer',
            topics,
          });
          setPushActive(true);
          setServerReady(true);
          setTopics(record.topics);
          // Also keep foreground alerts synced when app is open
          if (!fgOn) {
            const nextFg = await toggleForegroundAlerts(uid).catch(() => false);
            setFgOn(nextFg);
          }
          setSupport(getPushSupportState());
          setMessage(
            'Push notifications enabled! This device will receive alerts even when the app is closed.'
          );
          return;
        } catch (err) {
          if (err instanceof Error && err.message === 'PUSH_KEYS_UNCONFIGURED') {
            setServerReady(false);
            // Fall through smoothly to foreground alerts below
          } else {
            throw err;
          }
        }
      }

      // Fallback: foreground device alerts if server VAPID keys are not added yet
      const nextFg = await toggleForegroundAlerts(uid);
      setFgOn(nextFg);
      setSupport(getPushSupportState());
      setMessage(
        nextFg
          ? previewMode
            ? 'In-app device alerts turned on for preview (background lock-screen push runs on https://simplykateskitchen.com).'
            : 'In-app device alerts turned on.'
          : 'Device alerts turned off on this device.'
      );
    } catch (err) {
      setSupport(getPushSupportState());
      setError(
        err instanceof Error
          ? err.message
          : 'Could not update notification settings.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleTopicChange = async (key: PushTopicKey, checked: boolean) => {
    const next: PushTopics = { ...topics, [key]: checked };
    setTopics(next);
    if (!pushActive) return;
    setError('');
    try {
      await updatePushTopics(uid, next);
      setMessage('Saved your push notification topics.');
    } catch {
      setError('Could not update notification topic. Please try again.');
    }
  };

  const perm = permissionState();
  const anyActive = pushActive || fgOn;
  const statusLabel = pushActive
    ? 'Background Push Active'
    : fgOn
      ? 'Open-App Alerts Active'
      : support.iosNeedsHomeScreen
        ? 'Add to Home Screen for iPhone Push'
        : perm === 'denied'
          ? 'Blocked in Browser Settings'
          : !support.supported
            ? 'Unavailable in This Browser'
            : 'Off on This Device';

  return (
    <section className="rounded-3xl bg-[#FDF3F5] border border-[#EBC8D3] p-5 sm:p-6 text-sm text-[#1B1718] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${
              pushActive
                ? 'bg-[#1B1718] border-[#1B1718] text-[#F6B3C7]'
                : 'bg-white border-[#EBC8D3] text-[#C91852]'
            }`}
          >
            {anyActive ? (
              <Bell className="w-4 h-4" />
            ) : (
              <BellOff className="w-4 h-4" />
            )}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-semibold text-[#1B1718]">
                Device Push Notifications
              </p>
              <span
                className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                  pushActive
                    ? 'bg-[#EEF2E6] text-[#3C4D20] border border-[#CBD6B6]'
                    : fgOn
                      ? 'bg-white text-[#982043] border border-[#EBC8D3]'
                      : 'bg-white text-[#625A5C] border border-[#E8DFE0]'
                }`}
              >
                {statusLabel}
              </span>
            </div>
            <p className="text-xs text-[#625A5C] leading-relaxed">
              {pushActive
                ? 'This device is registered to receive instant lock-screen alerts for order progress, private direct messages, and weekly kitchen drops — even when the app is closed.'
                : support.iosNeedsHomeScreen
                  ? 'Apple requires installing this app to your iPhone/iPad Home Screen before iOS can deliver lock-screen push notifications.'
                  : serverReady === false
                    ? previewMode
                      ? 'Background lock-screen push runs on https://simplykateskitchen.com. You can still test open-app device alerts here in preview.'
                      : 'Background push is temporarily unavailable. You can still turn on open-app device alerts right now.'
                    : 'Get instant lock-screen notifications when your order is ready for pickup, when Kate replies to your DM, or when a new weekly menu drops.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={busy || support.iosNeedsHomeScreen}
          aria-pressed={anyActive}
          onClick={() => void handleTogglePush()}
          className={`min-h-[42px] px-5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
            anyActive
              ? 'bg-white border border-[#EBC8D3] text-[#982043] hover:bg-[#F9E5EB]'
              : 'bg-[#C91852] text-white hover:bg-[#A51141] shadow-sm'
          }`}
        >
          {busy
            ? 'Updating…'
            : pushActive
              ? 'Turn Off Push'
              : fgOn
                ? 'Turn Off Alerts'
                : 'Enable Push Notifications'}
        </button>
      </div>

      {/* iPhone / iPad Add to Home Screen step-by-step */}
      {support.iosNeedsHomeScreen && (
        <div className="rounded-2xl bg-white border border-[#EBC8D3] p-4 flex items-start gap-3 text-xs text-[#4E4649]">
          <Smartphone className="w-4 h-4 text-[#C91852] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-[#1B1718]">
              Unlock iPhone / iPad Push Notifications in 2 Quick Steps:
            </p>
            <ol className="list-decimal list-inside space-y-0.5 leading-relaxed">
              <li>
                Tap the{' '}
                <span className="inline-flex items-center gap-0.5 font-semibold text-[#1B1718]">
                  <Share className="w-3 h-3 text-[#C91852]" /> Share
                </span>{' '}
                button in Safari and choose{' '}
                <strong className="text-[#1B1718]">Add to Home Screen</strong>.
              </li>
              <li>
                Open <strong className="text-[#1B1718]">Simply Kate&apos;s</strong> from your
                Home Screen, then tap{' '}
                <strong className="text-[#1B1718]">Enable Push Notifications</strong> here.
              </li>
            </ol>
          </div>
        </div>
      )}

      {/* Per-topic toggles */}
      {!support.iosNeedsHomeScreen && support.supported && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
          {TOPIC_OPTIONS.map((item) => (
            <label
              key={item.key}
              className="flex items-start gap-2.5 rounded-2xl bg-white border border-[#EFE2E6] p-3 cursor-pointer hover:border-[#C91852]/50 transition-colors"
            >
              <input
                type="checkbox"
                checked={topics[item.key]}
                onChange={(e) => void handleTopicChange(item.key, e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-[#C91852] shrink-0"
              />
              <span className="min-w-0">
                <span className="block text-xs font-semibold text-[#1B1718]">
                  {item.label}
                </span>
                <span className="block text-[11px] text-[#6E5F64] leading-snug mt-0.5">
                  {item.desc}
                </span>
              </span>
            </label>
          ))}
        </div>
      )}

      {message && (
        <p
          role="status"
          className="text-xs font-medium text-[#3C4D20] bg-[#EEF2E6] border border-[#CBD6B6] rounded-xl px-3.5 py-2 flex items-center gap-2"
        >
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{message}</span>
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="text-xs font-medium text-[#A51141] bg-white border border-[#EBC8D3] rounded-xl px-3.5 py-2 flex items-center gap-2"
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </section>
  );
}
