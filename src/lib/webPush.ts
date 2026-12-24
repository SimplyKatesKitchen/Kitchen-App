import {measure} from './pushMetrics'
import {
  getDocsFromServer,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import type {
  PushSubscriptionRecord,
  PushTopicKey,
  PushTopics,
  RoutePath,
} from '../types';

const COLLECTION = 'pushSubscriptions';

export const DEFAULT_PUSH_TOPICS: PushTopics = {
  orders: true,
  messages: true,
  announcements: true,
};

export interface PushSupportState {
  supported: boolean;
  iosNeedsHomeScreen: boolean;
  permission: NotificationPermission | 'unsupported';
  isStandalone: boolean;
  isIOS: boolean;
}

export interface VapidStatus {
  configured: boolean;
  publicKey: string | null;
  previewMode?: boolean;
}

export interface AdminPushDispatchResult {
  sent: number;
  failed: number;
  targeted: number;
  pruned: number;
  serverConfigured: boolean;
  error?: string;
}

let cachedVapidStatus: VapidStatus | null = null;

const FIRST_PARTY_CLOUDFLARE_HOSTS = new Set([
  'simplykateskitchen.com',
  'www.simplykateskitchen.com',
  'simply-kates-kitchen.pages.dev',
  'simplykateskitchen.shop',
  'www.simplykateskitchen.shop',
]);

function isPreviewRuntime(): boolean {
  if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) return true;
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  if (FIRST_PARTY_CLOUDFLARE_HOSTS.has(host) || host.endsWith('.pages.dev')) {
    return false;
  }
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.run.app') ||
    host.endsWith('.usercontent.goog') ||
    host.endsWith('.aistudio.google.com')
  );
}

export function resolvePushApiUrl(path: '/api/push-key' | '/api/push'): string {
  if (
    typeof window !== 'undefined' &&
    FIRST_PARTY_CLOUDFLARE_HOSTS.has(window.location.hostname.toLowerCase())
  ) {
    return path;
  }

  const askKate =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_ASK_KATE_ENDPOINT as string | undefined)
      : undefined;

  if (typeof askKate === 'string' && askKate.trim().startsWith('http')) {
    try {
      const parsed = new URL(askKate.trim());
      return `${parsed.origin}${path}`;
    } catch {
      // Fall back to same-origin path
    }
  }
  return path;
}

export function getPushSupportState(): PushSupportState {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      supported: false,
      iosNeedsHomeScreen: false,
      permission: 'unsupported',
      isStandalone: false,
      isIOS: false,
    };
  }

  const ua = navigator.userAgent || '';
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;

  const hasApis =
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window;

  const iosNeedsHomeScreen = isIOS && !isStandalone;
  const permission: NotificationPermission | 'unsupported' =
    'Notification' in window ? Notification.permission : 'unsupported';

  return {
    supported: hasApis && !iosNeedsHomeScreen,
    iosNeedsHomeScreen,
    permission,
    isStandalone,
    isIOS,
  };
}

export function buildDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Browser Device';
  const ua = navigator.userAgent || '';
  let os = 'Device';
  if (/iPhone/i.test(ua)) os = 'iPhone';
  else if (/iPad/i.test(ua)) os = 'iPad';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/Mac OS X/i.test(ua)) os = 'Mac';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Linux/i.test(ua)) os = 'Linux';

  let browser = 'Browser';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = 'Chrome';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari';

  return `${os} · ${browser}`.slice(0, 80);
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function hashEndpointHex(endpoint: string): Promise<string> {
  const bytes = new TextEncoder().encode(endpoint);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const arr = Array.from(new Uint8Array(digest)).slice(0, 12);
    return arr.map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 2166136261;
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i];
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export async function makePushDocId(uid: string, endpoint: string): Promise<string> {
  const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'user';
  const suffix = await hashEndpointHex(endpoint);
  return `${safeUid}_${suffix}`;
}

export async function fetchVapidStatus(force = false): Promise<VapidStatus> {
  if (cachedVapidStatus && !force) return cachedVapidStatus;

  const envPub =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined)
      : undefined;

  try {
    const res = await fetch(resolvePushApiUrl('/api/push-key'), {
      method: 'GET',
      cache: 'no-store',
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = (await res.json()) as {
        configured?: boolean;
        publicKey?: string | null;
      };
      if (data.configured && typeof data.publicKey === 'string' && data.publicKey.length >= 40) {
        cachedVapidStatus = { configured: true, publicKey: data.publicKey, previewMode: false };
        return cachedVapidStatus;
      }
      cachedVapidStatus = { configured: false, publicKey: null, previewMode: isPreviewRuntime() };
      return cachedVapidStatus;
    }
  } catch {
    // Fall through cleanly in local development or preview environments
  }

  if (typeof envPub === 'string' && envPub.trim().length >= 40) {
    cachedVapidStatus = { configured: true, publicKey: envPub.trim(), previewMode: false };
    return cachedVapidStatus;
  }

  cachedVapidStatus = { configured: false, publicKey: null, previewMode: isPreviewRuntime() };
  return cachedVapidStatus;
}

