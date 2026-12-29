import type {
  DietaryTag,
  MealPrepPlan,
  MenuItem,
  PopupEvent,
  RoutePath,
  SiteConfig,
} from '../types';
import { GYM_AFFILIATES, type GymAffiliateProfile } from './affiliates';
import { formatEventDate, formatPrice } from './validation';

/**
 * Conversational "Ask Kate" Kitchen Assistant Adapter
 *
 * Connects to the Cloudflare Workers AI endpoint when VITE_ASK_KATE_ENDPOINT
 * is configured, and falls back to a multi-turn grounded kitchen guide powered
 * strictly by live published Firestore catalog, plans, events, and business info.
 * Every reply includes accurate in-app navigation links across the site.
 */

export interface AskKateTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface AskKateRouteLink {
  label: string;
  route: RoutePath;
}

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
    allergens?: string | null;
    dietaryTags?: DietaryTag[] | null;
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
  suggestedRoute?: AskKateRouteLink;
  suggestedRoutes?: AskKateRouteLink[];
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
        allergens: item.allergens ?? null,
        dietaryTags: item.dietaryTags ?? null,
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

function dedupeRoutes(links: AskKateRouteLink[]): AskKateRouteLink[] {
  const seen = new Set<RoutePath>();
  const out: AskKateRouteLink[] = [];
  for (const link of links) {
    if (seen.has(link.route)) continue;
    seen.add(link.route);
    out.push(link);
    if (out.length >= 3) break;
  }
  return out;
}

export function inferSiteLinks(
  question: string,
  answer = ''
): AskKateRouteLink[] {
  const combined = `${question} ${answer}`.toLowerCase();
  const links: AskKateRouteLink[] = [];

  if (/weekly menu|menu|dish|meal|bowl|wrap|snack|drink|protein|calorie|macro|gluten|dairy|vegan|vegetarian|ingredient|order/.test(combined)) {
    links.push({ label: 'Browse Weekly Menu', route: 'menu' });
  }
  if (/meal\s?prep|plan|subscri|weekly|biweekly|container|macro/.test(combined)) {
    links.push({ label: 'Explore Meal Prep', route: 'meal-prep' });
  }
  if (/affiliate|partner|club\s?sweat|gfit|laughing\s?buddha|the\s?firm|gym\s?(code|discount|perk|member|membership|partner)/.test(combined)) {
    links.push({ label: 'View Gym Partners', route: 'affiliates' });
    links.push({ label: 'Account → Memberships', route: 'account' });
  }
  if (/event|pop[- ]?up|gym|market|rsvp|preorder/.test(combined)) {
    links.push({ label: 'View Pop-Up Events', route: 'events' });
  }
  if (/cater|party|shower|wedding|corporate|brunch|board|charcuterie|guest/.test(combined)) {
    links.push({ label: 'Request Catering', route: 'catering' });
  }
  if (/photo|video|gallery|look|picture|see the food/.test(combined)) {
    links.push({ label: 'Open Photo Gallery', route: 'gallery' });
  }
  if (/gift|ecard|voucher/.test(combined)) {
    links.push({ label: 'Digital Gift Cards', route: 'gift-cards' });
  }
  if (/notification|alert|announcement|reminder|update/.test(combined)) {
    links.push({ label: 'Notification Center', route: 'notifications' });
  }
  if (/account|sign in|login|reorder|reward|point|loyalty|vip|invite|referral|birthday|status|pickup/.test(combined)) {
    links.push({ label: 'My Account', route: 'account' });
  }
  if (/about|kate|story|contact|hours|area|where are you|phone|email/.test(combined)) {
    links.push({ label: 'About Simply Kate’s', route: 'about' });
  }

  if (links.length === 0) {
    links.push(
      { label: 'Browse Weekly Menu', route: 'menu' },
      { label: 'Explore Meal Prep', route: 'meal-prep' }
    );
  }
  return dedupeRoutes(links);
}

