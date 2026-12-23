import type { Timestamp } from 'firebase/firestore';
import { isSafeAvatarUrl } from './validation';
import type { DmReactionEmoji, DmSenderRole, DmThread } from '../types';

export const ADMIN_TEAM_THREAD_ID = 'admin_team';

export const DM_REACTION_EMOJIS: readonly DmReactionEmoji[] = [
  '❤️',
  '👍',
  '😂',
  '😋',
  '🔥',
  '🙏',
] as const;

export const DM_COMPOSER_EMOJIS: readonly string[] = [
  '😊',
  '❤️',
  '🙏',
  '🔥',
  '😋',
  '🍓',
  '🥗',
  '🧇',
  '🍗',
  '🥑',
  '🍋',
  '🎉',
  '🙌',
  '👍',
  '😂',
  '🥰',
  '✨',
  '💯',
  '📦',
  '⏰',
  '📅',
  '🚗',
  '💛',
  '💐',
] as const;

export interface DmActor {
  uid: string;
  displayName: string;
  email?: string | null;
  photoUrl?: string | null;
  role: DmSenderRole;
}

export function customerThreadId(customerUid: string): string {
  const clean = customerUid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  return `cust_${clean}`;
}

export function adminDirectThreadId(uidA: string, uidB: string): string {
  const sorted = [uidA, uidB]
    .map((id) => id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 56))
    .sort();
  return `admin_${sorted[0]}_${sorted[1]}`.slice(0, 128);
}

export function sanitizeDmAvatar(url?: string | null): string | null {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return null;
  return isSafeAvatarUrl(trimmed) ? trimmed : null;
}

export function getTimestampMs(ts?: Timestamp | null): number {
  if (!ts) return 0;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  return 0;
}

export function formatDmRelativeTime(ts?: Timestamp | null, nowMs = Date.now()): string {
  const ms = getTimestampMs(ts);
  if (!ms) return 'Just now';
  const diffSec = Math.max(0, Math.floor((nowMs - ms) / 1000));
  if (diffSec < 45) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h`;
  const d = new Date(ms);
  const now = new Date(nowMs);
  const yesterday = new Date(nowMs - 86400_000);
  if (
    d.getFullYear() === yesterday.getFullYear() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getDate() === yesterday.getDate()
  ) {
    return 'Yesterday';
  }
  return d.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
  });
}

export function formatDmBubbleTime(ts?: Timestamp | null): string {
  const ms = getTimestampMs(ts);
  if (!ms) return 'Sending…';
  return new Date(ms).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatDmDayLabel(ts?: Timestamp | null, nowMs = Date.now()): string {
  const ms = getTimestampMs(ts);
  if (!ms) return 'Today';
  const d = new Date(ms);
  const now = new Date(nowMs);
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  if (sameDay(d, now)) return 'Today';
  const yesterday = new Date(nowMs - 86400_000);
  if (sameDay(d, yesterday)) return 'Yesterday';
  return d.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(d.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
  });
}

export interface GroupedReaction {
  emoji: DmReactionEmoji;
  count: number;
  reactedByMe: boolean;
}

export function groupMessageReactions(
  reactions: Record<string, DmReactionEmoji> | undefined | null,
  currentUid?: string | null
): GroupedReaction[] {
  if (!reactions) return [];
  const counts = new Map<DmReactionEmoji, { count: number; reactedByMe: boolean }>();
  for (const [uid, emoji] of Object.entries(reactions)) {
    if (!DM_REACTION_EMOJIS.includes(emoji)) continue;
    const prev = counts.get(emoji) ?? { count: 0, reactedByMe: false };
    prev.count += 1;
    if (currentUid && uid === currentUid) {
      prev.reactedByMe = true;
    }
    counts.set(emoji, prev);
  }
  return DM_REACTION_EMOJIS.filter((emoji) => counts.has(emoji)).map((emoji) => ({
    emoji,
    count: counts.get(emoji)!.count,
    reactedByMe: counts.get(emoji)!.reactedByMe,
  }));
}

export function isThreadUnreadForViewer(
  thread: Pick<DmThread, 'kind' | 'unreadByAdmin' | 'unreadByCustomer' | 'lastMessageSenderUid'>,
  viewerRole: DmSenderRole,
  viewerUid: string
): boolean {
  if (viewerRole === 'customer') {
    return Boolean(thread.unreadByCustomer);
  }
  if (thread.kind === 'admin_team') {
    return Boolean(thread.unreadByAdmin && thread.lastMessageSenderUid !== viewerUid);
  }
  return Boolean(thread.unreadByAdmin);
}
