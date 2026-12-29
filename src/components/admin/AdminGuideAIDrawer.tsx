import {localReport,recordGuide} from '../../lib/kitchenReports'
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAppData } from '../../context/AppDataContext';
import type { AdminTabKey } from './AdminOverviewTab';
import type { RoutePath } from '../../types';
import {
  ADMIN_TAB_LABELS,
  buildAdminOperationalSnapshot,
  getQuickPromptsForTab,
} from '../../lib/adminAiKnowledge';
import {
  isAdminAiWorkerConfigured,
  queryAdminGuideAi,
  type AdminChatTurn,
} from '../../lib/adminAiAdapter';
import { useChatViewportLock } from '../../lib/useChatViewportLock';

interface AdminGuideAIDrawerProps {
  open: boolean;
  onClose: () => void;
  activeTab: AdminTabKey;
  onSelectTab: (tab: AdminTabKey) => void;
  navigate: (route: RoutePath) => void;
}

interface AdminMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  source?: 'cloudflare-workers-ai' | 'admin-playbook';
  suggestedTab?: { label: string; tab: AdminTabKey };
  suggestedRoute?: { label: string; route: RoutePath };
}

function createWelcomeMessage(activeTab: AdminTabKey): AdminMessage {
  return {
    id: 'admin-welcome',
    role: 'assistant',
    text: `Hi! I'm your private Admin Guide AI — your source of truth for all the Simply Kate's Admin Dashboard tools. You're currently on the ${ADMIN_TAB_LABELS[activeTab]} tab.\n\nAsk me to walk you through any tool step by step, or ask "What needs my attention right now?" for a live status briefing. You can also run instant private reports like “Best sellers this week”, “Returning customers”, “Grocery list”, or “Which campaigns generated orders?”`,
    source: 'admin-playbook',
  };
}

