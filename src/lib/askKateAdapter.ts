import type {
  MealPrepPlan,
  MenuItem,
  PopupEvent,
  RoutePath,
  SiteConfig,
} from '../types';
import { formatEventDate, formatPrice } from './validation';

/**
 * Phase 3 "Ask Kate" Kitchen Assistant Adapter
 *
 * Connects to an optional Cloudflare Workers AI endpoint when VITE_ASK_KATE_ENDPOINT
 * is configured, and gracefully falls back to a grounded local kitchen guide powered
 * strictly by live published Firestore catalog, plans, events, and business info.
 */

export interface AskKatePublicContext {
  generatedAt: string;
  businessName: string;
  tagline: string;
  contactEmail?: string | null;
  contactPhone?: string | null;
  serviceArea?: string | null;
  operatingHours?: string | null;
  policiesNote?: string | null;
  instagramHandle?: string | null;
  orderingEnabled: boolean;
  hasVenmo: boolean;
  hasStripeLink: boolean;
  publishedMenu: Array<{
    name: string;
    category: string;
    description: string;
    price: string;
    ingredients?: string | null;
    availability: string;
    nutritionVerified: boolean;
    calories?: number | null;
    proteinGrams?: number | null;
  }>;
  mealPrepPlans: Array<{
    name: string;
    cadence: string;
    mealsPerWeek: number;
    price: string;
    description: string;
  }>;
  upcomingEvents: Array<{
    title: string;
    date: string;
    locationName: string;
    eventType: string;
    preorderEnabled: boolean;
  }>;
}

export interface AskKateReply {
  answer: string;
  source: 'cloudflare-workers-ai' | 'kitchen-guide';
  suggestedRoute?: { label: string; route: RoutePath };
}

const rawEndpoint =
  typeof import.meta !== 'undefined' && import.meta.env
    ? (import.meta.env.VITE_ASK_KATE_ENDPOINT as string | undefined)
    : undefined;

const normalizedEndpoint =
  typeof rawEndpoint === 'string' && rawEndpoint.trim() !== ''
    ? rawEndpoint.trim()
    : null;

export const ASK_KATE_CONFIG = {
  enabled: true,
  endpointEnvKey: 'VITE_ASK_KATE_ENDPOINT',
  endpoint: normalizedEndpoint,
  provider: 'cloudflare-workers-ai' as const,
};

export function isAskKateConfigured(): boolean {
  return Boolean(ASK_KATE_CONFIG.endpoint);
}

export function buildAskKateContext(
  siteConfig: SiteConfig,
  menuItems: MenuItem[],
  events: PopupEvent[],
  mealPrepPlans: MealPrepPlan[] = []
): AskKatePublicContext {
  return {
    generatedAt: new Date().toISOString(),
    businessName: siteConfig.businessName,
    tagline: siteConfig.tagline,
    contactEmail: siteConfig.contactEmail ?? null,
    contactPhone: siteConfig.contactPhone ?? null,
    serviceArea: siteConfig.serviceArea ?? null,
    operatingHours: siteConfig.operatingHours ?? null,
    policiesNote: siteConfig.policiesNote ?? null,
    instagramHandle: siteConfig.instagramHandle ?? null,
    orderingEnabled: Boolean(siteConfig.orderingEnabled),
    hasVenmo: Boolean(siteConfig.venmoUrl),
    hasStripeLink: Boolean(siteConfig.stripePaymentLinkUrl),
    publishedMenu: menuItems
      .filter((item) => item.status === 'published' && !item.isDevelopmentSample)
      .map((item) => ({
        name: item.name,
        category: item.category,
        description: item.description,
        price: formatPrice(item.priceCents, item.priceLabel),
        ingredients: item.ingredients ?? null,
        availability: item.availability,
        nutritionVerified: Boolean(item.nutrition?.verified),
        calories: item.nutrition?.calories ?? null,
        proteinGrams: item.nutrition?.proteinGrams ?? null,
      })),
    mealPrepPlans: mealPrepPlans
      .filter((p) => p.status === 'published')
      .map((p) => ({
        name: p.name,
        cadence: p.cadence,
        mealsPerWeek: p.mealsPerWeek,
        price: formatPrice(p.priceCents, p.priceLabel),
        description: p.description,
      })),
    upcomingEvents: events
      .filter((event) => event.status === 'published' && !event.isDevelopmentSample)
      .map((event) => ({
        title: event.title,
        date: event.date,
        locationName: event.locationName,
        eventType: event.eventType,
        preorderEnabled: event.preorderEnabled,
      })),
  };
}