export async function getCurrentBrowserSubscription(): Promise<PushSubscription | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg || !reg.pushManager) return null;
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function loadMyPushSubscription(
  uid: string
): Promise<PushSubscriptionRecord | null> {
  if (!uid) return null;
  const sub = await getCurrentBrowserSubscription();
  if (!sub?.endpoint) return null;
  try {
    const id = await makePushDocId(uid, sub.endpoint);
    const snap = await getDoc(doc(db, COLLECTION, id));
    if (!snap.exists()) return null;
    return {
      id: snap.id,
      ...(snap.data() as Omit<PushSubscriptionRecord, 'id'>),
    };
  } catch {
    return null;
  }
}

export async function subscribeDeviceToPush(params: {
  uid: string;
  role: 'admin' | 'customer';
  topics?: PushTopics;
}): Promise<{ record: PushSubscriptionRecord }> {
  const { uid, role, topics = DEFAULT_PUSH_TOPICS } = params;
  const state = getPushSupportState();
  if (state.iosNeedsHomeScreen) {
    throw new Error(
      'On iPhone/iPad, tap the Share button in Safari and choose "Add to Home Screen" first, then open the installed app to enable push notifications.'
    );
  }
  if (!state.supported) {
    throw new Error('This browser does not support background push notifications.');
  }

  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }
  if (permission !== 'granted') {
    throw new Error(
      'Notifications are blocked for this site. Allow notifications in your browser or device settings and try again.'
    );
  }

  const vapid = await fetchVapidStatus(true);
  if (!vapid.configured || !vapid.publicKey) {
    throw new Error('PUSH_KEYS_UNCONFIGURED');
  }

  const registration = await navigator.serviceWorker.ready;
  if (!registration?.pushManager) {
    throw new Error('Service Worker push manager is not ready yet. Reload the app and try again.');
  }

  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapid.publicKey),
    });
  }

  const json = subscription.toJSON();
  const endpoint = json.endpoint || subscription.endpoint;
  const p256dh = json.keys?.p256dh || '';
  const authKey = json.keys?.auth || '';

  if (!endpoint || !p256dh || !authKey) {
    throw new Error('Browser did not return valid Web Push encryption keys.');
  }

  const cleanTopics: PushTopics = {
    orders: Boolean(topics.orders),
    messages: Boolean(topics.messages),
    announcements: Boolean(topics.announcements),
  };

  const docId = await makePushDocId(uid, endpoint);
  const docRef = doc(db, COLLECTION, docId);
  const deviceLabel = buildDeviceLabel();

  try {
    // A missing document has no owner. Query the caller's records instead.
    const existingSnap = await getDocsFromServer(query(collection(db,COLLECTION),where('userId','==',uid)));
    if (existingSnap.docs.some(d=>d.id===docId)) {
      await updateDoc(docRef, {
        endpoint,
        p256dh,
        auth: authKey,
        topics: cleanTopics,
        deviceLabel,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        userId: uid,
        userRole: role,
        endpoint,
        p256dh,
        auth: authKey,
        topics: cleanTopics,
        deviceLabel,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      measure('enabled');
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${COLLECTION}/${docId}`);
  }

  return {
    record: {
      id: docId,
      userId: uid,
      userRole: role,
      endpoint,
      p256dh,
      auth: authKey,
      topics: cleanTopics,
      deviceLabel,
    },
  };
}

export async function updatePushTopics(
  uid: string,
  topics: PushTopics
): Promise<void> {
  const sub = await getCurrentBrowserSubscription();
  if (!sub?.endpoint) return;
  const docId = await makePushDocId(uid, sub.endpoint);
  try {
    await updateDoc(doc(db, COLLECTION, docId), {
      topics: {
        orders: Boolean(topics.orders),
        messages: Boolean(topics.messages),
        announcements: Boolean(topics.announcements),
      },
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${COLLECTION}/${docId}`);
  }
}

export async function unsubscribeDeviceFromPush(uid: string): Promise<void> {
  const sub = await getCurrentBrowserSubscription();
  const endpoint = sub?.endpoint;
  if (sub) {
    try {
      await sub.unsubscribe();
    } catch {
      // Continue deleting Firestore record even if browser already revoked sub
    }
  }
  if (uid && endpoint) {
    const docId = await makePushDocId(uid, endpoint);
    try {
      await deleteDoc(doc(db, COLLECTION, docId));
      measure('disabled');
    } catch {
      // Ignore if already deleted
    }
  }
}

export async function fetchAdminPushSubscriptions(): Promise<PushSubscriptionRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, COLLECTION), limit(250)));
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<PushSubscriptionRecord, 'id'>),
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, COLLECTION);
    return [];
  }
}

