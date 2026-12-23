import type { AdminTabKey } from '../components/admin/AdminOverviewTab';
import type { RoutePath } from '../types';
import { auth } from './firebase';
import {
  ADMIN_TAB_LABELS,
  answerAdminQuestionLocally,
  detectBestTabForQuestion,
  type AdminOperationalSnapshot,
} from './adminAiKnowledge';

export interface AdminChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface AdminAiReply {
  answer: string;
  source: 'cloudflare-workers-ai' | 'admin-playbook';
  model?: string;
  suggestedTab?: { label: string; tab: AdminTabKey };
  suggestedRoute?: { label: string; route: RoutePath };
  fallbackReason?: string;
}

function resolveAdminAiEndpoint(): string | null {
  if (typeof import.meta === 'undefined' || !import.meta.env) return null;

  const explicit = import.meta.env.VITE_ADMIN_AI_ENDPOINT as string | undefined;
  if (typeof explicit === 'string' && explicit.trim() !== '') {
    return explicit.trim();
  }

  const askKate = import.meta.env.VITE_ASK_KATE_ENDPOINT as string | undefined;
  if (typeof askKate === 'string' && askKate.trim() !== '') {
    const trimmed = askKate.trim();
    if (trimmed.endsWith('/api/ask-kate')) {
      return `${trimmed.slice(0, -'/api/ask-kate'.length)}/api/admin-ai`;
    }
    try {
      const parsed = new URL(trimmed);
      return `${parsed.origin}/api/admin-ai`;
    } catch {
      return null;
    }
  }

  return null;
}

export const ADMIN_AI_CONFIG = {
  endpoint: resolveAdminAiEndpoint(),
  provider: 'Cloudflare Workers AI (Free Tier)' as const,
};

export function isAdminAiWorkerConfigured(): boolean {
  return Boolean(ADMIN_AI_CONFIG.endpoint);
}

/**
 * Queries the admin-only Cloudflare Workers AI `/api/admin-ai` endpoint using the
 * signed-in admin's verified Firebase ID token, and gracefully falls back to the
 * unlimited built-in Admin Playbook engine whenever the worker is unavailable,
 * unconfigured, or not yet redeployed.
 *
 * Security & Privacy:
 * - Requires an active signed-in Firebase user (verified server-side against
 *   authorized admin emails before the Worker calls Workers AI).
 * - Sends ONLY non-PII operational counts & active tab — never customer PII.
 */
export async function queryAdminGuideAi(params: {
  question: string;
  activeTab: AdminTabKey;
  snapshot: AdminOperationalSnapshot;
  history?: AdminChatTurn[];
}): Promise<AdminAiReply> {
  const { question, activeTab, snapshot, history = [] } = params;
  const trimmed = question.trim();

  if (!trimmed) {
    return {
      answer:
        'Ask me for step-by-step instructions on any Admin tool — like verifying Square/Venmo orders, uploading Gallery photos, exporting bookkeeping CSVs, or checking what needs attention right now.',
      source: 'admin-playbook',
    };
  }

  const detected = detectBestTabForQuestion(trimmed, activeTab);
  const suggestedTab =
    detected && detected.tab !== activeTab
      ? {
          label: `Open ${ADMIN_TAB_LABELS[detected.tab]}`,
          tab: detected.tab,
        }
      : undefined;
  const suggestedRoute = detected?.route;

  const endpoint = ADMIN_AI_CONFIG.endpoint;
  const currentUser = auth.currentUser;

  if (endpoint && currentUser) {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 14000);
    try {
      const idToken = await currentUser.getIdToken();
      const recentHistory = history.slice(-6).map((turn) => ({
        role: turn.role,
        content: turn.text.slice(0, 800),
      }));

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          message: trimmed.slice(0, 900),
          activeTab,
          history: recentHistory,
          operationalSnapshot: snapshot,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          reply?: string;
          model?: string;
        };
        if (typeof data?.reply === 'string' && data.reply.trim()) {
          const replyText = data.reply.trim();
          const detectedFromReply =
            detected ?? detectBestTabForQuestion(replyText, activeTab);
          const resolvedTab =
            suggestedTab ??
            (detectedFromReply && detectedFromReply.tab !== activeTab
              ? {
                  label: `Open ${ADMIN_TAB_LABELS[detectedFromReply.tab]}`,
                  tab: detectedFromReply.tab,
                }
              : undefined);
          return {
            answer: replyText,
            source: 'cloudflare-workers-ai',
            model: data.model,
            suggestedTab: resolvedTab,
            suggestedRoute: suggestedRoute ?? detectedFromReply?.route,
          };
        }
      }
    } catch {
      // Fall back cleanly to the built-in zero-limit Admin Playbook engine
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  const local = answerAdminQuestionLocally(trimmed, activeTab, snapshot, history);
  return {
    answer: local.answer,
    source: 'admin-playbook',
    suggestedTab: local.suggestedTab ?? suggestedTab,
    suggestedRoute: local.suggestedRoute ?? suggestedRoute,
  };
}
