import type { MenuItem, PopupEvent, SiteConfig } from '../types';

/**
 * Phase 1 Architectural Boundary for "Ask Kate"
 *
 * Intentionally inactive during Phase 1. In a future phase, published
 * business facts, menu items, and upcoming events can be packaged via
 * buildAskKateContext() and sent to a Cloudflare Worker powered by
 * Cloudflare Workers AI — keeping all API keys and model config outside
 * the public frontend repository.
 */

export interface AskKatePublicContext {
  generatedAt: string;
  businessName: string;
  tagline: string;
  contactEmail?: string | null;
  serviceArea?: string | null;
  operatingHours?: string | null;
  policiesNote?: string | null;
  publishedMenu: Array<{
    name: string;
    category: string;
    description: string;
    price: string;
    ingredients?: string | null;
    availability: string;
    nutritionVerified: boolean;
  }>;
  upcomingEvents: Array<{
    title: string;
    date: string;
    locationName: string;
    eventType: string;
  }>;
}

export const ASK_KATE_CONFIG = {
  enabled: false,
  endpointEnvKey: 'VITE_ASK_KATE_ENDPOINT',
  provider: 'cloudflare-workers-ai' as const,
};

export function buildAskKateContext(
  siteConfig: SiteConfig,
  menuItems: MenuItem[],
  events: PopupEvent[]
): AskKatePublicContext {
  return {
    generatedAt: new Date().toISOString(),
    businessName: siteConfig.businessName,
    tagline: siteConfig.tagline,
    contactEmail: siteConfig.contactEmail ?? null,
    serviceArea: siteConfig.serviceArea ?? null,
    operatingHours: siteConfig.operatingHours ?? null,
    policiesNote: siteConfig.policiesNote ?? null,
    publishedMenu: menuItems
      .filter((item) => item.status === 'published' && !item.isDevelopmentSample)
      .map((item) => ({
        name: item.name,
        category: item.category,
        description: item.description,
        price:
          item.priceLabel ||
          (typeof item.priceCents === 'number'
            ? `$${(item.priceCents / 100).toFixed(2)}`
            : 'TBD'),
        ingredients: item.ingredients ?? null,
        availability: item.availability,
        nutritionVerified: Boolean(item.nutrition?.verified),
      })),
    upcomingEvents: events
      .filter((event) => event.status === 'published' && !event.isDevelopmentSample)
      .map((event) => ({
        title: event.title,
        date: event.date,
        locationName: event.locationName,
        eventType: event.eventType,
      })),
  };
}