function buildReply(
  answer: string,
  links: AskKateRouteLink[],
  source: AskKateReply['source'] = 'kitchen-guide'
): AskKateReply {
  const unique = dedupeRoutes(links);
  return {
    answer,
    source,
    suggestedRoute: unique[0],
    suggestedRoutes: unique,
  };
}

function findMatchingMenuItems(
  query: string,
  ctx: AskKatePublicContext
): AskKatePublicContext['publishedMenu'] {
  const q = query.toLowerCase();
  const stopWords = new Set([
    'what',
    'with',
    'that',
    'this',
    'have',
    'from',
    'your',
    'about',
    'more',
    'menu',
    'food',
    'meal',
    'meals',
    'item',
    'items',
    'tell',
    'like',
    'good',
    'best',
    'some',
    'does',
    'want',
    'need',
  ]);
  const tokens = q
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w));

  return ctx.publishedMenu.filter((item) => {
    const nameLower = item.name.toLowerCase();
    const catLower = item.category.toLowerCase();
    const descLower = item.description.toLowerCase();
    const ingLower = (item.ingredients || '').toLowerCase();
    if (q.includes(nameLower)) return true;
    return tokens.some(
      (t) =>
        nameLower.includes(t) ||
        catLower.includes(t) ||
        descLower.includes(t) ||
        ingLower.includes(t)
    );
  });
}

function formatDishLine(item: AskKatePublicContext['publishedMenu'][number]): string {
  const macros =
    item.calories != null || item.proteinGrams != null
      ? ` (${[
          item.calories != null ? `${item.calories} cal` : null,
          item.proteinGrams != null ? `${item.proteinGrams}g protein` : null,
        ]
          .filter(Boolean)
          .join(', ')})`
      : '';
  const status =
    item.availability === 'sold_out'
      ? ' [Sold Out]'
      : item.availability === 'seasonal'
        ? ' [Seasonal]'
        : '';
  const tags =
    item.dietaryTags && item.dietaryTags.length > 0
      ? ` · ${item.dietaryTags.slice(0, 3).join(', ')}`
      : '';
  return `• ${item.name} — ${item.price}${status}${macros}${tags}`;
}

