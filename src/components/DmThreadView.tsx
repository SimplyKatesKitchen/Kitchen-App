import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Lock,
  RefreshCw,
  Send,
  Smile,
  SmilePlus,
  Users,
} from 'lucide-react';
import { UserAvatar } from './UserAvatar';
import { AUTHENTIC_MEDIA } from '../lib/constants';
import {
  DM_COMPOSER_EMOJIS,
  DM_REACTION_EMOJIS,
  formatDmBubbleTime,
  formatDmDayLabel,
  getTimestampMs,
  groupMessageReactions,
  type DmActor,
} from '../lib/dmService';
import type { DmMessage, DmReactionEmoji, DmThread } from '../types';

interface DmThreadViewProps {
  thread: DmThread | null;
  messages: DmMessage[];
  actor: DmActor;
  loading?: boolean;
  refreshing?: boolean;
  error?: string | null;
  lastSyncedLabel?: string | null;
  headerTitle?: string;
  headerSubtitle?: string;
  headerPhotoUrl?: string | null;
  showTeamBadge?: boolean;
  onBack?: () => void;
  onRefresh: () => void;
  onSend: (text: string) => Promise<void>;
  onToggleReaction: (message: DmMessage, emoji: DmReactionEmoji) => Promise<void>;
  emptyStateTitle?: string;
  emptyStateBody?: string;
  quickReplies?: string[];
  initialDraft?: string | null;
  draftBanner?: string | null;
  onInitialDraftConsumed?: () => void;
}

