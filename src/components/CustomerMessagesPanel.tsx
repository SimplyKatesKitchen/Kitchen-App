import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DmThreadView } from './DmThreadView';
import {
  customerThreadId,
  fetchCustomerThreadFromServer,
  fetchThreadMessagesFromServer,
  isThreadUnreadForViewer,
  markThreadRead,
  sendDmMessage,
  subscribeCustomerThread,
  subscribeThreadMessages,
  toggleMessageReaction,
  type DmActor,
} from '../lib/dmService';
import type { DmMessage, DmReactionEmoji, DmThread } from '../types';

interface CustomerMessagesPanelProps {
  onUnreadChange?: (hasUnread: boolean) => void;
  initialDraft?: string | null;
  draftBanner?: string | null;
  onInitialDraftConsumed?: () => void;
  onRequestSignIn?: () => void;
}

const CUSTOMER_QUICK_REPLIES = [
  'Hi Kate! Quick question about this week’s menu 🥗',
  'Can I check my pickup time? ⏰',
  'I have an allergy / dietary question 🙏',
];

export const CustomerMessagesPanel: React.FC<CustomerMessagesPanelProps> = ({
  onUnreadChange,
  initialDraft = null,
  draftBanner = null,
  onInitialDraftConsumed,
  onRequestSignIn,
}) => {
  const { user, profile, isAdmin } = useAuth();
  const [thread, setThread] = useState<DmThread | null>(null);
  const [messages, setMessages] = useState<DmMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  const threadId = user?.uid ? customerThreadId(user.uid) : '';

  const actor: DmActor = useMemo(
    () => ({
      uid: user?.uid || '',
      displayName:
        profile?.displayName ||
        user?.displayName ||
        user?.email?.split('@')[0] ||
        'Customer',
      email: user?.email || profile?.email || null,
      photoUrl: profile?.photoUrl || user?.photoURL || null,
      role: isAdmin ? 'admin' : 'customer',
    }),
    [user, profile, isAdmin]
  );

  // Subscribe to this customer's private thread doc
  useEffect(() => {
    if (!user?.uid) return;
    setLoading(true);
    const unsub = subscribeCustomerThread(
      user.uid,
      (docData) => {
        setThread(docData);
        setLoading(false);
        setError(null);
        setLastSyncedAt(new Date());
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return () => unsub();
  }, [user?.uid]);

  // Subscribe to messages only once the thread doc exists (canAccessDmThread checks exists(threadPath))
  useEffect(() => {
    if (!thread?.id) {
      setMessages([]);
      return;
    }
    const unsub = subscribeThreadMessages(
      thread.id,
      (list) => {
        setMessages(list);
      },
      (err) => {
        setError(err.message);
      }
    );
    return () => unsub();
  }, [thread?.id]);

  // Report unread state & clear unread when viewing
  useEffect(() => {
    const unread = Boolean(
      thread && actor.uid && isThreadUnreadForViewer(thread, 'customer', actor.uid)
    );
    onUnreadChange?.(unread);
    if (unread && thread && !isAdmin) {
      void markThreadRead(thread, 'customer', actor.uid);
    }
  }, [thread, actor.uid, isAdmin, onUnreadChange]);

  const handleRefresh = useCallback(async () => {
    if (!user?.uid) return;
    setRefreshing(true);
    setError(null);
    try {
      const freshThread = await fetchCustomerThreadFromServer(user.uid);
      setThread(freshThread);
      if (freshThread) {
        const freshMessages = await fetchThreadMessagesFromServer(freshThread.id);
        setMessages(freshMessages);
      } else {
        setMessages([]);
      }
      setLastSyncedAt(new Date());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not refresh conversation.'
      );
    } finally {
      setRefreshing(false);
    }
  }, [user?.uid]);

  const handleSend = async (text: string) => {
    if (!user?.uid) return;
    const targetThread: DmThread = thread ?? {
      id: threadId,
      kind: 'customer_support',
      title: actor.displayName,
      customerUid: user.uid,
      customerName: actor.displayName,
      customerEmail: actor.email || null,
      customerPhotoUrl: actor.photoUrl || null,
      participantIds: [user.uid],
      createdBy: user.uid,
      lastMessageText: '',
      lastMessageSenderUid: user.uid,
      lastMessageSenderName: actor.displayName,
      lastMessageSenderRole: actor.role,
      unreadByAdmin: true,
      unreadByCustomer: false,
    };
    await sendDmMessage({ thread: targetThread, actor, text });
  };

  const handleToggleReaction = async (
    message: DmMessage,
    emoji: DmReactionEmoji
  ) => {
    if (!thread?.id || !actor.uid) return;
    await toggleMessageReaction({
      threadId: thread.id,
      message,
      uid: actor.uid,
      emoji,
    });
  };

  if (!user) {
    return (
      <div className="rounded-3xl bg-white border border-[#EBC8D3] p-8 text-center space-y-3.5">
        <MessageCircle className="w-8 h-8 text-[#C91852] mx-auto" />
        <h2 className="font-display text-2xl font-semibold text-[#1B1718]">
          Sign in to message Simply Kate&apos;s
        </h2>
        <p className="text-sm text-[#625A5C] max-w-md mx-auto">
          {initialDraft
            ? 'Sign in to send your delivery options inquiry directly to Kate & the kitchen team. Your message below is saved and ready once you sign in.'
            : 'Sign in to start a private direct message thread with Kate & the kitchen team.'}
        </p>
        {initialDraft && (
          <div className="max-w-md mx-auto rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] p-3.5 text-left text-xs text-[#4E4649] leading-relaxed">
            <p className="text-[11px] font-semibold text-[#A51141] mb-1">
              Prepared Kitchen Inquiry
            </p>
            <p>{initialDraft}</p>
          </div>
        )}
        {onRequestSignIn && (
          <div className="pt-1">
            <button
              type="button"
              onClick={onRequestSignIn}
              className="min-h-[44px] px-6 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] transition-colors"
            >
              Sign In to Send Message
            </button>
          </div>
        )}
      </div>
    );
  }

  const lastSyncedLabel = lastSyncedAt
    ? `Synced ${lastSyncedAt.toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      })}`
    : null;

  return (
    <DmThreadView
      thread={
        thread ?? {
          id: threadId,
          kind: 'customer_support',
          title: "Simply Kate's Kitchen",
          customerUid: user.uid,
          createdBy: user.uid,
          lastMessageText: '',
          lastMessageSenderUid: '',
          lastMessageSenderName: '',
          lastMessageSenderRole: 'customer',
          unreadByAdmin: false,
          unreadByCustomer: false,
        }
      }
      messages={messages}
      actor={actor}
      loading={loading}
      refreshing={refreshing}
      error={error}
      lastSyncedLabel={lastSyncedLabel}
      headerTitle="Simply Kate's Kitchen"
      headerSubtitle="Private direct message with Kate & team"
      headerPhotoUrl={null}
      onRefresh={() => void handleRefresh()}
      onSend={handleSend}
      onToggleReaction={handleToggleReaction}
      emptyStateTitle="Message Kate & the Kitchen Team"
      emptyStateBody="Have a question about an order, pickup window, delivery options, meal prep, or catering? Send a private message right here."
      quickReplies={CUSTOMER_QUICK_REPLIES}
      initialDraft={initialDraft}
      draftBanner={draftBanner}
      onInitialDraftConsumed={onInitialDraftConsumed}
    />
  );
};
