import {
  collection,
  deleteField,
  doc,
  FieldPath,
  getDoc,
  getDocFromServer,
  getDocs,
  getDocsFromServer,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { clampText, sanitizeId } from './validation';
import {
  ADMIN_TEAM_THREAD_ID,
  adminDirectThreadId,
  customerThreadId,
  DM_COMPOSER_EMOJIS,
  DM_REACTION_EMOJIS,
  formatDmBubbleTime,
  formatDmDayLabel,
  formatDmRelativeTime,
  getTimestampMs,
  groupMessageReactions,
  isThreadUnreadForViewer,
  sanitizeDmAvatar,
  type DmActor,
  type GroupedReaction,
} from './dmHelpers';
import type {
  DmMessage,
  DmReactionEmoji,
  DmSenderRole,
  DmThread,
  UserProfile,
} from '../types';

export {
  ADMIN_TEAM_THREAD_ID,
  adminDirectThreadId,
  customerThreadId,
  DM_COMPOSER_EMOJIS,
  DM_REACTION_EMOJIS,
  formatDmBubbleTime,
  formatDmDayLabel,
  formatDmRelativeTime,
  getTimestampMs,
  groupMessageReactions,
  isThreadUnreadForViewer,
  sanitizeDmAvatar,
  type DmActor,
  type GroupedReaction,
};

function mapThreadDoc(id: string, data: Record<string, unknown>): DmThread {
  return {
    id,
    kind: data.kind === 'admin_team' ? 'admin_team' : 'customer_support',
    title: typeof data.title === 'string' ? data.title : 'Direct Message',
    customerUid: typeof data.customerUid === 'string' ? data.customerUid : null,
    customerName: typeof data.customerName === 'string' ? data.customerName : null,
    customerEmail: typeof data.customerEmail === 'string' ? data.customerEmail : null,
    customerPhotoUrl:
      typeof data.customerPhotoUrl === 'string' ? data.customerPhotoUrl : null,
    participantIds: Array.isArray(data.participantIds)
      ? data.participantIds.filter((v): v is string => typeof v === 'string')
      : null,
    createdBy: typeof data.createdBy === 'string' ? data.createdBy : '',
    lastMessageText:
      typeof data.lastMessageText === 'string' ? data.lastMessageText : '',
    lastMessageSenderUid:
      typeof data.lastMessageSenderUid === 'string' ? data.lastMessageSenderUid : '',
    lastMessageSenderName:
      typeof data.lastMessageSenderName === 'string' ? data.lastMessageSenderName : '',
    lastMessageSenderRole:
      data.lastMessageSenderRole === 'admin' ? 'admin' : 'customer',
    lastMessageAt: (data.lastMessageAt as Timestamp | null) ?? null,
    unreadByAdmin: Boolean(data.unreadByAdmin),
    unreadByCustomer: Boolean(data.unreadByCustomer),
    createdAt: (data.createdAt as Timestamp | null) ?? null,
    updatedAt: (data.updatedAt as Timestamp | null) ?? null,
  };
}

function mapMessageDoc(id: string, data: Record<string, unknown>): DmMessage {
  const rawReactions =
    data.reactions && typeof data.reactions === 'object'
      ? (data.reactions as Record<string, DmReactionEmoji>)
      : {};
  return {
    id,
    threadId: typeof data.threadId === 'string' ? data.threadId : '',
    senderUid: typeof data.senderUid === 'string' ? data.senderUid : '',
    senderName: typeof data.senderName === 'string' ? data.senderName : 'Member',
    senderRole: data.senderRole === 'admin' ? 'admin' : 'customer',
    senderPhotoUrl:
      typeof data.senderPhotoUrl === 'string' ? data.senderPhotoUrl : null,
    text: typeof data.text === 'string' ? data.text : '',
    reactions: rawReactions,
    createdAt: (data.createdAt as Timestamp | null) ?? null,
    updatedAt: (data.updatedAt as Timestamp | null) ?? null,
  };
}

export function subscribeAdminThreads(
  onData: (threads: DmThread[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, 'dmThreads'),
    orderBy('lastMessageAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => mapThreadDoc(d.id, d.data())));
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'dmThreads');
      } catch (e) {
        onError?.(e instanceof Error ? e : new Error('Could not load messages.'));
      }
    }
  );
}