function answerFromPublishedKitchenData(
  question: string,
  ctx: AskKatePublicContext,
  history: AskKateTurn[] = []
): AskKateReply {
  const q = question.toLowerCase().trim();
  const recentContextText = history
    .slice(-4)
    .map((h) => h.text)
    .join(' ')
    .toLowerCase();

  // Friendly greetings
  if (/^(hi|hey|hello|good morning|good afternoon|good evening|howdy|yo)[\s!?.]*$/.test(q)) {
    const menuLine =
      ctx.publishedMenu.length > 0
        ? `We currently have ${ctx.publishedMenu.length} fresh selections live on this week's menu.`
        : `You can explore our Meal Prep, upcoming Pop-Ups, Catering, and Photo Gallery right here.`;
    return buildReply(
      `Hey there! Welcome to ${ctx.businessName}. ${menuLine}\n\nWhat are you in the mood for today — browsing weekly meals, setting up a meal prep plan, finding our next pop-up, or planning catering?`,
      [
        { label: 'Browse Weekly Menu', route: 'menu' },
        { label: 'Explore Meal Prep', route: 'meal-prep' },
        { label: 'View Pop-Up Events', route: 'events' },
      ]
    );
  }

  // Gratitude / closing
  if (/^(thanks|thank you|thx|appreciate it|awesome|great|perfect|sounds good|got it)[\s!?.]*$/.test(q)) {
    return buildReply(
      `You're so welcome! Whenever you're ready, tap any link below to jump straight there — or let me know if you want to check ingredients, pickup times, or catering ideas.`,
      [
        { label: 'Browse Weekly Menu', route: 'menu' },
        { label: 'Notification Center', route: 'notifications' },
        { label: 'My Account', route: 'account' },
      ]
    );
  }

  // Follow-up questions ("tell me more", "what about ingredients", "how much?", "how do I order?")
  const isFollowUp =
    /^(tell me more|more info|more details|what else|anything else|how much|what's in it|ingredients\??|how do i order|can i order|where do i go|link\??|show me)/.test(
      q
    ) && history.length > 0;

  if (isFollowUp) {
    const previousDishMatches = findMatchingMenuItems(recentContextText, ctx);
    if (previousDishMatches.length > 0 && /ingredient|allerg|how much|more|detail/.test(q)) {
      const item = previousDishMatches[0];
      const details = [
        `Here are the published details for ${item.name} (${item.price}):`,
        item.description,
        item.ingredients ? `Ingredients: ${item.ingredients}` : null,
        item.allergens
          ? `Listed allergens: ${item.allergens}. For severe allergies or cross-contact questions, please message Kate directly before ordering.`
          : 'For specific allergy or cross-contact questions, please reach out to Kate directly before ordering.',
      ]
        .filter(Boolean)
        .join('\n\n');
      return buildReply(details, [
        { label: 'Open Weekly Menu', route: 'menu' },
        { label: 'About & Contact', route: 'about' },
      ]);
    }
    if (/cater/.test(recentContextText)) {
      return buildReply(
        `To get a custom catering quote, open our Catering page and share your event date, estimated guest count, location, and vibe (grazing boards, brunch spreads, wellness tables, or custom lunches). Kate reviews every request personally and posts your proposal right in your Account & Notification Center.`,
        [
          { label: 'Request Catering', route: 'catering' },
          { label: 'Browse Photo Gallery', route: 'gallery' },
        ]
      );
    }
    if (/meal\s?prep|plan/.test(recentContextText)) {
      return buildReply(
        `Getting started with Meal Prep is simple: pick your cadence on the Meal Prep page (or mix and match single dishes from the Weekly Menu), choose your preferred pickup window, and submit your request. You can pause or adjust anytime in My Account.`,
        [
          { label: 'Explore Meal Prep', route: 'meal-prep' },
          { label: 'My Account', route: 'account' },
        ]
      );
    }
    if (/event|pop[- ]?up/.test(recentContextText)) {
      return buildReply(
        `On the Pop-Up Events page you can RSVP for any upcoming gym pop-up or market, and when Preorder is enabled you can reserve your meals ahead of time so your favorites don't sell out.`,
        [
          { label: 'View Pop-Up Events', route: 'events' },
          { label: 'Notification Center', route: 'notifications' },
        ]
      );
    }
  }

  // Dietary tag requests (high-protein, gluten-free, dairy-free, vegan, vegetarian, low-carb, nut-free)
  const dietaryPatterns: Array<{ regex: RegExp; tag: DietaryTag; label: string }> = [
    { regex: /high[- ]?protein|extra protein|most protein/, tag: 'High-Protein', label: 'High-Protein' },
    { regex: /gluten[- ]?free|\bgf\b/, tag: 'Gluten-Free', label: 'Gluten-Free' },
    { regex: /dairy[- ]?free|\bdf\b/, tag: 'Dairy-Free', label: 'Dairy-Free' },
    { regex: /vegan/, tag: 'Vegan', label: 'Vegan' },
    { regex: /vegetarian|veggie/, tag: 'Vegetarian', label: 'Vegetarian' },
    { regex: /low[- ]?carb|keto/, tag: 'Low-Carb', label: 'Low-Carb' },
    { regex: /nut[- ]?free/, tag: 'Nut-Free', label: 'Nut-Free' },
  ];
  const requestedDiet = dietaryPatterns.find((d) => d.regex.test(q));
  if (requestedDiet) {
    const tagged = ctx.publishedMenu.filter(
      (item) =>
        item.dietaryTags?.includes(requestedDiet.tag) ||
        (requestedDiet.tag === 'High-Protein' && (item.proteinGrams || 0) >= 30)
    );
    if (tagged.length > 0) {
      const lines = tagged.slice(0, 5).map(formatDishLine).join('\n');
      return buildReply(
        `Here are our published ${requestedDiet.label} options on the menu right now:\n${lines}\n\nNote: For severe allergies or kitchen cross-contact questions, please message Kate directly before ordering. Want to inspect ingredients or filter the full menu?`,
        [
          { label: 'Filter Weekly Menu', route: 'menu' },
          { label: 'About & Contact', route: 'about' },
        ]
      );
    }
    return buildReply(
      `I don't see items explicitly tagged "${requestedDiet.label}" in this week's live menu yet, though you can filter and inspect every dish's full ingredients on the Weekly Menu page — or check directly with Kate about custom swaps and cross-contact.`,
      [
        { label: 'Browse Weekly Menu', route: 'menu' },
        { label: 'About & Contact', route: 'about' },
      ]
    );
  }

  // Specific menu item / food search
  const matchedItems = findMatchingMenuItems(q, ctx);
  if (matchedItems.length > 0) {
    const lines = matchedItems.slice(0, 4).map((item) => {
      const ing = item.ingredients ? `\n   Ingredients: ${item.ingredients}` : '';
      return `${formatDishLine(item)}${ing}`;
    });
    const extraNote =
      matchedItems.length > 4
        ? `\n\nPlus ${matchedItems.length - 4} more matching dish(es) on the Weekly Menu.`
        : '';
    return buildReply(
      `Here's what I found on our live Weekly Menu:\n${lines.join('\n')}${extraNote}\n\nWould you like to know about pickup times, payment options, or jump straight to the menu to add it to your bag?`,
      [
        { label: 'Open Weekly Menu', route: 'menu' },
        { label: 'Explore Meal Prep', route: 'meal-prep' },
      ]
    );
  }

  // Notifications / alerts / order updates
  if (/notification|alert|announcement|reminder|order status|track my order|where is my order|ready for pickup/.test(q)) {
    return buildReply(
      `You can see every live kitchen announcement, pickup-day reminder, catering proposal, and active order status right inside your Notification Center — and view full order history or add pickup dates to your calendar in My Account.`,
      [
        { label: 'Open Notification Center', route: 'notifications' },
        { label: 'My Account & Orders', route: 'account' },
      ]
    );
  }

  // Gallery / photos / videos
  if (/gallery|photo|picture|video|see the food|what does.*look like/.test(q)) {
    return buildReply(
      `You can browse fresh meal prep bowls, seasonal specialty drinks, catering boards, and real kitchen prep moments in our Photo Gallery — or watch our kitchen prep video on the Home & Meal Prep pages!`,
      [
        { label: 'Open Photo Gallery', route: 'gallery' },
        { label: 'Explore Meal Prep', route: 'meal-prep' },
      ]
    );
  }

  // Menu / food / ingredients / nutrition overview
  if (/menu|food|dish|eat|protein|calorie|macro|allerg|ingredient|price|cost|bowl|wrap|snack|drink/.test(q)) {
    if (ctx.publishedMenu.length === 0) {
      return buildReply(
        `Kate hasn't published this week's live menu list yet. You can check the Weekly Menu page for updates, browse the Photo Gallery, or follow ${ctx.instagramHandle || '@simplykates_'} for the next drop!`,
        [
          { label: 'View Weekly Menu', route: 'menu' },
          { label: 'Open Photo Gallery', route: 'gallery' },
          { label: 'Notification Center', route: 'notifications' },
        ]
      );
    }
    const preview = ctx.publishedMenu
      .slice(0, 6)
      .map(formatDishLine)
      .join('\n');
    return buildReply(
      `We currently have ${ctx.publishedMenu.length} published items on the Weekly Menu! Here's a quick peek:\n${preview}\n\nTap Weekly Menu below to filter by category or dietary preferences, view nutrition, and add items to your bag. Looking for a specific protein or flavor? Just ask!`,
      [
        { label: 'Browse Weekly Menu', route: 'menu' },
        { label: 'Explore Meal Prep', route: 'meal-prep' },
      ]
    );
  }

  // Official Gym Partners, Post-Workout Pairings & Private Member Discount Codes
  const matchedGym: GymAffiliateProfile | undefined = GYM_AFFILIATES.find((gym) => {
    const tokens = [
      gym.name.toLowerCase(),
      gym.shortName.toLowerCase(),
      gym.id.replace(/-/g, ' '),
    ];
    if (gym.id === 'gfit-cherry-hill') tokens.push('gfit');
    if (gym.id === 'laughing-buddha') tokens.push('buddha', 'hotyoga.guru');
    if (gym.id === 'the-firm') tokens.push('firm fitness', 'kinetics 360', 'kinetics360');
    if (gym.id === 'club-sweat') tokens.push('clubsweat');
    return tokens.some((t) => q.includes(t));
  });

  if (
    matchedGym ||
    /affiliate|partner\s?gym|gym\s?partner|gym\s?discount|gym\s?code|gym\s?perk|gym\s?member|membership\s?code|post[- ]?workout\s?pairing/.test(
      q
    )
  ) {
    if (matchedGym) {
      const locationsLine = matchedGym.locations
        .map((loc) => `${loc.name} (${loc.address})`)
        .join('; ');
      const linksLine = matchedGym.links.map((l) => `${l.label}: ${l.url}`).join(' · ');
      return buildReply(
        `${matchedGym.name} is one of our official South Jersey gym partners!\n\n• About: ${matchedGym.tagline}\n• Location${matchedGym.locations.length > 1 ? 's' : ''}: ${locationsLine}\n• Kate's Post-Workout Pairing: ${matchedGym.recommendedPairings.join(' · ')}\n• Connect: ${linksLine}\n\nPrivate Member Discount: ${matchedGym.name} members can grab their private gym code directly from the studio (codes are never posted publicly), attach it under Account → Memberships, and once our team confirms active membership, the discount works at both online checkout and pop-up preorders!`,
        [
          { label: 'View Gym Partners', route: 'affiliates' },
          { label: 'Account → Memberships', route: 'account' },
          { label: 'Browse Weekly Menu', route: 'menu' },
        ]
      );
    }

    const partnerLines = GYM_AFFILIATES.map(
      (g) =>
        `• ${g.name} (${g.cityRegion}) — Post-Workout Pairing: ${g.recommendedPairings.join(' · ')}`
    ).join('\n');

    return buildReply(
      `We partner with four awesome South Jersey gyms:\n${partnerLines}\n\nHow Private Gym Member Perks Work:\nGym discount codes are private (never published on our website). Get your code directly from your gym, sign in, and attach it under Account → Memberships. Once our admins confirm your active gym membership, your discount activates on your account for both online checkout and pop-ups — plus you get a Verified Gym Member Pass in your Account!`,
      [
        { label: 'Explore Gym Partners', route: 'affiliates' },
        { label: 'Account → Memberships', route: 'account' },
        { label: 'Browse Weekly Menu', route: 'menu' },
      ]
    );
  }

  // Events / Pop-ups / Preorders / RSVPs
  if (/event|pop[- ]?up|gym|market|rsvp|preorder|schedule/.test(q)) {
    if (ctx.upcomingEvents.length === 0) {
      return buildReply(
        `There are no upcoming pop-up dates posted right this second, but new gym pop-ups and markets drop regularly! Check the Notification Center or follow ${ctx.instagramHandle || '@simplykates_'} so you're first to know.`,
        [
          { label: 'View Pop-Up Events', route: 'events' },
          { label: 'Notification Center', route: 'notifications' },
        ]
      );
    }
    const lines = ctx.upcomingEvents
      .slice(0, 4)
      .map(
        (ev) =>
          `• ${ev.title} — ${formatEventDate(ev.date)} at ${ev.locationName}${
            ev.preorderEnabled ? ' (Preorders open)' : ''
          }`
      );
    return buildReply(
      `Here are our upcoming pop-up events:\n${lines.join('\n')}\n\nYou can RSVP directly on the Pop-Up Events page — and if preorders are open, reserve your favorites ahead of time so they're waiting for you!`,
      [
        { label: 'See Pop-Up Events', route: 'events' },
        { label: 'Browse Weekly Menu', route: 'menu' },
      ]
    );
  }

  // Meal prep / recurring plans
  if (/meal\s?prep|subscri|plan|weekly|biweekly|container|how does.*work/.test(q)) {
    if (ctx.mealPrepPlans.length > 0) {
      const lines = ctx.mealPrepPlans
        .slice(0, 4)
        .map(
          (p) =>
            `• ${p.name} — ${p.mealsPerWeek} meals (${p.cadence}) · ${p.price}`
        );
      return buildReply(
        `Our meal prep is cooked fresh in balanced, grab-and-go portions! Here are the published plans right now:\n${lines.join('\n')}\n\nYou can request a recurring plan on the Meal Prep page (and pause or cancel anytime in My Account), or order single meals a la carte from the Weekly Menu.`,
        [
          { label: 'Explore Meal Prep Plans', route: 'meal-prep' },
          { label: 'Browse Weekly Menu', route: 'menu' },
          { label: 'My Account', route: 'account' },
        ]
      );
    }
    return buildReply(
      `Simply Kate's weekly meal prep is portioned fresh in grab-and-go containers for busy schedules. Visit the Meal Prep page to see how plans work, or build your own custom bag from the Weekly Menu!`,
      [
        { label: 'Explore Meal Prep', route: 'meal-prep' },
        { label: 'Browse Weekly Menu', route: 'menu' },
      ]
    );
  }

  // Catering
  if (/cater|party|shower|wedding|corporate|brunch|board|charcuterie|guest|office|lunch/.test(q)) {
    return buildReply(
      `We love catering! Simply Kate's creates custom grazing boards, brunch spreads, wellness event tables, and team lunches tailored to your guest count and dietary needs.\n\nShare your date, location, and headcount on the Catering page and Kate will send back a personalized proposal.`,
      [
        { label: 'Request Catering', route: 'catering' },
        { label: 'See Catering Photos', route: 'gallery' },
      ]
    );
  }

  // Gift Cards / Rewards / Referrals / Birthday
  if (/gift|ecard|reward|point|loyalty|vip|invite|referral|friend|birthday/.test(q)) {
    return buildReply(
      `Two fun ways to share & save:\n• Digital Gift Cards ($5–$1,000): Request one on the Gift Cards page and once Kate confirms payment, your unique code activates right away.\n• Loyalty Rewards, Invites & Birthday Perks: Sign in to My Account to earn points on verified orders (Member → Fresh Friend → Rose Regular → Gold Kitchen VIP), share your invite code with friends, and add your birthday month for a special treat!`,
      [
        { label: 'Digital Gift Cards', route: 'gift-cards' },
        { label: 'My Account & Rewards', route: 'account' },
      ]
    );
  }

  // Account / Sign in / Reorder
  if (/account|sign in|login|reorder|profile|saved/.test(q)) {
    return buildReply(
      `In My Account you can sign in with Google or email, check live order status, download pickup calendar reminders (.ics), reorder past favorites in one tap, save dietary filters, and track your loyalty points and catering proposals.`,
      [
        { label: 'Open My Account', route: 'account' },
        { label: 'Notification Center', route: 'notifications' },
      ]
    );
  }

  // Payment / Ordering / Pickup / Hours / Contact / About
  if (/pay|square|venmo|stripe|card|cash|order|pickup|hour|contact|email|phone|area|where|about|kate|who/.test(q)) {
    const paymentMethods: string[] = [];
    if (ctx.hasStripeLink) paymentMethods.push('Card (Square Payment Link)');
    if (ctx.hasVenmo) paymentMethods.push('Venmo');
    const payList = paymentMethods.length > 0 ? paymentMethods.join(' or ') : 'Square or Venmo';

    const details: string[] = [
      ctx.orderingEnabled
        ? `Online ordering is open right now! Build your bag on the Weekly Menu and pay in full at checkout via ${payList} (no cash or payment at pickup — for Venmo, select purchase protection or use Square).`
        : `Online ordering is currently paused between weekly drops, so check the Notification Center or follow ${ctx.instagramHandle || '@simplykates_'} for the next opening.`,
    ];
    if (ctx.operatingHours) details.push(`Hours: ${ctx.operatingHours}`);
    if (ctx.serviceArea) details.push(`Service area: ${ctx.serviceArea}`);
    if (ctx.contactEmail) details.push(`Email: ${ctx.contactEmail}`);
    if (ctx.contactPhone) details.push(`Phone: ${ctx.contactPhone}`);
    if (ctx.policiesNote) details.push(`Policies: ${ctx.policiesNote}`);

    return buildReply(details.join('\n'), [
      { label: 'Browse Weekly Menu', route: 'menu' },
      { label: 'About & Contact', route: 'about' },
      { label: 'Notification Center', route: 'notifications' },
    ]);
  }

  // Warm conversational fallback with helpful site navigation
  return buildReply(
    `I'd love to help you find what you need! I can walk you through our live Weekly Menu, Meal Prep plans, upcoming Pop-Up Events, custom Catering, Digital Gift Cards, Photo Gallery, or your Notification Center & Account.\n\nWhat are you curious about right now?`,
    [
      { label: 'Browse Weekly Menu', route: 'menu' },
      { label: 'Explore Meal Prep', route: 'meal-prep' },
      { label: 'Request Catering', route: 'catering' },
    ]
  );
}