function answerFromPublishedKitchenData(
  question: string,
  ctx: AskKatePublicContext
): AskKateReply {
  const q = question.toLowerCase().trim();

  // Direct menu item match
  const matchedItems = ctx.publishedMenu.filter(
    (item) =>
      q.includes(item.name.toLowerCase()) ||
      item.name
        .toLowerCase()
        .split(/\s+/)
        .some((w) => w.length > 3 && q.includes(w))
  );
  if (matchedItems.length > 0) {
    const lines = matchedItems.slice(0, 3).map((item) => {
      const macros =
        item.calories != null || item.proteinGrams != null
          ? ` (${item.calories != null ? `${item.calories} cal` : ''}${
              item.calories != null && item.proteinGrams != null ? ', ' : ''
            }${item.proteinGrams != null ? `${item.proteinGrams}g protein` : ''})`
          : '';
      const ing = item.ingredients ? ` Ingredients: ${item.ingredients}.` : '';
      return `• ${item.name} — ${item.price} [${item.availability.replace('_', ' ')}]${macros}.${ing}`;
    });
    return {
      answer: `Here is what is currently published on our menu:\n${lines.join('\n')}`,
      source: 'kitchen-guide',
      suggestedRoute: { label: 'Open Weekly Menu', route: 'menu' },
    };
  }

  // Menu / food / ingredients / protein / macros
  if (
    /menu|food|dish|eat|protein|calorie|macro|allerg|gluten|dairy|vegan|ingredient|price|cost/.test(
      q
    )
  ) {
    if (ctx.publishedMenu.length === 0) {
      return {
        answer: `Kate hasn't published this week's live menu list yet. Check the Weekly Menu page for our signature menu showcase or follow ${ctx.instagramHandle || '@simplykates_'} for the next drop!`,
        source: 'kitchen-guide',
        suggestedRoute: { label: 'View Weekly Menu', route: 'menu' },
      };
    }
    const preview = ctx.publishedMenu
      .slice(0, 5)
      .map((i) => `• ${i.name} (${i.price})`)
      .join('\n');
    return {
      answer: `We currently have ${ctx.publishedMenu.length} published item(s) on the Weekly Menu:\n${preview}\nTap any item on the Weekly Menu page to view full ingredients, verified nutrition, or add it to your bag.`,
      source: 'kitchen-guide',
      suggestedRoute: { label: 'Browse Weekly Menu', route: 'menu' },
    };
  }

  // Events / Pop-ups / Preorder
  if (/event|pop[- ]?up|gym|market|where|when|preorder|schedule/.test(q)) {
    if (ctx.upcomingEvents.length === 0) {
      return {
        answer: `There are no upcoming pop-up dates posted right now. Follow ${ctx.instagramHandle || '@simplykates_'} or turn on Pop-Up Reminders in your account to hear first when new dates drop.`,
        source: 'kitchen-guide',
        suggestedRoute: { label: 'View Pop-Up Events', route: 'events' },
      };
    }
    const lines = ctx.upcomingEvents
      .slice(0, 4)
      .map(
        (ev) =>
          `• ${ev.title} — ${formatEventDate(ev.date)} at ${ev.locationName}${
            ev.preorderEnabled ? ' (Preorders open)' : ''
          }`
      );
    return {
      answer: `Here are our upcoming published pop-up events:\n${lines.join('\n')}`,
      source: 'kitchen-guide',
      suggestedRoute: { label: 'See All Events', route: 'events' },
    };
  }

  // Meal prep / subscriptions
  if (/meal\s?prep|subscri|plan|weekly|biweekly|container/.test(q)) {
    if (ctx.mealPrepPlans.length > 0) {
      const lines = ctx.mealPrepPlans
        .slice(0, 4)
        .map(
          (p) =>
            `• ${p.name} — ${p.mealsPerWeek} meals (${p.cadence}) · ${p.price}`
        );
      return {
        answer: `Here are our published recurring meal prep plans:\n${lines.join('\n')}\nYou can request a plan on the Meal Prep page and pause or cancel anytime in your account.`,
        source: 'kitchen-guide',
        suggestedRoute: { label: 'Explore Meal Prep Plans', route: 'meal-prep' },
      };
    }
    return {
      answer:
        'Our weekly meal prep lineup is portioned fresh in grab-and-go containers. Visit the Meal Prep page to see upcoming plans or order individual selections from the Weekly Menu.',
      source: 'kitchen-guide',
      suggestedRoute: { label: 'Go to Meal Prep', route: 'meal-prep' },
    };
  }

  // Catering
  if (/cater|party|shower|wedding|corporate|brunch|board|charcuterie|guest/.test(q)) {
    return {
      answer:
        "Simply Kate's crafts custom spreads, grazing boards, and fresh tasting stations for showers, brunches, wellness events, and team lunches. Share your date, guest count, and preferences on the Catering page and Kate will follow up directly.",
      source: 'kitchen-guide',
      suggestedRoute: { label: 'Request Catering', route: 'catering' },
    };
  }

  // Gift Cards / Rewards / Loyalty
  if (/gift|ecard|reward|point|loyalty|vip/.test(q)) {
    return {
      answer:
        'You can request a digital gift card ($5–$1,000) on our Gift Cards page — Kate confirms payment and activates your unique redeemable code. Signed-in members also earn loyalty points toward Member, Fresh Friend, Rose Regular, and Gold Kitchen VIP tiers.',
      source: 'kitchen-guide',
      suggestedRoute: { label: 'Digital Gift Cards', route: 'gift-cards' },
    };
  }

  // Payment / Order / Hours / Contact
  if (/pay|square|venmo|stripe|card|cash|order|pickup|hour|contact|email|phone|area/.test(q)) {
    const paymentMethods: string[] = [];
    if (ctx.hasStripeLink) paymentMethods.push('Card (Square Payment Link)');
    if (ctx.hasVenmo) paymentMethods.push('Venmo');


    const details: string[] = [
      ctx.orderingEnabled
        ? `Online order requests are currently open — add items to your bag and pay in full at checkout via ${paymentMethods.join(' or ')}. No cash or payment at pickup. For Venmo, select purchase protection or use Square.`
        : 'Online order requests are currently paused between drops.',
    ];
    if (ctx.operatingHours) details.push(`Hours: ${ctx.operatingHours}`);
    if (ctx.serviceArea) details.push(`Service area: ${ctx.serviceArea}`);
    if (ctx.contactEmail) details.push(`Email: ${ctx.contactEmail}`);
    if (ctx.contactPhone) details.push(`Phone: ${ctx.contactPhone}`);
    if (ctx.policiesNote) details.push(`Policies: ${ctx.policiesNote}`);

    return {
      answer: details.join('\n'),
      source: 'kitchen-guide',
      suggestedRoute: { label: 'Browse Weekly Menu', route: 'menu' },
    };
  }

  return {
    answer: `I can help with Simply Kate's published Weekly Menu, Meal Prep plans, upcoming Pop-Up Events, Catering inquiries, Gift Cards, and payment/pickup details. For custom requests, reach out on the Catering page or message ${ctx.instagramHandle || '@simplykates_'} on Instagram.`,
    source: 'kitchen-guide',
    suggestedRoute: { label: 'Explore Weekly Menu', route: 'menu' },
  };
}

