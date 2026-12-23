import {useAuth} from '../context/AuthContext'
import {readPreferences} from './Nutrition'
import {recommend,topic} from '../lib/kitchenMath'
import {track} from '../lib/traffic'
import React, { useMemo, useState } from 'react';
import { ArrowRight, MessageCircle, Send, Sparkles, X } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import {
  askKate,
  buildAskKateContext,
  isAskKateConfigured,
} from '../lib/askKateAdapter';
import type { RoutePath } from '../types';

interface AskKateDrawerProps {
  navigate: (route: RoutePath) => void;
}

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  suggestedRoute?: { label: string; route: RoutePath };
}

const QUICK_PROMPTS = [
  "Suggest a meal using my saved filters",
  "What's on the menu this week?",
  'Any upcoming pop-up events?',
  'How do meal prep plans work?',
  'How do I pay or request a gift card?',
];

export const AskKateDrawer: React.FC<AskKateDrawerProps> = ({ navigate }) => {
  const {user}=useAuth()
  const { siteConfig, menuItems, events, mealPrepPlans } = useAppData();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: "Hi! I'm the Simply Kate's Kitchen Guide. Ask me about our published weekly menu, ingredients, meal prep plans, upcoming pop-ups, catering, or gift cards.",
    },
  ]);

  const context = useMemo(
    () => buildAskKateContext(siteConfig, menuItems, events, mealPrepPlans),
    [siteConfig, menuItems, events, mealPrepPlans]
  );

  if (!siteConfig.askKateEnabled) return null;

  const handleSend = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || busy) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setBusy(true);
    try {
      const answer=recommend(trimmed,menuItems,readPreferences(user?.uid))
      const reply=answer?{answer,source:'kitchen-guide',suggestedRoute:{label:'Compare meals',route:'menu' as const}}:await askKate(trimmed, context)
      const engine=answer?'match':reply.source==='cloudflare-workers-ai'?'cloud':'guide'
      track('ask',topic(trimmed)+'_'+engine+(/I can help with Simply Kate|no matching|could not|don't know|not available|unable to|cannot confirm|don't have|can’t confirm/i.test(reply.answer)?'_gap':''))
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: reply.answer,
          suggestedRoute: reply.suggestedRoute,
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleSend(input);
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
          className="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-end bg-black/40 backdrop-blur-[2px] sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Ask Kate Kitchen Guide"
        >
          <button
            type="button"
            className="flex-1 h-full"
            onClick={() => setOpen(false)}
            aria-label="Close Ask Kate"
          />
          <aside className="w-full sm:max-w-md h-[82dvh] sm:h-[600px] bg-[#FCF7F6] rounded-t-3xl sm:rounded-3xl border border-[#E8D5DA] shadow-2xl flex flex-col overflow-hidden">
            {/* Header */}
            <div className="px-5 py-4 bg-charcoal-editorial text-[#FAF5F3] flex items-center justify-between gap-3">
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
                      ? 'Powered by Cloudflare Workers AI'
                      : 'Live Kitchen Guide'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full text-[#D6C9CD] hover:text-white hover:bg-white/10"
                aria-label="Close Ask Kate"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Suggestion Chips */}
            <div className="px-4 py-2.5 bg-white border-b border-[#E8DFE0] flex items-center gap-1.5 overflow-x-auto">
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
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                      msg.role === 'user'
                        ? 'bg-[#C91852] text-white rounded-br-md'
                        : 'bg-white border border-[#E8DFE0] text-[#1B1718] rounded-bl-md'
                    }`}
                  >
                    {msg.text}
                  </div>
                  {msg.suggestedRoute && (
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        navigate(msg.suggestedRoute!.route);
                      }}
                      className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#C91852] hover:underline px-1"
                    >
                      <span>{msg.suggestedRoute.label}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
              {busy && (
                <div className="inline-flex items-center gap-1.5 rounded-2xl bg-white border border-[#E8DFE0] px-4 py-2.5 text-xs text-[#625A5C]">
                  <span>Checking kitchen details…</span>
                </div>
              )}
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className="p-3 bg-white border-t border-[#E8DFE0] flex items-center gap-2"
            >
              <input
                type="text"
                maxLength={400}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about menu, pop-ups, catering…"
                aria-label="Ask a question about Simply Kate's"
                className="flex-1 min-h-[42px] rounded-full border border-[#E8DFE0] bg-[#FCF9F7] px-4 text-sm text-[#1B1718]"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                className="min-h-[42px] min-w-[42px] rounded-full bg-[#C91852] text-white flex items-center justify-center hover:bg-[#A51141] disabled:opacity-50 shrink-0"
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