export async function fetchAdminThreadsFromServer(): Promise<DmThread[]> {
  const q = query(
    collection(db, 'dmThreads'),
    orderBy('lastMessageAt', 'desc'),
    limit(50)
  );
  try {
    const snap = await getDocsFromServer(q);
    return snap.docs.map((d) => mapThreadDoc(d.id, d.data()));
  } catch {
    try {
      const snap = await getDocs(q);
      return snap.docs.map((d) => mapThreadDoc(d.id, d.data()));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'dmThreads');
    }
  }
}

export function subscribeCustomerThread(
  customerUid: string,
  onData: (thread: DmThread | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const tid = customerThreadId(customerUid);
  const ref = doc(db, 'dmThreads', tid);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapThreadDoc(snap.id, snap.data()));
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, `dmThreads/${tid}`);
      } catch (e) {
        onError?.(e instanceof Error ? e : new Error('Could not load conversation.'));
      }
    }
  );
}

export async function fetchCustomerThreadFromServer(
  customerUid: string
): Promise<DmThread | null> {
  const tid = customerThreadId(customerUid);
  const ref = doc(db, 'dmThreads', tid);
  try {
    const snap = await getDocFromServer(ref);
    return snap.exists() ? mapThreadDoc(snap.id, snap.data()) : null;
  } catch {
    try {
      const snap = await getDoc(ref);
      return snap.exists() ? mapThreadDoc(snap.id, snap.data()) : null;
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `dmThreads/${tid}`);
    }
  }
}

export function subscribeThreadMessages(
  threadId: string,
  onData: (messages: DmMessage[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, 'dmThreads', threadId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => mapMessageDoc(d.id, d.data())));
    },
    (err) => {
      try {
        handleFirestoreError(
          err,
          OperationType.LIST,
          `dmThreads/${threadId}/messages`
        );
      } catch (e) {
        onError?.(e instanceof Error ? e : new Error('Could not load messages.'));
      }
    }
  );
}

export async function fetchThreadMessagesFromServer(
  threadId: string
): Promise<DmMessage[]> {
  const q = query(
    collection(db, 'dmThreads', threadId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(100)
  );
  try {
    const snap = await getDocsFromServer(q);
    return snap.docs.map((d) => mapMessageDoc(d.id, d.data()));
  } catch {
    try {
      const snap = await getDocs(q);
      return snap.docs.map((d) => mapMessageDoc(d.id, d.data()));
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.LIST,
        `dmThreads/${threadId}/messages`
      );
    }
  }
}

export async function ensureAdminTeamThread(actor: DmActor): Promise<DmThread> {
  const ref = doc(db, 'dmThreads', ADMIN_TEAM_THREAD_ID);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    return mapThreadDoc(snap.id, snap.data());
  }
  const payload = {
    kind: 'admin_team' as const,
    title: 'Kitchen Admin Team',
    customerUid: null,
    customerName: null,
    customerEmail: null,
    customerPhotoUrl: null,
    participantIds: [actor.uid],
    createdBy: actor.uid,
    lastMessageText: 'Private admin team channel created.',
    lastMessageSenderUid: actor.uid,
    lastMessageSenderName: clampText(actor.displayName || 'Admin', 120),
    lastMessageSenderRole: 'admin' as const,
    lastMessageAt: serverTimestamp(),
    unreadByAdmin: false,
    unreadByCustomer: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(ref, payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `dmThreads/${ADMIN_TEAM_THREAD_ID}`);
  }
  const created = await getDoc(ref);
  return created.exists()
    ? mapThreadDoc(created.id, created.data())
    : {
        id: ADMIN_TEAM_THREAD_ID,
        ...payload,
        lastMessageAt: null,
        createdAt: null,
        updatedAt: null,
      };
}