export const AdminGuideAIDrawer: React.FC<AdminGuideAIDrawerProps> = ({
  open,
  onClose,
  activeTab,
  onSelectTab,
  navigate,
}) => {
  const { user, isAdmin } = useAuth();
  const {
    siteConfig,
    menuItems,
    mealPrepPlans,
    events,
    orders,
    inquiries,
    subscriptions,
    giftCards,
    announcements,
    promoCodes,
    reviews,
    customers,
    mediaAssets,
    gymMemberships,
    legacyAdminNotesCount,
    adminHealth,
  } = useAppData();

  const [messages, setMessages] = useState<AdminMessage[]>(() => [
    createWelcomeMessage(activeTab),
  ]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeEngineLabel, setActiveEngineLabel] = useState<string>(() =>
    isAdminAiWorkerConfigured()
      ? 'Cloudflare Workers AI · Free Tier'
      : 'Built-In Admin Playbook'
  );
  const privateTurns=useRef(new Set<string>())
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const operationalSnapshot = useMemo(
    () =>
      buildAdminOperationalSnapshot({
        activeTab,
        siteConfig,
        menuItems,
        mealPrepPlans,
        events,
        orders,
        inquiries,
        subscriptions,
        giftCards,
        announcements,
        promoCodes,
        reviews,
        customers,
        mediaAssets,
        gymMemberships,
        legacyAdminNotesCount,
        adminHealth,
      }),
    [
      activeTab,
      siteConfig,
      menuItems,
      mealPrepPlans,
      events,
      orders,
      inquiries,
      subscriptions,
      giftCards,
      announcements,
      promoCodes,
      reviews,
      customers,
      mediaAssets,
      gymMemberships,
      legacyAdminNotesCount,
      adminHealth,
    ]
  );

  const quickPrompts = useMemo(
    () => getQuickPromptsForTab(activeTab),
    [activeTab]
  );

  useChatViewportLock(open && Boolean(user && isAdmin));

  useEffect(() => {
    if (!open) return;
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open, thinking]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const isDesktopPointer =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(pointer: fine)').matches;
    const focusTimer = isDesktopPointer
      ? window.setTimeout(() => inputRef.current?.focus(), 120)
      : null;
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (focusTimer !== null) window.clearTimeout(focusTimer);
    };
  }, [open, onClose]);

  // Strict client-side admin gate (in addition to AdminDashboardPage route gate
  // and server-side Firebase JWT admin verification in Cloudflare Worker)
  if (!user || !isAdmin || !open) {
    return null;
  }

  const sendQuestion = async (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed || thinking) return;

    const userMsg: AdminMessage = {
      id: `admin-u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const historyForAi: AdminChatTurn[] = messages
      .filter((m) => m.id !== 'admin-welcome' && !privateTurns.current.has(m.id))
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setThinking(true);

    try {
      const id='reply-'+userMsg.id
      privateTurns.current.add(userMsg.id)
      const result=await localReport(trimmed,orders,adminHealth.orders.truncated || !!adminHealth.orders.error)
      if(result)privateTurns.current.add(id)
      else privateTurns.current.delete(userMsg.id)
      const reply=result?{answer:result,source:'admin-playbook' as const,suggestedTab:undefined,suggestedRoute:undefined}:await queryAdminGuideAi({
        question: trimmed,
        activeTab,
        snapshot: operationalSnapshot,
        history: historyForAi,
      });

      recordGuide(trimmed,(result?'report':reply.source==='cloudflare-workers-ai'?'cloud':'guide')+(/could not|unable to|don't know|don't have/i.test(reply.answer)?'_gap':''))
      setActiveEngineLabel(
        reply.source === 'cloudflare-workers-ai'
          ? 'Cloudflare Workers AI · Free Tier'
          : 'Built-In Admin Playbook'
      );

      setMessages((prev) => [
        ...prev,
        {
          id,
          role: 'assistant',
          text: reply.answer,
          source: reply.source,
          suggestedTab: reply.suggestedTab,
          suggestedRoute: reply.suggestedRoute,
        },
      ]);
    } catch {
      recordGuide(trimmed,'error_gap')
      setMessages((prev) => [
        ...prev,
        {
          id: `admin-err-${Date.now()}`,
          role: 'assistant',
          text: 'I could not process that request right now. Please try asking again or pick one of the quick guides below.',
          source: 'admin-playbook',
        },
      ]);
    } finally {
      setThinking(false);
    }
  };

  const handleReset = () => {
    setMessages([createWelcomeMessage(activeTab)]);
    setInput('');
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // Clipboard may be blocked in restricted contexts
    }
  };

  const handleJumpTab = (tab: AdminTabKey) => {
    onSelectTab(tab);
    onClose();
  };

  const handleJumpRoute = (route: RoutePath) => {
    navigate(route);
    onClose();
  };

  return (
    <div
      className="chat-drawer-viewport z-50 flex items-stretch justify-end bg-black/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Admin Guide AI Assistant"
    >
      <div
        className="hidden sm:block flex-1"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="w-full max-w-full sm:max-w-lg h-full min-h-0 bg-[#FCF7F6] flex flex-col shadow-2xl sm:border-l border-[#EBC8D3] overflow-hidden">
        {/* Header */}
        <div className="pt-safe-header pb-3 sm:pb-4 px-4 sm:px-5 bg-[#1B1718] text-white flex items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#C91852] flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-2xl font-semibold leading-tight truncate">
                  Admin Guide AI
                </h2>
                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/15 text-[#F6B3C7] shrink-0">
                  Admin Only
                </span>
              </div>
              <p className="text-[11px] text-[#E6D6DA] flex items-center gap-1.5 mt-0.5 truncate">
                <ShieldCheck className="w-3 h-3 text-[#F6B3C7] shrink-0" />
                <span className="truncate">
                  {activeEngineLabel} · Tab: {ADMIN_TAB_LABELS[activeTab]}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleReset}
              title="Reset conversation"
              className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center text-white/80 hover:text-white transition-colors"
              aria-label="Reset conversation"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center text-white transition-colors"
              aria-label="Close Admin Guide AI"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Context strip */}
        <div className="px-4 sm:px-5 py-2.5 bg-[#FDF3F5] border-b border-[#EBC8D3]/70 flex items-center justify-between gap-3 text-[11px] text-[#625A5C] shrink-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <BookOpen className="w-3.5 h-3.5 text-[#C91852] shrink-0" />
            <span className="truncate">
              Source of truth for all 19 Admin tools · Live counts connected (zero customer PII sent)
            </span>
          </div>
          <button
            type="button"
            onClick={() => sendQuestion('What needs my attention right now?')}
            disabled={thinking}
            className="text-[11px] font-semibold text-[#C91852] hover:text-[#A51141] whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            Live Check
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                  msg.role === 'user'
                    ? 'bg-[#C91852] text-white rounded-br-sm'
                    : 'bg-white border border-[#EBC8D3] text-[#1B1718] rounded-bl-sm shadow-sm'
                }`}
              >
                {msg.text}

                {msg.role === 'assistant' && msg.id !== 'admin-welcome' && (
                  <div className="mt-3 pt-2.5 border-t border-[#F2E4E8] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {msg.suggestedTab && (
                        <button
                          type="button"
                          onClick={() => handleJumpTab(msg.suggestedTab!.tab)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#1B1718] hover:bg-[#322B2D] px-3 py-1.5 rounded-full transition-colors"
                        >
                          <span>{msg.suggestedTab.label}</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                      {msg.suggestedRoute && (
                        <button
                          type="button"
                          onClick={() => handleJumpRoute(msg.suggestedRoute!.route)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#C91852] bg-[#FDF3F5] border border-[#EBC8D3] hover:bg-[#F9E5EB] px-3 py-1.5 rounded-full transition-colors"
                        >
                          <span>{msg.suggestedRoute.label}</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopy(msg.id, msg.text)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#625A5C] hover:text-[#1B1718] px-2 py-1 rounded-lg hover:bg-[#FDF3F5] transition-colors ml-auto"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="w-3 h-3 text-[#4E632B]" />
                          <span className="text-[#4E632B]">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}

          {thinking && (
            <div className="flex items-start">
              <div className="bg-white border border-[#EBC8D3] rounded-2xl rounded-bl-sm px-4 py-3 text-xs text-[#625A5C] shadow-sm">
                Drafting step-by-step instructions…
              </div>
            </div>
          )}

          {/* Contextual quick prompts for the active Admin tab */}
          <div className="pt-2 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7A6B70]">
              Quick Guides for {ADMIN_TAB_LABELS[activeTab]}
            </p>
            <div className="flex flex-wrap gap-2">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={thinking}
                  onClick={() => sendQuestion(prompt)}
                  className="text-left text-xs font-medium px-3 py-2 rounded-xl bg-white border border-[#EBC8D3] text-[#1B1718] hover:border-[#C91852] hover:bg-[#FDF3F5] transition-colors disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
              <button
                type="button"
                disabled={thinking}
                onClick={() => sendQuestion('Give me a tour of all 19 Admin Dashboard tabs')}
                className="text-left text-xs font-medium px-3 py-2 rounded-xl bg-[#FDF3F5] border border-[#EBC8D3] text-[#C91852] hover:bg-[#F9E5EB] transition-colors disabled:opacity-50"
              >
                Tour all 19 Admin tabs
              </button>
            </div>
          </div>

          <div ref={bottomRef} />
        </div>

        {/* Input Form — uniform across iOS, Android & Desktop (16px font prevents iOS Safari zoom) */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion(input);
          }}
          className="w-full max-w-full min-w-0 px-3 pt-3 sm:px-4 sm:pt-3.5 pb-safe-composer bg-white border-t border-[#EBC8D3] flex items-center gap-2 shrink-0 overflow-hidden"
        >
          <input
            ref={inputRef}
            type="text"
            enterKeyHint="send"
            autoComplete="off"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask about ${ADMIN_TAB_LABELS[activeTab]}…`}
            maxLength={400}
            className="w-0 flex-1 min-w-0 min-h-[44px] rounded-full border border-[#EBC8D3] bg-[#FCF7F6] px-4 text-[16px] sm:text-sm leading-normal text-[#1B1718] placeholder:text-[#8E7D82] focus:outline-none focus:border-[#C91852]"
          />
          <button
            type="submit"
            disabled={thinking || !input.trim()}
            className="min-w-[44px] w-11 h-11 rounded-full bg-[#C91852] text-white flex items-center justify-center hover:bg-[#A51141] transition-colors disabled:opacity-45 shrink-0"
            aria-label="Send admin question"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
