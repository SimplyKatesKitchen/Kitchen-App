import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Lock,
  MessageSquarePlus,
  RefreshCw,
  Search,
  ShieldCheck,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import { UserAvatar } from '../UserAvatar';
import { DmThreadView } from '../DmThreadView';
import { AUTHORIZED_ADMIN_EMAILS, getAdminRoleTitle } from '../../lib/constants';
import {
  ADMIN_TEAM_THREAD_ID,
  ensureAdminDirectThread,
  ensureAdminTeamThread,
  ensureCustomerThread,
  fetchAdminThreadsFromServer,
  fetchThreadMessagesFromServer,
  formatDmRelativeTime,
  isThreadUnreadForViewer,
  markThreadRead,
  sendDmMessage,
  subscribeAdminThreads,
  subscribeThreadMessages,
  toggleMessageReaction,
  type DmActor,
} from '../../lib/dmService';
import { sendAdminPushNotification } from '../../lib/webPush';
import type { DmMessage, DmReactionEmoji, DmThread, UserProfile } from '../../types';

type InboxFilter = 'all' | 'admin_team' | 'customer_support';

export const AdminMessagesTab: React.FC = () => {
  const { user, profile, adminTitle } = useAuth();
  const { customers } = useAppData();

  const [threads, setThreads] = useState<DmThread[]>([]);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<DmMessage[]>([]);
  const [filter, setFilter] = useState<InboxFilter>('all');
  const [search, setSearch] = useState('');
  const [loadingInbox, setLoadingInbox] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [refreshingInbox, setRefreshingInbox] = useState(false);
  const [inboxError, setInboxError] = useState<string | null>(null);
  const [threadError, setThreadError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [newDmOpen, setNewDmOpen] = useState(false);
  const [newDmSearch, setNewDmSearch] = useState('');
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [startingThread, setStartingThread] = useState(false);

  const actor: DmActor = useMemo(
    () => ({
      uid: user?.uid || '',
      displayName:
        profile?.displayName ||
        user?.displayName ||
        adminTitle ||
        user?.email?.split('@')[0] ||
        'Admin',
      email: user?.email || profile?.email || null,
      photoUrl: profile?.photoUrl || user?.photoURL || null,
      role: 'admin',
    }),
    [user, profile, adminTitle]
  );

  // Live subscribe to all admin-visible DM threads
  useEffect(() => {
    if (!user?.uid) return;
    setLoadingInbox(true);
    const unsub = subscribeAdminThreads(
      (list) => {
        setThreads(list);
        setLoadingInbox(false);
        setInboxError(null);
        setLastSyncedAt(new Date());
      },
      (err) => {
        setInboxError(err.message);
        setLoadingInbox(false);
      }
    );
    return () => unsub();
  }, [user?.uid]);

  // Auto-select the first available thread on desktop if none selected yet
  useEffect(() => {
    if (!selectedThreadId && threads.length > 0) {
      setSelectedThreadId(threads[0].id);
    }
  }, [selectedThreadId, threads]);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === selectedThreadId) ?? null,
    [threads, selectedThreadId]
  );

  // Live subscribe to active thread messages
  useEffect(() => {
    if (!selectedThreadId) {
      setMessages([]);
      return;
    }
    setLoadingMessages(true);
    setThreadError(null);
    const unsub = subscribeThreadMessages(
      selectedThreadId,
      (list) => {
        setMessages(list);
        setLoadingMessages(false);
      },
      (err) => {
        setThreadError(err.message);
        setLoadingMessages(false);
      }
    );
    return () => unsub();
  }, [selectedThreadId]);

  // Mark active thread read when opened
  useEffect(() => {
    if (!activeThread || !actor.uid) return;
    if (isThreadUnreadForViewer(activeThread, 'admin', actor.uid)) {
      void markThreadRead(activeThread, 'admin', actor.uid);
    }
  }, [activeThread, actor.uid]);

  const handleRefreshInbox = useCallback(async () => {
    setRefreshingInbox(true);
    setInboxError(null);
    setThreadError(null);
    try {
      const freshThreads = await fetchAdminThreadsFromServer();
      setThreads(freshThreads);
      if (selectedThreadId) {
        const freshMessages = await fetchThreadMessagesFromServer(selectedThreadId);
        setMessages(freshMessages);
      }
      setLastSyncedAt(new Date());
    } catch (err) {
      setInboxError(
        err instanceof Error ? err.message : 'Could not refresh inbox.'
      );
    } finally {
      setRefreshingInbox(false);
    }
  }, [selectedThreadId]);

  const openAdminTeamChannel = async () => {
    if (!actor.uid || startingThread) return;
    setStartingThread(true);
    try {
      const teamThread = await ensureAdminTeamThread(actor);
      setThreads((prev) =>
        prev.some((t) => t.id === teamThread.id) ? prev : [teamThread, ...prev]
      );
      setSelectedThreadId(teamThread.id);
      setMobileShowThread(true);
      setNewDmOpen(false);
    } catch (err) {
      setInboxError(
        err instanceof Error ? err.message : 'Could not open Kitchen Admin Team.'
      );
    } finally {
      setStartingThread(false);
    }
  };

  const openDirectAdminThread = async (target: UserProfile) => {
    if (!actor.uid || startingThread) return;
    setStartingThread(true);
    try {
      const thread = await ensureAdminDirectThread(target, actor);
      setThreads((prev) =>
        prev.some((t) => t.id === thread.id) ? prev : [thread, ...prev]
      );
      setSelectedThreadId(thread.id);
      setMobileShowThread(true);
      setNewDmOpen(false);
    } catch (err) {
      setInboxError(
        err instanceof Error ? err.message : 'Could not start admin DM.'
      );
    } finally {
      setStartingThread(false);
    }
  };

  const openCustomerThread = async (customer: UserProfile) => {
    if (!actor.uid || startingThread) return;
    setStartingThread(true);
    try {
      const thread = await ensureCustomerThread(customer, actor);
      setThreads((prev) =>
        prev.some((t) => t.id === thread.id) ? prev : [thread, ...prev]
      );
      setSelectedThreadId(thread.id);
      setMobileShowThread(true);
      setNewDmOpen(false);
    } catch (err) {
      setInboxError(
        err instanceof Error ? err.message : 'Could not open customer thread.'
      );
    } finally {
      setStartingThread(false);
    }
  };

  const handleSend = async (text: string) => {
    if (!activeThread) return;
    await sendDmMessage({ thread: activeThread, actor, text });

    // Best-effort background push to the recipient's opted-in device(s)
    const preview = text.trim().slice(0, 140);
    if (activeThread.kind === 'customer_support' && activeThread.customerUid) {
      void sendAdminPushNotification({
        title: "New message from Simply Kate's",
        body: preview,
        route: 'notifications',
        topic: 'messages',
        targetUids: [activeThread.customerUid],
        tag: `dm-${activeThread.id.slice(0, 32)}`,
        urgency: 'high',
      });
    } else if (activeThread.kind === 'admin_team') {
      void sendAdminPushNotification({
        title: `${actor.displayName} · Admin Chat`,
        body: preview,
        route: 'admin',
        topic: 'messages',
        targetRole: 'admin',
        excludeUids: [actor.uid],
        tag: `dm-${activeThread.id.slice(0, 32)}`,
        urgency: 'high',
      });
    }
  };

  const handleToggleReaction = async (
    message: DmMessage,
    emoji: DmReactionEmoji
  ) => {
    if (!activeThread || !actor.uid) return;
    await toggleMessageReaction({
      threadId: activeThread.id,
      message,
      uid: actor.uid,
      emoji,
    });
  };

  const filteredThreads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return threads.filter((t) => {
      if (filter !== 'all' && t.kind !== filter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        (t.customerName || '').toLowerCase().includes(q) ||
        (t.customerEmail || '').toLowerCase().includes(q) ||
        t.lastMessageText.toLowerCase().includes(q)
      );
    });
  }, [threads, filter, search]);

  const unreadTotal = useMemo(
    () =>
      threads.filter((t) => isThreadUnreadForViewer(t, 'admin', actor.uid)).length,
    [threads, actor.uid]
  );

  const adminEmailSet = useMemo(
    () => new Set(AUTHORIZED_ADMIN_EMAILS.map((e) => e.toLowerCase())),
    []
  );

  const fellowAdmins = useMemo(
    () =>
      customers.filter(
        (c) =>
          c.uid !== actor.uid &&
          adminEmailSet.has((c.email || '').trim().toLowerCase())
      ),
    [customers, actor.uid, adminEmailSet]
  );

  const nonAdminCustomers = useMemo(
    () =>
      customers.filter(
        (c) => !adminEmailSet.has((c.email || '').trim().toLowerCase())
      ),
    [customers, adminEmailSet]
  );

  const filteredPickerAdmins = useMemo(() => {
    const q = newDmSearch.trim().toLowerCase();
    if (!q) return fellowAdmins;
    return fellowAdmins.filter(
      (c) =>
        (c.displayName || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q)
    );
  }, [fellowAdmins, newDmSearch]);

  const filteredPickerCustomers = useMemo(() => {
    const q = newDmSearch.trim().toLowerCase();
    if (!q) return nonAdminCustomers;
    return nonAdminCustomers.filter(
      (c) =>
        (c.displayName || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.username || '').toLowerCase().includes(q)
    );
  }, [nonAdminCustomers, newDmSearch]);

  const hasTeamChannelInList = threads.some((t) => t.id === ADMIN_TEAM_THREAD_ID);

  const lastSyncedLabel = lastSyncedAt
    ? `Synced ${lastSyncedAt.toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      })}`
    : null;

  return (
    <div className="space-y-4">
      {/* Top Action Strip */}
      <div className="rounded-3xl bg-white border border-[#EBC8D3] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-2xl font-semibold text-[#1B1718]">
              Direct Messages
            </h2>
            {unreadTotal > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#C91852] text-white text-xs font-bold tabular-nums">
                {unreadTotal} unread
              </span>
            )}
          </div>
          <p className="text-xs text-[#625A5C] mt-0.5">
            Private admin-to-admin team chat and direct customer text threads.
            {lastSyncedLabel ? ` · ${lastSyncedLabel}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleRefreshInbox()}
            disabled={refreshingInbox}
            className="min-h-[42px] px-4 rounded-full border border-[#EBC8D3] bg-[#FDF3F5] text-xs font-semibold text-[#1B1718] hover:bg-[#F9E3EA] transition-colors inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[#C91852] ${
                refreshingInbox ? 'animate-spin' : ''
              }`}
            />
            <span>Refresh Inbox</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setNewDmSearch('');
              setNewDmOpen(true);
            }}
            className="min-h-[42px] px-4 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] transition-colors inline-flex items-center gap-1.5 shadow-sm"
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span>New Message</span>
          </button>
        </div>
      </div>

      {inboxError && (
        <div className="rounded-2xl bg-[#FFF1F4] border border-[#E6B5C4] px-4 py-3 text-xs text-[#9E1442]">
          {inboxError}
        </div>
      )}

      {/* Split Inbox & Thread Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Inbox List */}
        <aside
          className={`lg:col-span-4 xl:col-span-4 flex flex-col bg-white rounded-3xl border border-[#EBC8D3] overflow-hidden min-h-[480px] max-h-[680px] ${
            mobileShowThread ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Filter + Search */}
          <div className="p-3.5 border-b border-[#F1DBE2] space-y-2.5 shrink-0">
            <div className="grid grid-cols-3 gap-1.5 bg-[#FAF2F4] p-1 rounded-full">
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'admin_team', label: 'Admin Team' },
                  { key: 'customer_support', label: 'Customers' },
                ] as const
              ).map((tab) => {
                const active = filter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilter(tab.key)}
                    className={`min-h-[34px] px-2.5 rounded-full text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#1B1718] text-white shadow-xs'
                        : 'text-[#625A5C] hover:text-[#1B1718]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#8F7F85] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search threads or people…"
                className="w-full min-h-[40px] pl-10 pr-3.5 rounded-full bg-[#FCF8F9] border border-[#EBC8D3] text-xs text-[#1B1718] placeholder:text-[#8F7F85] focus:outline-none focus:border-[#C91852]"
              />
            </div>
          </div>

          {/* Thread Rows */}
          <div className="flex-1 overflow-y-auto divide-y divide-[#F6E8EC]">
            {/* Always offer quick-launch Kitchen Admin Team if not yet created */}
            {!hasTeamChannelInList && filter !== 'customer_support' && !search.trim() && (
              <button
                type="button"
                disabled={startingThread}
                onClick={() => void openAdminTeamChannel()}
                className="w-full text-left px-4 py-3.5 bg-[#FDF3F5]/70 hover:bg-[#FDF3F5] transition-colors flex items-center gap-3"
              >
                <span className="w-10 h-10 rounded-full bg-[#1B1718] text-[#F6B3C7] flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#1B1718] truncate">
                      Kitchen Admin Team
                    </span>
                    <span className="text-[10px] font-semibold text-[#C91852]">
                      Start Chat
                    </span>
                  </div>
                  <p className="text-xs text-[#6E5F64] truncate mt-0.5">
                    Private channel for Kate &amp; admins only
                  </p>
                </div>
              </button>
            )}

            {loadingInbox && threads.length === 0 ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-14 rounded-2xl bg-[#FAF2F4] animate-pulse"
                  />
                ))}
              </div>
            ) : filteredThreads.length === 0 ? (
              <div className="p-8 text-center space-y-2.5">
                <p className="text-sm font-semibold text-[#1B1718]">
                  No conversations found
                </p>
                <p className="text-xs text-[#6E5F64]">
                  Tap &ldquo;New Message&rdquo; to message a fellow admin or any customer.
                </p>
              </div>
            ) : (
              filteredThreads.map((t) => {
                const selected = t.id === selectedThreadId;
                const unread = isThreadUnreadForViewer(t, 'admin', actor.uid);
                const isTeam = t.kind === 'admin_team';
                const preview = t.lastMessageText
                  ? `${t.lastMessageSenderUid === actor.uid ? 'You: ' : ''}${t.lastMessageText}`
                  : 'No messages yet';

                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setSelectedThreadId(t.id);
                      setMobileShowThread(true);
                    }}
                    className={`w-full text-left px-4 py-3.5 transition-colors flex items-center gap-3 ${
                      selected
                        ? 'bg-[#FDF3F5] border-l-4 border-l-[#C91852]'
                        : 'hover:bg-[#FCF8F9]'
                    }`}
                  >
                    <div className="relative shrink-0">
                      {isTeam && t.id === ADMIN_TEAM_THREAD_ID ? (
                        <span className="w-10 h-10 rounded-full bg-[#1B1718] text-[#F6B3C7] flex items-center justify-center border border-[#C91852]/40">
                          <Users className="w-4 h-4" />
                        </span>
                      ) : (
                        <UserAvatar
                          photoUrl={t.customerPhotoUrl}
                          displayName={t.title}
                          email={t.customerEmail}
                          size="sm"
                        />
                      )}
                      {unread && (
                        <span
                          aria-label="Unread messages"
                          className="w-3 h-3 rounded-full bg-[#C91852] ring-2 ring-white absolute -top-0.5 -right-0.5"
                        />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-sm truncate ${
                            unread
                              ? 'font-bold text-[#1B1718]'
                              : 'font-semibold text-[#1B1718]'
                          }`}
                        >
                          {t.title}
                        </span>
                        <span className="text-[10px] text-[#8A7B80] whitespace-nowrap shrink-0 tabular-nums">
                          {formatDmRelativeTime(t.lastMessageAt)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span
                          className={`text-[10px] font-semibold shrink-0 ${
                            isTeam ? 'text-[#C91852]' : 'text-[#4E632B]'
                          }`}
                        >
                          {isTeam ? 'Admin' : 'Customer'}
                        </span>
                        <span aria-hidden="true" className="text-[#C8B9BE]">
                          ·
                        </span>
                        <p
                          className={`text-xs truncate ${
                            unread
                              ? 'font-semibold text-[#1B1718]'
                              : 'text-[#6E5F64]'
                          }`}
                        >
                          {preview}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right: Active Text Thread */}
        <div
          className={`lg:col-span-8 xl:col-span-8 ${
            mobileShowThread ? 'block' : 'hidden lg:block'
          }`}
        >
          {activeThread ? (
            <DmThreadView
              thread={activeThread}
              messages={messages}
              actor={actor}
              loading={loadingMessages}
              refreshing={refreshingInbox}
              error={threadError}
              lastSyncedLabel={lastSyncedLabel}
              showTeamBadge={activeThread.id === ADMIN_TEAM_THREAD_ID}
              headerSubtitle={
                activeThread.kind === 'admin_team'
                  ? 'Private · Admins Only'
                  : activeThread.customerEmail || 'Private Customer Thread'
              }
              onBack={() => setMobileShowThread(false)}
              onRefresh={() => void handleRefreshInbox()}
              onSend={handleSend}
              onToggleReaction={handleToggleReaction}
              emptyStateTitle={
                activeThread.kind === 'admin_team'
                  ? 'Private Kitchen Admin Chat'
                  : `Message ${activeThread.title}`
              }
              emptyStateBody={
                activeThread.kind === 'admin_team'
                  ? 'Only verified Simply Kate’s admins can view or reply in this thread.'
                  : 'Only admins and this customer can see these messages.'
              }
            />
          ) : (
            <div className="h-full min-h-[480px] rounded-3xl bg-white border border-[#EBC8D3] flex flex-col items-center justify-center p-8 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] flex items-center justify-center text-2xl">
                💬
              </div>
              <div className="space-y-1 max-w-sm">
                <h3 className="font-display text-2xl font-semibold text-[#1B1718]">
                  Select a conversation
                </h3>
                <p className="text-xs sm:text-sm text-[#625A5C]">
                  Open the private Kitchen Admin Team chat or start a direct message with any customer.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void openAdminTeamChannel()}
                  className="min-h-[42px] px-5 rounded-full bg-[#1B1718] text-white text-xs font-semibold hover:bg-[#C91852] transition-colors inline-flex items-center gap-2"
                >
                  <Users className="w-4 h-4" />
                  <span>Open Kitchen Admin Team</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNewDmOpen(true)}
                  className="min-h-[42px] px-5 rounded-full bg-[#C91852] text-white text-xs font-semibold hover:bg-[#A51141] transition-colors inline-flex items-center gap-2"
                >
                  <MessageSquarePlus className="w-4 h-4" />
                  <span>Message a Customer</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* New DM Picker Modal */}
      {newDmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Start new direct message"
          className="fixed inset-0 z-50 bg-[#1B1718]/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setNewDmOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-3xl border border-[#EBC8D3] shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#F1DBE2] flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#1B1718]">
                  New Direct Message
                </h3>
                <p className="text-xs text-[#6E5F64]">
                  Chat privately with fellow admins or any registered customer.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNewDmOpen(false)}
                aria-label="Close"
                className="w-9 h-9 rounded-full border border-[#EBC8D3] flex items-center justify-center text-[#1B1718] hover:bg-[#FDF3F5]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b border-[#F1DBE2]">
              <div className="relative">
                <Search className="w-4 h-4 text-[#8F7F85] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  autoFocus
                  value={newDmSearch}
                  onChange={(e) => setNewDmSearch(e.target.value)}
                  placeholder="Search by name, @username, or email…"
                  className="w-full min-h-[42px] pl-10 pr-4 rounded-full bg-[#FCF8F9] border border-[#EBC8D3] text-sm text-[#1B1718] focus:outline-none focus:border-[#C91852]"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {/* Admin Team Group & Fellow Admins */}
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C91852] flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Admin Team (Private · Admins Only)</span>
                </p>

                <button
                  type="button"
                  disabled={startingThread}
                  onClick={() => void openAdminTeamChannel()}
                  className="w-full p-3 rounded-2xl border border-[#EBC8D3] bg-[#FDF3F5] hover:bg-[#F9E3EA] transition-colors flex items-center gap-3 text-left"
                >
                  <span className="w-10 h-10 rounded-full bg-[#1B1718] text-[#F6B3C7] flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#1B1718]">
                      Kitchen Admin Team
                    </p>
                    <p className="text-xs text-[#6E5F64]">
                      Shared private room for all authorized admins
                    </p>
                  </div>
                  <Lock className="w-4 h-4 text-[#C91852] shrink-0" />
                </button>

                {filteredPickerAdmins.map((admin) => (
                  <button
                    key={admin.uid}
                    type="button"
                    disabled={startingThread}
                    onClick={() => void openDirectAdminThread(admin)}
                    className="w-full p-2.5 rounded-2xl border border-[#EFE2E6] hover:border-[#C91852]/50 hover:bg-[#FCF8F9] transition-colors flex items-center gap-3 text-left"
                  >
                    <UserAvatar
                      photoUrl={admin.photoUrl}
                      displayName={admin.displayName}
                      email={admin.email}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#1B1718] truncate">
                        {admin.displayName || admin.email}
                      </p>
                      <p className="text-xs text-[#6E5F64] truncate">
                        {getAdminRoleTitle(admin.email, true) || 'Admin'} · {admin.email}
                      </p>
                    </div>
                  </button>
                ))}
              </div>

              {/* Customers */}
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#4E632B] flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" />
                  <span>Customers ({filteredPickerCustomers.length})</span>
                </p>

                {filteredPickerCustomers.length === 0 ? (
                  <p className="text-xs text-[#7A6C70] px-2 py-3">
                    No matching registered customers found.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {filteredPickerCustomers.map((c) => (
                      <button
                        key={c.uid}
                        type="button"
                        disabled={startingThread}
                        onClick={() => void openCustomerThread(c)}
                        className="w-full p-2.5 rounded-2xl border border-[#EFE2E6] hover:border-[#C91852]/50 hover:bg-[#FCF8F9] transition-colors flex items-center gap-3 text-left"
                      >
                        <UserAvatar
                          photoUrl={c.photoUrl}
                          displayName={c.displayName}
                          email={c.email}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[#1B1718] truncate">
                            {c.displayName || c.email}
                          </p>
                          <p className="text-xs text-[#6E5F64] truncate">
                            {c.username ? `@${c.username} · ` : ''}
                            {c.email}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