export async function sendAdminPushNotification(params: {
  marketing?: {campaign:string; tickets:Map<string,string>; image:string};
  title: string;
  body: string;
  route?: RoutePath;
  tag?: string;
  topic?: PushTopicKey;
  targetUids?: string[];
  excludeUids?: string[];
  targetRole?: 'admin' | 'customer' | 'all';
  ignoreTopicOptIn?: boolean;
  urgency?: 'very-low' | 'low' | 'normal' | 'high';
}): Promise<AdminPushDispatchResult> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    return {
      sent: 0,
      failed: 0,
      targeted: 0,
      pruned: 0,
      serverConfigured: false,
      error: 'Not signed in.',
    };
  }

  let idToken = '';
  try {
    idToken = await currentUser.getIdToken();
  } catch {
    return {
      sent: 0,
      failed: 0,
      targeted: 0,
      pruned: 0,
      serverConfigured: false,
      error: 'Could not obtain admin auth token.',
    };
  }

  let subs: PushSubscriptionRecord[] = [];
  try {
    if(params.marketing){
      const rows=await getDocsFromServer(query(collection(db,COLLECTION),limit(251)))
      if(rows.size>250)throw Error('Device limit')
      subs=rows.docs.map(d=>({...d.data(),id:d.id} as PushSubscriptionRecord))
    }else if (params.targetUids && params.targetUids.length === 1) {
      const q = query(
        collection(db, COLLECTION),
        where('userId', '==', params.targetUids[0]),
        limit(20)
      );
      const snap = await getDocs(q);
      subs = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<PushSubscriptionRecord, 'id'>),
      }));
    } else {
      subs = await fetchAdminPushSubscriptions();
    }
  } catch {
    return {
      sent: 0,
      failed: 0,
      targeted: 0,
      pruned: 0,
      serverConfigured: true,
      error: 'Could not read push subscriptions.',
    };
  }

  const targetUidSet = params.targetUids ? new Set(params.targetUids) : null;
  const excludeUidSet = params.excludeUids ? new Set(params.excludeUids) : null;

  const matched = subs.filter((s) => {
    if (!s.endpoint || !s.p256dh || !s.auth) return false;
    if(params.marketing&&!params.marketing.tickets.has(s.id))return false;
    if (targetUidSet && !targetUidSet.has(s.userId)) return false;
    if (excludeUidSet && excludeUidSet.has(s.userId)) return false;
    if (params.targetRole && params.targetRole !== 'all' && s.userRole !== params.targetRole) {
      return false;
    }
    if (!params.ignoreTopicOptIn && params.topic) {
      if (!s.topics?.[params.topic]) return false;
    }
    return true;
  });

  if (matched.length === 0) {
    const status = await fetchVapidStatus();
    return {
      sent: 0,
      failed: 0,
      targeted: 0,
      pruned: 0,
      serverConfigured: status.configured,
    };
  }

  const endpointToDocId = new Map<string, string>();
  matched.forEach((m) => endpointToDocId.set(m.endpoint, m.id));

  let sent = 0;
  let failed = 0;
  const expiredEndpoints: string[] = [];

  for (let i = 0; i < matched.length; i += 50) {
    const batch = matched.slice(i, i + 50);
    try {
      const res = await fetch(resolvePushApiUrl('/api/push'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          title: params.title.trim().slice(0, 80),
          body: params.body.trim().slice(0, 240),
          route: params.route || 'notifications',
          tag: params.tag || 'sk-kitchen',
          urgency: params.urgency || 'normal',
          campaign: params.marketing?.campaign,
          image: params.marketing?.image,
          subscriptions: batch.map((s) => ({
            visit:params.marketing?.tickets.get(s.id),
            endpoint: s.endpoint,
            p256dh: s.p256dh,
            auth: s.auth,
          })),
        }),
      });

      if (res.status === 503) {
        return {
          sent,
          failed: failed + batch.length,
          targeted: matched.length,
          pruned: 0,
          serverConfigured: false,
          error: 'Push delivery is inactive in this environment. Production push uses your configured Cloudflare Pages environment variables.',
        };
      }

      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        return {
          sent,
          failed: failed + batch.length,
          targeted: matched.length,
          pruned: 0,
          serverConfigured: true,
          error: errData.error || `Push delivery failed (HTTP ${res.status}).`,
        };
      }

      const data = (await res.json()) as {
        rejected?:number;
        sent?: number;
        failed?: number;
        expiredEndpoints?: string[];
      };
      sent += data.sent || 0;
      failed += (data.failed || 0)+(data.rejected || 0);
      if (Array.isArray(data.expiredEndpoints)) {
        expiredEndpoints.push(...data.expiredEndpoints);
      }
    } catch {
      failed += batch.length;
    }
  }

  let pruned = 0;
  for (const endpoint of expiredEndpoints) {
    const docId = endpointToDocId.get(endpoint);
    if (!docId) continue;
    try {
      await deleteDoc(doc(db, COLLECTION, docId));
      pruned += 1;
    } catch {
      // Non-fatal cleanup
    }
  }

  return {
    sent,
    failed,
    targeted: matched.length,
    pruned,
    serverConfigured: true,
  };
}
