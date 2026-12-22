import type { MenuItem, PopupEvent, SiteConfig } from '../types';

/**
 * Phase 1 Architectural Boundary for "Ask Kate"
 *
 * Optional and intentionally inactive until a Cloudflare Worker powered by
 * Cloudflare Workers AI is created in a later phase. The app operates cleanly
 * when VITE_ASK_KATE_ENDPOINT is omitted or left unconfigured.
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

const rawEndpoint =
  typeof import.meta !== 'undefined' && import.meta.env
    ? (import.meta.env.VITE_ASK_KATE_ENDPOINT as string | undefined)
    : undefined;

const normalizedEndpoint =
  typeof rawEndpoint === 'string' && rawEndpoint.trim() !== ''
    ? rawEndpoint.trim()
    : null;

export const ASK_KATE_CONFIG = {
  enabled: false,
  endpointEnvKey: 'VITE_ASK_KATE_ENDPOINT',
  endpoint: normalizedEndpoint,
  provider: 'cloudflare-workers-ai' as const,
};

export function isAskKateConfigured(): boolean {
  return Boolean(ASK_KATE_CONFIG.enabled && ASK_KATE_CONFIG.endpoint);
}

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