export async function askKate(
  question: string,
  context: AskKatePublicContext
): Promise<AskKateReply> {
  const trimmed = question.trim().slice(0, 400);
  if (!trimmed) {
    return {
      answer: 'Ask me anything about our weekly menu, meal prep plans, pop-ups, catering, or gift cards!',
      source: 'kitchen-guide',
    };
  }

  // Keep catalog and operational details in the published local guide.
  const local = /pay|cash|venmo|square|stripe|menu|price|cost|available|ingredient|allerg|event|pop[- ]?up|preorder|schedule|subscription|gift|reward|payment|pickup|hours|contact|order status/i.test(trimmed)
    || context.publishedMenu.some(item => item.name && trimmed.toLowerCase().includes(item.name.toLowerCase()));
  if (ASK_KATE_CONFIG.endpoint && !local) {
    try {
      const res = await fetch(ASK_KATE_CONFIG.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed }),
        signal: AbortSignal.timeout(25000),
      });
      if (res.ok) {
        const data = (await res.json()) as { answer?: string; reply?: string };
        const text = (data.answer || data.reply || '').trim();
        if (text) {
          return {
            answer: text,
            source: 'cloudflare-workers-ai',
          };
        }
      }
    } catch {
      // Fall back cleanly to grounded local kitchen guide
    }
  }

  return answerFromPublishedKitchenData(trimmed, context);
}
