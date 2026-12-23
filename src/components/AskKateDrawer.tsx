import { useAuth } from '../context/AuthContext';
import { readPreferences } from './Nutrition';
import { recommend, topic } from '../lib/kitchenMath';
import { track } from '../lib/traffic';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  MessageCircle,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import {
  askKate,
  buildAskKateContext,
  isAskKateConfigured,
  type AskKateRouteLink,
  type AskKateTurn,
} from '../lib/askKateAdapter';
import { useChatViewportLock } from '../lib/useChatViewportLock';
import type { RoutePath } from '../types';

interface AskKateDrawerProps {
  navigate: (route: RoutePath) => void;
}

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  suggestedRoute?: AskKateRouteLink;
  suggestedRoutes?: AskKateRouteLink[];
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: "Hi there! I'm Kate's Kitchen Guide — think of me like chatting with someone behind the counter. Ask about this week's menu, high-protein or gluten-free picks, meal prep plans, pop-ups, catering, gift cards, or pickup updates, and I'll point you right to the page you need.",
  suggestedRoutes: [
    { label: 'Weekly Menu', route: 'menu' },
    { label: 'Meal Prep', route: 'meal-prep' },
    { label: 'Notification Center', route: 'notifications' },
  ],
};

const QUICK_PROMPTS = [
  'Suggest a meal using my saved filters',
  "What's on the menu this week?",
  'Any high-protein or gluten-free meals?',
  'How do meal prep plans work?',
  'Any upcoming pop-up events?',
  'Tell me about catering & gift cards',
];