export async function ensureAdminDirectThread(
  targetAdmin: Pick<UserProfile, 'uid' | 'displayName' | 'email' | 'photoUrl'>,
  actor: DmActor
): Promise<DmThread> {
  const tid = adminDirectThreadId(actor.uid, targetAdmin.uid);
  const ref = doc(db, 'dmThreads', tid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    return mapThreadDoc(snap.id, snap.data());
  }
  const targetName = clampText(
    targetAdmin.displayName || targetAdmin.email?.split('@')[0] || 'Admin',
    56
  );
  const actorName = clampText(
    actor.displayName || actor.email?.split('@')[0] || 'Admin',
    56
  );
  const title = clampText(`${actorName} & ${targetName}`, 120);
  const payload = {
    kind: 'admin_team' as const,
    title,
    customerUid: null,
    customerName: targetName,
    customerEmail: clampText(targetAdmin.email || '', 160) || null,
    customerPhotoUrl: sanitizeDmAvatar(targetAdmin.photoUrl),
    participantIds: [actor.uid, targetAdmin.uid],
    createdBy: actor.uid,
    lastMessageText: '',
    lastMessageSenderUid: actor.uid,
    lastMessageSenderName: clampText(actor.displayName || 'Admin', 120),
    lastMessageSenderRole: 'admin' as const,
    lastMessageAt: serverTimestamp(),
    unreadByAdmin: false,
    unreadByCustomer: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(ref, payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `dmThreads/${tid}`);
  }
  const created = await getDoc(ref);
  return created.exists()
    ? mapThreadDoc(created.id, created.data())
    : {
        id: tid,
        ...payload,
        lastMessageAt: null,
        createdAt: null,
        updatedAt: null,
      };
}

export async function ensureCustomerThread(
  customer: Pick<UserProfile, 'uid' | 'displayName' | 'email' | 'photoUrl'>,
  actor: DmActor
): Promise<DmThread> {
  const tid = customerThreadId(customer.uid);
  const ref = doc(db, 'dmThreads', tid);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    return mapThreadDoc(snap.id, snap.data());
  }
  const cleanName = clampText(
    customer.displayName || customer.email?.split('@')[0] || 'Customer',
    120
  );
  const payload = {
    kind: 'customer_support' as const,
    title: cleanName,
    customerUid: customer.uid,
    customerName: cleanName,
    customerEmail: clampText(customer.email || '', 160) || null,
    customerPhotoUrl: sanitizeDmAvatar(customer.photoUrl),
    participantIds: [customer.uid],
    createdBy: actor.uid,
    lastMessageText: '',
    lastMessageSenderUid: actor.uid,
    lastMessageSenderName: clampText(actor.displayName || cleanName, 120),
    lastMessageSenderRole: actor.role,
    lastMessageAt: serverTimestamp(),
    unreadByAdmin: actor.role === 'customer',
    unreadByCustomer: actor.role === 'admin',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(ref, payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `dmThreads/${tid}`);
  }
  const created = await getDoc(ref);
  return created.exists()
    ? mapThreadDoc(created.id, created.data())
    : {
        id: tid,
        ...payload,
        lastMessageAt: null,
        createdAt: null,
        updatedAt: null,
      };
}