export async function askKate(
  question: string,
  context: AskKatePublicContext,
  history: AskKateTurn[] = []
): Promise<AskKateReply> {
  const trimmed = question.trim().slice(0, 400);
  if (!trimmed) {
    return buildReply(
      'Ask me anything about our weekly menu, meal prep plans, pop-ups, catering, gift cards, or pickup updates!',
      [
        { label: 'Browse Weekly Menu', route: 'menu' },
        { label: 'Explore Meal Prep', route: 'meal-prep' },
      ]
    );
  }

  // Keep live catalog, pricing, policies, dietary tags, gym partners, and follow-up dish lookups grounded in live Firestore data.
  const local =
    /pay|cash|venmo|square|stripe|menu|price|cost|available|ingredient|allerg|gluten|dairy|vegan|vegetarian|keto|low[- ]?carb|high[- ]?protein|event|pop[- ]?up|preorder|schedule|subscription|gift|reward|loyalty|invite|referral|birthday|payment|pickup|hours|contact|order status|notification|alert|gallery|photo|video|account|sign in|reorder|affiliate|partner|club\s?sweat|gfit|laughing\s?buddha|the\s?firm|gym\s?(code|discount|perk|member|membership|partner)|post[- ]?workout\s?pairing/i.test(
      trimmed
    ) ||
    /^(hi|hey|hello|thanks|thank you|tell me more|more details|how much|what else)/i.test(
      trimmed
    ) ||
    findMatchingMenuItems(trimmed, context).length > 0;

  if (ASK_KATE_CONFIG.endpoint && !local) {
    try {
      const compactHistory = history
        .slice(-4)
        .filter((h) => h.text.trim().length > 0)
        .map((h) => ({
          role: h.role,
          content: h.text.trim().slice(0, 320),
        }));

      const payload = JSON.stringify({
        message: trimmed,
        history: compactHistory,
      });

      const res = await fetch(ASK_KATE_CONFIG.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload.length <= 3600 ? payload : JSON.stringify({ message: trimmed }),
        signal: AbortSignal.timeout(25000),
      });
      if (res.ok) {
        const data = (await res.json()) as { answer?: string; reply?: string };
        const text = (data.answer || data.reply || '').trim();
        if (text) {
          const links = inferSiteLinks(trimmed, text);
          return buildReply(text, links, 'cloudflare-workers-ai');
        }
      }
    } catch {
      // Fall back cleanly to grounded local kitchen guide
    }
  }

  return answerFromPublishedKitchenData(trimmed, context, history);
}