export const AskKateDrawer: React.FC<AskKateDrawerProps> = ({ navigate }) => {
  const { user } = useAuth();
  const { siteConfig, menuItems, events, mealPrepPlans } = useAppData();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const endRef = useRef<HTMLDivElement | null>(null);

  const context = useMemo(
    () => buildAskKateContext(siteConfig, menuItems, events, mealPrepPlans),
    [siteConfig, menuItems, events, mealPrepPlans]
  );

  useChatViewportLock(open && Boolean(siteConfig.askKateEnabled));

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, busy, open]);

  if (!siteConfig.askKateEnabled) return null;

  const handleSend = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || busy) return;

    const historySnapshot: AskKateTurn[] = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setBusy(true);
    try {
      const answer = recommend(trimmed, menuItems, readPreferences(user?.uid));
      const reply = answer
        ? {
            answer: `${answer}\n\nWant to check ingredients, add one to your bag, or see our meal prep plans?`,
            source: 'kitchen-guide' as const,
            suggestedRoute: { label: 'Compare on Weekly Menu', route: 'menu' as const },
            suggestedRoutes: [
              { label: 'Compare on Weekly Menu', route: 'menu' as const },
              { label: 'Explore Meal Prep', route: 'meal-prep' as const },
            ],
          }
        : await askKate(trimmed, context, historySnapshot);

      const engine = answer
        ? 'match'
        : reply.source === 'cloudflare-workers-ai'
          ? 'cloud'
          : 'guide';
      track(
        'ask',
        topic(trimmed) +
          '_' +
          engine +
          (/I can help with Simply Kate|I'd love to help you find|no matching|could not|don't know|not available|unable to|cannot confirm|don't have|can’t confirm/i.test(
            reply.answer
          )
            ? '_gap'
            : '')
      );
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: reply.answer,
          suggestedRoute: reply.suggestedRoute,
          suggestedRoutes: reply.suggestedRoutes,
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const handleReset = () => {
    if (busy) return;
    setMessages([WELCOME_MESSAGE]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleSend(input);
  };

  const openRoute = (route: RoutePath) => {
    setOpen(false);
    navigate(route);
  };

  return (
    <>
      {/* Floating Ask Kate Trigger — positioned safely above mobile bottom tab bar */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-[76px] md:bottom-6 right-4 md:right-6 z-40 min-h-[46px] px-4 sm:px-5 rounded-full bg-[#1B1718] text-[#FAF5F3] border border-white/15 shadow-[0_14px_32px_-10px_rgba(27,23,24,0.6)] hover:bg-[#C91852] transition-colors inline-flex items-center gap-2 text-xs font-semibold"
          aria-label="Open Ask Kate Kitchen Guide"
        >
          <MessageCircle className="w-4 h-4 text-[#F7C7D6]" />
          <span>Ask Kate</span>
        </button>
      )}

      {/* Slide-Up / Slide-Over Drawer */}
      {open && (
        <div
          className="chat-drawer-viewport z-50 flex items-stretch sm:items-center sm:justify-end bg-black/40 backdrop-blur-[2px] sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Ask Kate Kitchen Guide"
        >
          <button
            type="button"
            className="hidden sm:block flex-1 h-full"
            onClick={() => setOpen(false)}
            aria-label="Close Ask Kate"
          />
          <aside className="w-full max-w-full sm:max-w-md h-full sm:h-[620px] sm:max-h-[90dvh] min-h-0 bg-[#FCF7F6] sm:rounded-3xl border-0 sm:border border-[#E8D5DA] shadow-2xl flex flex-col overflow-hidden">
            {/* Header */}
            <div className="pt-safe-header pb-3 sm:pb-3.5 px-4 sm:px-5 bg-charcoal-editorial text-[#FAF5F3] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-full bg-[#C91852] flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-white" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-xl font-semibold leading-tight text-white">
                    Ask Kate
                  </h2>
                  <p className="text-[11px] text-[#F7C7D6] truncate">
                    {isAskKateConfigured()
                      ? 'Conversational Kitchen Assistant'
                      : 'Live Kitchen Guide'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {messages.length > 1 && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full text-[#D6C9CD] hover:text-white hover:bg-white/10"
                    aria-label="Start a new chat"
                    title="New chat"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full text-[#D6C9CD] hover:text-white hover:bg-white/10"
                  aria-label="Close Ask Kate"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Quick Suggestion Chips */}
            <div className="px-3.5 py-2.5 bg-white border-b border-[#E8DFE0] flex items-center gap-1.5 overflow-x-auto shrink-0">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={busy}
                  onClick={() => void handleSend(q)}
                  className="px-3 py-1.5 rounded-full bg-[#FDF3F5] border border-[#EBC8D3] text-[11px] font-medium text-[#1B1718] hover:bg-[#F9E5EB] whitespace-nowrap shrink-0 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Messages */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3.5">
              {messages.map((msg) => {
                const routeLinks =
                  msg.suggestedRoutes && msg.suggestedRoutes.length > 0
                    ? msg.suggestedRoutes
                    : msg.suggestedRoute
                      ? [msg.suggestedRoute]
                      : [];
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[90%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                        msg.role === 'user'
                          ? 'bg-[#C91852] text-white rounded-br-md'
                          : 'bg-white border border-[#E8DFE0] text-[#1B1718] rounded-bl-md'
                      }`}
                    >
                      {msg.text}
                    </div>
                    {routeLinks.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 max-w-[92%]">
                        {routeLinks.map((link) => (
                          <button
                            key={`${msg.id}:${link.route}`}
                            type="button"
                            onClick={() => openRoute(link.route)}
                            className="min-h-[34px] px-3 rounded-full bg-[#FDF3F5] border border-[#EBC8D3] text-[11px] sm:text-xs font-semibold text-[#C91852] hover:bg-[#C91852] hover:text-white hover:border-[#C91852] transition-colors inline-flex items-center gap-1"
                          >
                            <span>{link.label}</span>
                            <ArrowRight className="w-3 h-3 shrink-0" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              {busy && (
                <div className="inline-flex items-center gap-1.5 rounded-2xl bg-white border border-[#E8DFE0] px-4 py-2.5 text-xs text-[#625A5C]">
                  <span>Checking kitchen details…</span>
                </div>
              )}
              <div ref={endRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className="w-full max-w-full min-w-0 px-3 pt-3 pb-safe-composer bg-white border-t border-[#E8DFE0] flex items-center gap-2 shrink-0 overflow-hidden"
            >
              <input
                type="text"
                enterKeyHint="send"
                autoComplete="off"
                maxLength={400}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about meals, plans, pop-ups…"
                aria-label="Ask a question about Simply Kate's"
                className="w-0 flex-1 min-w-0 min-h-[44px] rounded-full border border-[#E8DFE0] bg-[#FCF9F7] px-4 text-[16px] sm:text-sm leading-normal text-[#1B1718] focus:outline-none focus:border-[#C91852]"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                className="min-h-[44px] min-w-[44px] w-11 h-11 rounded-full bg-[#C91852] text-white flex items-center justify-center hover:bg-[#A51141] disabled:opacity-45 shrink-0"
                aria-label="Send question"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </aside>
        </div>
      )}
    </>
  );
};
