const pref = (uid: string) => 'sk-device-order-alerts:' + uid;
const recentEvents = new Map<string, number>();
const DEDUPE_WINDOW_MS = 60_000;

export type DeviceAlertPermission = 'granted' | 'denied' | 'default' | 'unsupported';

export function permissionState(): DeviceAlertPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export function enabled(uid: string): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted' &&
      localStorage.getItem(pref(uid)) === 'on'
    );
  } catch {
    return false;
  }
}

export function revokeAlerts(uid: string): void {
  try {
    localStorage.removeItem(pref(uid));
  } catch {
    // ignore storage errors
  }
}

export async function toggleAlerts(uid: string): Promise<boolean> {
  if (enabled(uid)) {
    revokeAlerts(uid);
    return false;
  }
  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    !('serviceWorker' in navigator) ||
    !(await navigator.serviceWorker.getRegistration())?.active
  ) {
    throw Error('Open the installed app or refresh after installation.');
  }
  if ((await Notification.requestPermission()) !== 'granted') {
    revokeAlerts(uid);
    throw Error('Notifications are blocked in device settings.');
  }
  localStorage.setItem(pref(uid), 'on');
  return true;
}

export function shouldDeliverDeviceAlert(
  dedupeKey: string,
  now = Date.now()
): boolean {
  const previous = recentEvents.get(dedupeKey);
  if (previous !== undefined && now - previous < DEDUPE_WINDOW_MS) {
    return false;
  }
  recentEvents.set(dedupeKey, now);
  // Keep in-memory map bounded
  if (recentEvents.size > 100) {
    for (const [k, ts] of recentEvents) {
      if (now - ts >= DEDUPE_WINDOW_MS) recentEvents.delete(k);
    }
  }
  return true;
}

export async function notify(uid: string, eventKey = 'default'): Promise<void> {
  if (!enabled(uid)) return;
  const dedupeKey = `${uid}:${eventKey}`;
  if (!shouldDeliverDeviceAlert(dedupeKey)) return;
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    if (registration && enabled(uid)) {
      await registration.showNotification("Simply Kate’s", {
        body: 'An order update is available. Open your account for details.',
        tag: 'kitchen-order-update',
      });
    }
  } catch {
    /* The in-app notification remains available. */
  }
}