export async function sendDmMessage(params: {
  thread: DmThread;
  actor: DmActor;
  text: string;
}): Promise<void> {
  const { thread, actor } = params;
  const cleanText = clampText(params.text, 2000);
  if (!cleanText) return;

  const senderName = clampText(
    actor.displayName || actor.email?.split('@')[0] || (actor.role === 'admin' ? 'Kitchen Team' : 'Customer'),
    120
  );
  const senderPhotoUrl = sanitizeDmAvatar(actor.photoUrl);
  const threadRef = doc(db, 'dmThreads', thread.id);
  const msgId = sanitizeId('msg');
  const msgRef = doc(db, 'dmThreads', thread.id, 'messages', msgId);

  const previewText = clampText(cleanText.replace(/\s+/g, ' '), 300);

  // Ensure thread exists before creating the subcollection message (rules check exists(threadPath))
  const existingThreadSnap = await getDoc(threadRef);
  if (!existingThreadSnap.exists()) {
    const createPayload = {
      kind: thread.kind,
      title: clampText(thread.title || senderName, 120),
      customerUid: thread.kind === 'customer_support' ? (thread.customerUid ?? actor.uid) : null,
      customerName: thread.customerName ? clampText(thread.customerName, 120) : null,
      customerEmail: thread.customerEmail ? clampText(thread.customerEmail, 160) : null,
      customerPhotoUrl: sanitizeDmAvatar(thread.customerPhotoUrl),
      participantIds: thread.participantIds ?? [actor.uid],
      createdBy: actor.uid,
      lastMessageText: previewText,
      lastMessageSenderUid: actor.uid,
      lastMessageSenderName: senderName,
      lastMessageSenderRole: actor.role,
      lastMessageAt: serverTimestamp(),
      unreadByAdmin: thread.kind === 'admin_team' ? true : actor.role === 'customer',
      unreadByCustomer: thread.kind === 'customer_support' && actor.role === 'admin',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(threadRef, createPayload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `dmThreads/${thread.id}`);
    }
  }

  try {
    await setDoc(msgRef, {
      threadId: thread.id,
      senderUid: actor.uid,
      senderName,
      senderRole: actor.role,
      senderPhotoUrl,
      text: cleanText,
      reactions: {},
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.CREATE,
      `dmThreads/${thread.id}/messages/${msgId}`
    );
  }

  const threadUpdate: Record<string, unknown> = {
    lastMessageText: previewText,
    lastMessageSenderUid: actor.uid,
    lastMessageSenderName: senderName,
    lastMessageSenderRole: actor.role,
    lastMessageAt: serverTimestamp(),
    unreadByAdmin: thread.kind === 'admin_team' ? true : actor.role === 'customer',
    unreadByCustomer: thread.kind === 'customer_support' && actor.role === 'admin',
    updatedAt: serverTimestamp(),
  };

  if (thread.kind === 'customer_support' && actor.role === 'customer') {
    threadUpdate.customerName = senderName;
    threadUpdate.customerPhotoUrl = senderPhotoUrl;
  }

  try {
    await updateDoc(threadRef, threadUpdate);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `dmThreads/${thread.id}`);
  }
}

export async function toggleMessageReaction(params: {
  threadId: string;
  message: DmMessage;
  uid: string;
  emoji: DmReactionEmoji;
}): Promise<void> {
  const { threadId, message, uid, emoji } = params;
  const currentReaction = message.reactions?.[uid];
  const isRemoving = currentReaction === emoji;
  const msgRef = doc(db, 'dmThreads', threadId, 'messages', message.id);

  try {
    await updateDoc(
      msgRef,
      new FieldPath('reactions', uid),
      isRemoving ? deleteField() : emoji,
      'updatedAt',
      serverTimestamp()
    );
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.UPDATE,
      `dmThreads/${threadId}/messages/${message.id}`
    );
  }
}

export async function markThreadRead(
  thread: DmThread,
  viewerRole: DmSenderRole,
  viewerUid: string
): Promise<void> {
  if (!isThreadUnreadForViewer(thread, viewerRole, viewerUid)) return;
  const threadRef = doc(db, 'dmThreads', thread.id);
  try {
    await updateDoc(threadRef, {
      ...(viewerRole === 'admin'
        ? { unreadByAdmin: false }
        : { unreadByCustomer: false }),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal: thread might have been removed or race-updated
  }
}