export const DmThreadView: React.FC<DmThreadViewProps> = ({
  thread,
  messages,
  actor,
  loading = false,
  refreshing = false,
  error = null,
  lastSyncedLabel = null,
  headerTitle,
  headerSubtitle,
  headerPhotoUrl,
  showTeamBadge = false,
  onBack,
  onRefresh,
  onSend,
  onToggleReaction,
  emptyStateTitle = 'Start the conversation',
  emptyStateBody = 'Send a private message below. Replies appear in real time with emojis and reactions.',
  quickReplies = [],
  initialDraft = null,
  draftBanner = null,
  onInitialDraftConsumed,
}) => {
  const [draft, setDraft] = useState(() => initialDraft || '');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [emojiTrayOpen, setEmojiTrayOpen] = useState(false);
  const [reactionPickerForId, setReactionPickerForId] = useState<string | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const prevCountRef = useRef<number>(0);

  // Auto-scroll to newest message on initial load or when new messages arrive
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    if (messages.length !== prevCountRef.current) {
      el.scrollTop = el.scrollHeight;
      prevCountRef.current = messages.length;
    }
  }, [messages.length, thread?.id]);

  // Close open pickers when switching threads
  useEffect(() => {
    setEmojiTrayOpen(false);
    setReactionPickerForId(null);
    setSendError(null);
    prevCountRef.current = 0;
  }, [thread?.id]);

  // Hydrate composer when a pre-filled draft is passed in (e.g., from Contact Kitchen)
  useEffect(() => {
    if (!initialDraft) return;
    setDraft((prev) => (prev.trim() ? prev : initialDraft));
    onInitialDraftConsumed?.();
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [initialDraft, onInitialDraftConsumed]);

  const handleSendText = async (rawText: string) => {
    const clean = rawText.trim();
    if (!clean || sending) return;
    setSending(true);
    setSendError(null);
    setEmojiTrayOpen(false);
    try {
      await onSend(clean);
      setDraft('');
      inputRef.current?.focus();
    } catch (err) {
      setSendError(
        err instanceof Error
          ? err.message
          : 'Could not send message. Please refresh and try again.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleSendText(draft);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSendText(draft);
    }
  };

  const appendEmoji = (emoji: string) => {
    setDraft((prev) => `${prev}${emoji}`.slice(0, 2000));
    inputRef.current?.focus();
  };

  const handlePickReaction = async (message: DmMessage, emoji: DmReactionEmoji) => {
    setReactionPickerForId(null);
    try {
      await onToggleReaction(message, emoji);
    } catch (err) {
      setSendError(
        err instanceof Error ? err.message : 'Could not update reaction.'
      );
    }
  };

  const resolvedTitle =
    headerTitle ||
    thread?.title ||
    (thread?.kind === 'admin_team' ? 'Kitchen Admin Team' : 'Direct Message');

  const resolvedSubtitle =
    headerSubtitle ||
    (thread?.kind === 'admin_team'
      ? 'Private · Admins Only'
      : thread?.customerEmail || 'Private direct thread');

  const resolvedPhoto = headerPhotoUrl ?? thread?.customerPhotoUrl ?? null;

  return (
    <div className="flex flex-col h-full min-h-[480px] max-h-[680px] bg-white rounded-3xl border border-[#EBC8D3] overflow-hidden shadow-[0_8px_30px_rgba(27,23,24,0.05)]">
      {/* Thread Header */}
      <div className="px-4 sm:px-5 py-3.5 bg-white border-b border-[#F1DBE2] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to inbox"
              className="w-9 h-9 rounded-full border border-[#EBC8D3] flex items-center justify-center text-[#1B1718] hover:bg-[#FDF3F5] shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}

          {showTeamBadge ? (
            <span className="w-10 h-10 rounded-full bg-[#1B1718] text-[#F6B3C7] flex items-center justify-center shrink-0 border border-[#C91852]/40">
              <Users className="w-4 h-4" />
            </span>
          ) : resolvedPhoto ? (
            <UserAvatar
              photoUrl={resolvedPhoto}
              displayName={resolvedTitle}
              email={thread?.customerEmail}
              size="sm"
            />
          ) : thread?.kind === 'customer_support' && actor.role === 'customer' ? (
            <img
              src={AUTHENTIC_MEDIA.kateFounderPortrait}
              alt="Simply Kate's Kitchen"
              className="w-10 h-10 rounded-full object-cover border border-[#EBC8D3] shrink-0"
            />
          ) : (
            <UserAvatar
              photoUrl={null}
              displayName={resolvedTitle}
              email={thread?.customerEmail}
              size="sm"
            />
          )}

          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-semibold text-[#1B1718] truncate">
              {resolvedTitle}
            </h3>
            <p className="text-[11px] text-[#7A6C70] flex items-center gap-1 truncate">
              <Lock className="w-3 h-3 text-[#C91852] shrink-0" />
              <span className="truncate">{resolvedSubtitle}</span>
              {lastSyncedLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap">{lastSyncedLabel}</span>
                </>
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          aria-label="Refresh messages"
          className="min-h-[38px] px-3.5 rounded-full border border-[#EBC8D3] bg-[#FDF3F5] text-xs font-semibold text-[#1B1718] hover:bg-[#F9E3EA] transition-colors inline-flex items-center gap-1.5 shrink-0 disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#C91852] ${refreshing ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      {/* Messages Canvas */}
      <div
        ref={scrollContainerRef}
        onClick={() => {
          if (reactionPickerForId) setReactionPickerForId(null);
        }}
        className="flex-1 overflow-y-auto px-3.5 sm:px-5 py-4 space-y-3 bg-[#FCF8F9]"
      >
        {error && (
          <div className="rounded-2xl bg-[#FFF1F4] border border-[#E6B5C4] px-4 py-3 text-xs text-[#9E1442]">
            {error}
          </div>
        )}

        {loading && messages.length === 0 ? (
          <div className="space-y-3 py-6">
            <div className="h-12 w-3/5 rounded-2xl bg-[#F4E6EA] animate-pulse" />
            <div className="h-12 w-1/2 ml-auto rounded-2xl bg-[#F4E6EA] animate-pulse" />
            <div className="h-14 w-2/3 rounded-2xl bg-[#F4E6EA] animate-pulse" />
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4 py-10 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FDF3F5] border border-[#EBC8D3] flex items-center justify-center text-xl">
              💬
            </div>
            <div className="space-y-1 max-w-sm">
              <p className="font-display text-xl font-semibold text-[#1B1718]">
                {emptyStateTitle}
              </p>
              <p className="text-xs sm:text-sm text-[#625A5C] leading-relaxed">
                {emptyStateBody}
              </p>
            </div>

            {quickReplies.length > 0 && (
              <div className="flex flex-wrap justify-center gap-2 pt-2 max-w-md">
                {quickReplies.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={sending}
                    onClick={() => void handleSendText(prompt)}
                    className="min-h-[38px] px-3.5 rounded-full bg-white border border-[#EBC8D3] text-xs font-medium text-[#1B1718] hover:border-[#C91852] hover:bg-[#FDF3F5] transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isMine = msg.senderUid === actor.uid;
            const prevMsg = idx > 0 ? messages[idx - 1] : null;
            const nextMsg = idx < messages.length - 1 ? messages[idx + 1] : null;

            const currentDay = formatDmDayLabel(msg.createdAt);
            const prevDay = prevMsg ? formatDmDayLabel(prevMsg.createdAt) : null;
            const showDayDivider = !prevMsg || currentDay !== prevDay;

            const prevSameSender =
              !showDayDivider &&
              prevMsg?.senderUid === msg.senderUid &&
              Math.abs(getTimestampMs(msg.createdAt) - getTimestampMs(prevMsg?.createdAt)) <
                5 * 60_000;
            const nextSameSender =
              nextMsg &&
              formatDmDayLabel(nextMsg.createdAt) === currentDay &&
              nextMsg.senderUid === msg.senderUid &&
              Math.abs(getTimestampMs(nextMsg.createdAt) - getTimestampMs(msg.createdAt)) <
                5 * 60_000;

            const groupedReactions = groupMessageReactions(msg.reactions, actor.uid);
            const myReaction = msg.reactions?.[actor.uid] ?? null;
            const pickerOpen = reactionPickerForId === msg.id;

            const avatarNode = msg.senderPhotoUrl ? (
              <UserAvatar
                photoUrl={msg.senderPhotoUrl}
                displayName={msg.senderName}
                size="xs"
                className="w-7 h-7"
              />
            ) : msg.senderRole === 'admin' && !isMine && actor.role === 'customer' ? (
              <img
                src={AUTHENTIC_MEDIA.kateFounderPortrait}
                alt={msg.senderName}
                className="w-7 h-7 rounded-full object-cover border border-[#EBC8D3] shrink-0"
              />
            ) : (
              <UserAvatar
                photoUrl={null}
                displayName={msg.senderName}
                size="xs"
                className="w-7 h-7"
              />
            );

            return (
              <React.Fragment key={msg.id}>
                {showDayDivider && (
                  <div className="flex items-center justify-center py-2">
                    <span className="px-3 py-1 rounded-full bg-[#F3E5E9] text-[11px] font-semibold text-[#6E5F64]">
                      {currentDay}
                    </span>
                  </div>
                )}

                <div
                  className={`flex items-end gap-2 ${
                    isMine ? 'justify-end' : 'justify-start'
                  } ${prevSameSender ? 'mt-1' : 'mt-3'}`}
                >
                  {/* Incoming Avatar */}
                  {!isMine && (
                    <div className="w-7 shrink-0">
                      {!nextSameSender ? avatarNode : null}
                    </div>
                  )}

                  <div
                    className={`max-w-[78%] sm:max-w-[72%] flex flex-col ${
                      isMine ? 'items-end' : 'items-start'
                    }`}
                  >
                    {/* Sender Name on first incoming bubble in a group */}
                    {!isMine && !prevSameSender && (
                      <div className="flex items-center gap-1.5 mb-1 px-1">
                        <span className="text-[11px] font-semibold text-[#4E4649]">
                          {msg.senderName}
                        </span>
                        {msg.senderRole === 'admin' && (
                          <span className="text-[10px] font-semibold text-[#C91852]">
                            Kitchen Team
                          </span>
                        )}
                      </div>
                    )}

                    {/* Bubble + Reaction Trigger Row */}
                    <div
                      className={`group relative flex items-center gap-1.5 ${
                        isMine ? 'flex-row-reverse' : 'flex-row'
                      }`}
                    >
                      <div
                        className={`px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                          isMine
                            ? 'bg-[#C91852] text-white rounded-[20px] rounded-br-[6px] shadow-[0_2px_10px_rgba(201,24,82,0.18)]'
                            : 'bg-white text-[#1B1718] border border-[#EBC8D3] rounded-[20px] rounded-bl-[6px] shadow-[0_1px_3px_rgba(27,23,24,0.04)]'
                        }`}
                      >
                        {msg.text}
                      </div>

                      {/* Quick-Reaction Trigger */}
                      <button
                        type="button"
                        aria-label="React to message"
                        onClick={(e) => {
                          e.stopPropagation();
                          setReactionPickerForId(pickerOpen ? null : msg.id);
                        }}
                        className={`w-7 h-7 rounded-full flex items-center justify-center transition-opacity shrink-0 ${
                          pickerOpen
                            ? 'bg-[#FDF3F5] text-[#C91852] border border-[#EBC8D3] opacity-100'
                            : 'text-[#8F7F85] hover:text-[#C91852] hover:bg-[#FDF3F5] opacity-75 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100'
                        }`}
                      >
                        <SmilePlus className="w-4 h-4" />
                      </button>

                      {/* Floating Reaction Picker */}
                      {pickerOpen && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className={`absolute -top-11 z-20 flex items-center gap-1 px-2 py-1 rounded-full bg-white border border-[#EBC8D3] shadow-lg ${
                            isMine ? 'right-0' : 'left-0'
                          }`}
                        >
                          {DM_REACTION_EMOJIS.map((emoji) => {
                            const selected = myReaction === emoji;
                            return (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => void handlePickReaction(msg, emoji)}
                                aria-label={`React with ${emoji}`}
                                className={`w-8 h-8 rounded-full text-base flex items-center justify-center transition-transform hover:scale-115 ${
                                  selected
                                    ? 'bg-[#FDF3F5] ring-2 ring-[#C91852]/50'
                                    : 'hover:bg-[#FDF3F5]'
                                }`}
                              >
                                {emoji}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Active Reactions Chips */}
                    {groupedReactions.length > 0 && (
                      <div
                        className={`flex flex-wrap items-center gap-1 mt-1 ${
                          isMine ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        {groupedReactions.map((r) => (
                          <button
                            key={r.emoji}
                            type="button"
                            onClick={() => void handlePickReaction(msg, r.emoji)}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border transition-colors ${
                              r.reactedByMe
                                ? 'bg-[#FDF3F5] border-[#C91852] text-[#A51141] font-semibold'
                                : 'bg-white border-[#E8DFE0] text-[#4E4649] hover:border-[#C91852]/50'
                            }`}
                          >
                            <span>{r.emoji}</span>
                            <span className="tabular-nums text-[11px]">{r.count}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Timestamp on last bubble in a group */}
                    {!nextSameSender && (
                      <span className="mt-1 px-1 text-[10px] text-[#8A7B80] tabular-nums">
                        {formatDmBubbleTime(msg.createdAt)}
                      </span>
                    )}
                  </div>

                  {/* Outgoing Avatar */}
                  {isMine && (
                    <div className="w-7 shrink-0">
                      {!nextSameSender ? (
                        <UserAvatar
                          photoUrl={actor.photoUrl}
                          displayName={actor.displayName}
                          email={actor.email}
                          size="xs"
                          className="w-7 h-7"
                        />
                      ) : null}
                    </div>
                  )}
                </div>
              </React.Fragment>
            );
          })
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="relative px-3 sm:px-4 py-3 bg-white border-t border-[#F1DBE2] shrink-0 space-y-2"
      >
        {draftBanner && draft.trim() && (
          <div className="rounded-xl bg-[#FDF3F5] border border-[#EBC8D3] px-3 py-2 text-[11px] font-medium text-[#A51141]">
            {draftBanner}
          </div>
        )}
        {sendError && (
          <p className="text-xs text-[#A51141] px-1">{sendError}</p>
        )}

        {/* Emoji Picker Popover */}
        {emojiTrayOpen && (
          <div className="rounded-2xl bg-[#FCF8F9] border border-[#EBC8D3] p-2.5 grid grid-cols-8 sm:grid-cols-12 gap-1">
            {DM_COMPOSER_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => appendEmoji(emoji)}
                className="h-9 rounded-xl text-lg flex items-center justify-center hover:bg-[#FDF3F5] active:scale-95 transition-transform"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-end gap-2 w-full max-w-full min-w-0">
          <button
            type="button"
            onClick={() => setEmojiTrayOpen((open) => !open)}
            aria-label="Toggle emoji picker"
            aria-expanded={emojiTrayOpen}
            className={`w-10 h-10 rounded-full flex items-center justify-center border shrink-0 transition-colors ${
              emojiTrayOpen
                ? 'bg-[#FDF3F5] border-[#C91852] text-[#C91852]'
                : 'bg-white border-[#EBC8D3] text-[#625A5C] hover:text-[#C91852] hover:bg-[#FDF3F5]'
            }`}
          >
            <Smile className="w-5 h-5" />
          </button>

          <textarea
            ref={inputRef}
            rows={1}
            enterKeyHint="send"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            maxLength={2000}
            placeholder="Text message…"
            className="w-0 flex-1 min-w-0 min-h-[42px] max-h-28 px-4 py-2 rounded-2xl bg-[#FCF8F9] border border-[#EBC8D3] text-[16px] sm:text-sm text-[#1B1718] placeholder:text-[#8E7F84] focus:outline-none focus:border-[#C91852] resize-none leading-snug"
          />

          <button
            type="submit"
            disabled={sending || !draft.trim()}
            aria-label="Send message"
            className="w-10 h-10 rounded-full bg-[#C91852] text-white flex items-center justify-center hover:bg-[#A51141] transition-colors shrink-0 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};
