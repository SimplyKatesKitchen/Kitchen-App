import type { DietaryTag, EventType, MediaCategory, MenuCategory, SiteConfig } from '../types';

export const AUTHORIZED_ADMIN_EMAILS = [
  'simplykatesllc@gmail.com',
  'mynewline2025s@gmail.com',
] as const;

export const ADMIN_ROLE_TITLES: Record<string, string> = {
  'simplykatesllc@gmail.com': 'Master Chef',
  'mynewline2025s@gmail.com': 'Administrator',
};

export function getAdminRoleTitle(
  email?: string | null,
  isAdmin?: boolean
): string | null {
  const normalized = (email || '').trim().toLowerCase();
  if (normalized && Object.hasOwn(ADMIN_ROLE_TITLES, normalized)) {
    return ADMIN_ROLE_TITLES[normalized];
  }
  return isAdmin ? 'Administrator' : null;
}

export function resolveAssetPath(path: string): string {
  if (!path) return '';
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('data:') ||
    path.startsWith('blob:') ||
    path.startsWith('//')
  ) {
    return path;
  }
  const base = import.meta.env?.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  if (normalizedBase !== '/' && path.startsWith(normalizedBase)) {
    return path;
  }
  const normalizedPath = path.startsWith('/') ? path.slice(1) : path;
  return `${normalizedBase}${normalizedPath}`;
}

export const AUTHENTIC_MEDIA = {
  logoPinkBrush: resolveAssetPath('/assets/aistudio/Simply_Kate_s_Pink_Brush_Logo_209ea891.png'),
  logoIvoryBanner: resolveAssetPath('/assets/aistudio/Simply_Kate_s_Ivory_Brushstroke_Banner_6ffbdf99.png'),
  heroFruitCup: resolveAssetPath('/assets/aistudio/ChatGPT_Image_Dec_22__2026__01_26_17_PM_eab90898.webp'),
  loadedWaffleBowl: resolveAssetPath('/assets/aistudio/ChatGPT_Image_Dec_22__2026__01_26_00_PM_00de3c70.webp'),
  cateringBoard: resolveAssetPath('/assets/aistudio/ChatGPT_Image_Dec_22__2026__01_26_07_PM_ee903aa4.webp'),
  popupSetup: resolveAssetPath('/assets/aistudio/ChatGPT_Image_Dec_22__2026__01_25_48_PM_259f6568.webp'),
  menuFlyer: resolveAssetPath('/assets/aistudio/temp_image_8D9748F2-9A34-49A8-B6E3-B2CC1F5B3AE7_d3749226.webp'),
  pinkQrCard: resolveAssetPath('/assets/aistudio/ChatGPT_Image_Dec_22__2026__01_26_35_PM_4928d3a3.webp'),
  botanicalQr: resolveAssetPath('/assets/aistudio/ChatGPT_Image_Dec_22__2026__01_26_23_PM_0254baba.png'),
  mealPrepVideo: resolveAssetPath('/assets/aistudio/1000001058_117f6fd6.mp4'),
  mealPrepVideoPoster: resolveAssetPath('/assets/aistudio/1000001058_poster.jpg'),
  mealPrepVideoClassic: resolveAssetPath('/assets/aistudio/v12044gd0000d6o0eanog65vnfiaglj0_7ad6efc9.mp4'),
  cateringVideo: resolveAssetPath('/assets/aistudio/v12044gd0000dar79cnog65mjmjanmo0_b955fa8c.mp4'),
  chickenShrimpBowls: resolveAssetPath('/assets/aistudio/1000001056_5b77bed9.jpg'),
  holidayDrinkPickupBags: resolveAssetPath('/assets/aistudio/1000000979_211faf10.jpg'),
  buffaloChickenTrays: resolveAssetPath('/assets/aistudio/1000001057_25175291.jpg'),
  tastingBoatsCrate: resolveAssetPath('/assets/aistudio/ChatGPT_Image_Dec_22__2026__02_19_13_PM_3131e99d.webp'),
  katePlatingStation: resolveAssetPath('/assets/aistudio/ChatGPT_Image_Dec_22__2026__02_19_04_PM_c839f6a9.webp'),
  kateChalkboardTable: resolveAssetPath('/assets/aistudio/ChatGPT_Image_Dec_22__2026__02_18_55_PM_7fb2ac8f.webp'),
  kateServingGuest: resolveAssetPath('/assets/aistudio/ChatGPT_Image_Dec_22__2026__02_18_46_PM_091b5e66.webp'),
  kateFounderPortrait: resolveAssetPath('/assets/aistudio/ChatGPT_Image_Dec_22__2026__02_18_37_PM_c824f066.webp'),
  katePlatingAlt: resolveAssetPath('/assets/aistudio/ChatGPT_Image_Dec_22__2026__02_18_27_PM_f1bde815.webp'),
  lemonGarnishDetail: resolveAssetPath('/assets/aistudio/ChatGPT_Image_Dec_22__2026__02_18_19_PM_1c2e0b33.webp'),
  kateChalkboardAlt: resolveAssetPath('/assets/aistudio/ChatGPT_Image_Dec_22__2026__02_18_13_PM_36aa7693.webp'),
} as const;

export const DEFAULT_BRAND_MEDIA_LIBRARY: Array<{
  key: string;
  title: string;
  url: string;
  rawPath: string;
  category: MediaCategory;
  altText: string;
  isVideo: boolean;
}> = [
  {
    key: 'hero-fruit-cup',
    title: "Simply Kate's Fresh Fruit Cup",
    url: AUTHENTIC_MEDIA.heroFruitCup,
    rawPath: '/assets/aistudio/ChatGPT_Image_Dec_22__2026__01_26_17_PM_eab90898.webp',
    category: 'hero',
    altText: "Hand holding a fresh fruit cup with Simply Kate's sticker logo outdoors",
    isVideo: false,
  },
  {
    key: 'loaded-waffle-bowl',
    title: 'Loaded Waffle & Fruit Bowl',
    url: AUTHENTIC_MEDIA.loadedWaffleBowl,
    rawPath: '/assets/aistudio/ChatGPT_Image_Dec_22__2026__01_26_00_PM_00de3c70.webp',
    category: 'menu',
    altText: 'Loaded fruit and waffle bowl drizzled with peanut butter and granola',
    isVideo: false,
  },
  {
    key: 'catering-board',
    title: 'Artisanal Grazing Board',
    url: AUTHENTIC_MEDIA.cateringBoard,
    rawPath: '/assets/aistudio/ChatGPT_Image_Dec_22__2026__01_26_07_PM_ee903aa4.webp',
    category: 'catering',
    altText: 'Charcuterie and fresh fruit grazing board prepared for catering',
    isVideo: false,
  },
  {
    key: 'popup-setup',
    title: "Pop-Up Event Booth",
    url: AUTHENTIC_MEDIA.popupSetup,
    rawPath: '/assets/aistudio/ChatGPT_Image_Dec_22__2026__01_25_48_PM_259f6568.webp',
    category: 'popup',
    altText: "Simply Kate's outdoor pop-up tent and branded banners",
    isVideo: false,
  },
  {
    key: 'menu-flyer',
    title: "Menu Showcase Flyer",
    url: AUTHENTIC_MEDIA.menuFlyer,
    rawPath: '/assets/aistudio/temp_image_8D9748F2-9A34-49A8-B6E3-B2CC1F5B3AE7_d3749226.webp',
    category: 'menu',
    altText: "Simply Kate's illustrated menu flyer showing fresh bowls, wraps, and snacks",
    isVideo: false,
  },
  {
    key: 'logo-pink-brush',
    title: 'Pink Brush Script Logo',
    url: AUTHENTIC_MEDIA.logoPinkBrush,
    rawPath: '/assets/aistudio/Simply_Kate_s_Pink_Brush_Logo_209ea891.png',
    category: 'branding',
    altText: "Simply Kate's pink brush script logo with olive leaf accents",
    isVideo: false,
  },
  {
    key: 'logo-ivory-banner',
    title: 'Ivory Brushstroke Banner Logo',
    url: AUTHENTIC_MEDIA.logoIvoryBanner,
    rawPath: '/assets/aistudio/Simply_Kate_s_Ivory_Brushstroke_Banner_6ffbdf99.png',
    category: 'branding',
    altText: "Simply Kate's logo on an ivory brushstroke banner",
    isVideo: false,
  },
  {
    key: 'pink-qr-card',
    title: 'Connect & Pay QR Card',
    url: AUTHENTIC_MEDIA.pinkQrCard,
    rawPath: '/assets/aistudio/ChatGPT_Image_Dec_22__2026__01_26_35_PM_4928d3a3.webp',
    category: 'qr',
    altText: "Simply Kate's pink QR code card for Instagram, Venmo, and website",
    isVideo: false,
  },
  {
    key: 'botanical-qr',
    title: 'Botanical Menu QR Code',
    url: AUTHENTIC_MEDIA.botanicalQr,
    rawPath: '/assets/aistudio/ChatGPT_Image_Dec_22__2026__01_26_23_PM_0254baba.png',
    category: 'qr',
    altText: 'Dark green botanical QR code with fork and leaf icon',
    isVideo: false,
  },
  {
    key: 'meal-prep-video',
    title: 'Teriyaki Chicken & Broccoli Meal Prep Reel',
    url: AUTHENTIC_MEDIA.mealPrepVideo,
    rawPath: '/assets/aistudio/1000001058_117f6fd6.mp4',
    category: 'video',
    altText: 'Close-up video of sesame teriyaki chicken, rice, and roasted broccoli meal prep bowls',
    isVideo: true,
  },
  {
    key: 'chicken-shrimp-bowls',
    title: 'Chicken Broccoli & Sesame Shrimp Prep Bowls',
    url: AUTHENTIC_MEDIA.chickenShrimpBowls,
    rawPath: '/assets/aistudio/1000001056_5b77bed9.jpg',
    category: 'menu',
    altText: 'Overhead lineup of freshly packed seasoned chicken broccoli bowls and sesame shrimp green bean meal prep bowls',
    isVideo: false,
  },
  {
    key: 'buffalo-chicken-trays',
    title: 'Kitchen Batch — Cheesy Shredded Chicken Trays',
    url: AUTHENTIC_MEDIA.buffaloChickenTrays,
    rawPath: '/assets/aistudio/1000001057_25175291.jpg',
    category: 'menu',
    altText: 'Rows of freshly portioned kraft meal prep trays filled with creamy shredded buffalo chicken topped with melted cheese blend',
    isVideo: false,
  },
  {
    key: 'holiday-drink-pickup-bags',
    title: 'Specialty Shake & Branded Pickup Bags',
    url: AUTHENTIC_MEDIA.holidayDrinkPickupBags,
    rawPath: '/assets/aistudio/1000000979_211faf10.jpg',
    category: 'popup',
    altText: "Festive Simply Kate's specialty iced shake topped with cookie crumble and sprinkles beside Simply Kate's branded kraft pickup bags",
    isVideo: false,
  },
  {
    key: 'catering-video',
    title: 'Brunch Catering Spread Reel',
    url: AUTHENTIC_MEDIA.cateringVideo,
    rawPath: '/assets/aistudio/v12044gd0000dar79cnog65mjmjanmo0_b955fa8c.mp4',
    category: 'video',
    altText: 'Short video showcasing a Simply Kate brunch catering spread',
    isVideo: true,
  },
  {
    key: 'tasting-boats-crate',
    title: 'Lemon Chicken Tasting Boats Display',
    url: AUTHENTIC_MEDIA.tastingBoatsCrate,
    rawPath: '/assets/aistudio/ChatGPT_Image_Dec_22__2026__02_19_13_PM_3131e99d.webp',
    category: 'catering',
    altText: 'Six lemon chicken, roasted broccoli, and rice tasting boats styled on a wooden crate',
    isVideo: false,
  },
  {
    key: 'kate-founder-portrait',
    title: 'Kate at Live Event',
    url: AUTHENTIC_MEDIA.kateFounderPortrait,
    rawPath: '/assets/aistudio/ChatGPT_Image_Dec_22__2026__02_18_37_PM_c824f066.webp',
    category: 'branding',
    altText: "Kate smiling beside a wooden crate of Simply Kate's tasting boats at a live event",
    isVideo: false,
  },
  {
    key: 'kate-serving-guest',
    title: 'Serving Guests at Catering Table',
    url: AUTHENTIC_MEDIA.kateServingGuest,
    rawPath: '/assets/aistudio/ChatGPT_Image_Dec_22__2026__02_18_46_PM_091b5e66.webp',
    category: 'catering',
    altText: "Kate warmly handing a tasting boat to a guest at Simply Kate's catering display",
    isVideo: false,
  },
  {
    key: 'kate-chalkboard-table',
    title: 'Chalkboard Pop-Up Service Table',
    url: AUTHENTIC_MEDIA.kateChalkboardTable,
    rawPath: '/assets/aistudio/ChatGPT_Image_Dec_22__2026__02_18_55_PM_7fb2ac8f.webp',
    category: 'popup',
    altText: "Kate arranging tasting boats beside the Simply Kate's services chalkboard",
    isVideo: false,
  },
  {
    key: 'kate-plating-station',
    title: 'Plating Live with Fresh Lemons',
    url: AUTHENTIC_MEDIA.katePlatingStation,
    rawPath: '/assets/aistudio/ChatGPT_Image_Dec_22__2026__02_19_04_PM_c839f6a9.webp',
    category: 'catering',
    altText: 'Kate plating hot tasting boats beside the warming station and fresh lemon slices',
    isVideo: false,
  },
  {
    key: 'lemon-garnish-detail',
    title: 'Lemon Garnish Close-Up',
    url: AUTHENTIC_MEDIA.lemonGarnishDetail,
    rawPath: '/assets/aistudio/ChatGPT_Image_Dec_22__2026__02_18_19_PM_1c2e0b33.webp',
    category: 'catering',
    altText: 'Close-up of fresh lemon garnish being added to prepared tasting boats',
    isVideo: false,
  },
  {
    key: 'kate-plating-alt',
    title: 'Plating Station (Alternate Shot)',
    url: AUTHENTIC_MEDIA.katePlatingAlt,
    rawPath: '/assets/aistudio/ChatGPT_Image_Dec_22__2026__02_18_27_PM_f1bde815.webp',
    category: 'catering',
    altText: 'Kate smiling while plating tasting boats at an event warming station',
    isVideo: false,
  },
  {
    key: 'kate-chalkboard-alt',
    title: 'Chalkboard Table (Alternate Shot)',
    url: AUTHENTIC_MEDIA.kateChalkboardAlt,
    rawPath: '/assets/aistudio/ChatGPT_Image_Dec_22__2026__02_18_13_PM_36aa7693.webp',
    category: 'popup',
    altText: "Kate arranging food boats beside Simply Kate's weekly meal prep and catering board",
    isVideo: false,
  },
];

// Only verified brand facts from user instructions & uploaded branding appear here.
// Hours, pricing, locations, phone, and policies stay empty until configured by an admin.
export const DEFAULT_SITE_CONFIG: SiteConfig = {
  businessName: "Simply Kate's",
  tagline: 'Where flavor meets intention.',
  instagramHandle: '@simplykates_',
  instagramUrl: 'https://www.instagram.com/simplykates_/',
  tiktokUrl: '',
  facebookUrl: '',
  websiteUrl: (import.meta.env?.VITE_KITCHEN_URL || 'https://simply-kates-kitchen.mynewline2025s.workers.dev/'),
  contactEmail: '',
  contactPhone: '',
  serviceArea: 'Serving Philadelphia and South Jersey',
  operatingHours: 'Pick-up & Delivery: Mondays (Orders due Fridays by 11:59 PM)',
  pickupWindows: '',
  aboutStory:
    "Simply Kate's LLC was created around a simple philosophy: balanced food that genuinely tastes good. Serving Philadelphia and South Jersey with Monday pickup and delivery, fresh fruit cups, protein snacks, prepared meals, and thoughtfully styled catering spreads.",
  mealPrepIntro:
    'Designed to make balanced eating effortless during busy weeks. Pick-up and delivery are Mondays across Philadelphia and South Jersey (orders due Fridays by 11:59 PM · $50 order minimum).',
  cateringIntro:
    'Whether you are hosting a brunch, bridal shower, team lunch, or wellness gathering across Philadelphia or South Jersey, we craft custom spreads tailored to your guests.',
  popUpIntro:
    'Catch Simply Kate’s around Philadelphia and South Jersey at local markets, gym pop-ups, and seasonal events. Check our calendar below for upcoming dates and locations.',
  policiesNote:
    'Pick-up and delivery for orders are Mondays, and all orders are due every Friday by 11:59 PM for the coming Monday ($50 minimum). Delivery is $10 within 15 miles (free over $100 within 15 miles), +$10 for 15–25 miles, with a 25-mile max delivery radius.',
  venmoUrl: 'https://venmo.com/u/Kathryn-Antonelli-1',
  // Legacy storage key retained for compatibility with published settings.
  stripePaymentLinkUrl: 'https://square.link/u/WmHmpjWq',
  paymentInstructions: '',
  heroImageUrl: '/assets/aistudio/ChatGPT_Image_Dec_22__2026__01_26_17_PM_eab90898.webp',
  logoUrl: '/assets/aistudio/Simply_Kate_s_Pink_Brush_Logo_209ea891.png',
  bannerLogoUrl: '/assets/aistudio/Simply_Kate_s_Ivory_Brushstroke_Banner_6ffbdf99.png',
  menuFlyerUrl: '/assets/aistudio/temp_image_8D9748F2-9A34-49A8-B6E3-B2CC1F5B3AE7_d3749226.webp',
  featuredMealImageUrl: '/assets/aistudio/ChatGPT_Image_Dec_22__2026__01_26_00_PM_00de3c70.webp',
  cateringImageUrl: '/assets/aistudio/ChatGPT_Image_Dec_22__2026__01_26_07_PM_ee903aa4.webp',
  popUpImageUrl: '/assets/aistudio/ChatGPT_Image_Dec_22__2026__01_25_48_PM_259f6568.webp',
  qrCardImageUrl: '/assets/aistudio/ChatGPT_Image_Dec_22__2026__01_26_35_PM_4928d3a3.webp',
  botanicalQrImageUrl: '/assets/aistudio/ChatGPT_Image_Dec_22__2026__01_26_23_PM_0254baba.png',
  hiddenMediaKeys: [],
  askKateEnabled: true,
  orderingEnabled: true,
};

export const MENU_CATEGORIES: MenuCategory[] = [
  'Meals',
  'Bowls & Fruit',
  'Wraps',
  'Snacks & Treats',
  'Drinks',
  'Meal Prep Bundles',
  'Other',
];

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  pop_up: 'Pop-Up Event',
  gym_pop_up: 'Gym Pop-Up',
  farmers_market: "Farmers' Market",
  private_event: 'Private Event',
  other: 'Community Event',
};

export const DIETARY_TAGS: DietaryTag[] = [
  'High-Protein',
  'Gluten-Free',
  'Dairy-Free',
  'Vegetarian',
  'Vegan',
  'Nut-Free',
  'Low-Carb',
];

export interface RoadmapModuleEntry {
  name: string;
  phase: string;
  tab: string | null;
  sectionId?: string;
}

export const FUTURE_ROADMAP_MODULES: readonly RoadmapModuleEntry[] = [
  {
    name: 'Notification Centers (Admin Inbox & Customer Bell)',
    phase: 'Active (Live)',
    tab: 'notifications',
  },
  {
    name: 'Private Direct Messages (Admin Team & Customer DMs)',
    phase: 'Active (Live)',
    tab: 'messages',
  },
  {
    name: '50-Item Shop Menu Sync, Live Stock & Dish Photos',
    phase: 'Active (Live)',
    tab: 'menu',
  },
  {
    name: 'Online Ordering, Square/Venmo Verification & Packing Slips',
    phase: 'Active (Live)',
    tab: 'orders',
  },
  {
    name: 'Prep Sheet, Pickup Dispatch, Portion Labels & Grocery Costing',
    phase: 'Active (Live)',
    tab: 'prep',
  },
  {
    name: 'Weekly Cycle Rollover, Cutoff Expiry & Receipt Matcher',
    phase: 'Active (Live)',
    tab: 'operations',
  },
  {
    name: 'Encrypted .skbk Backup, Integrity Check & System Health',
    phase: 'Active (Live)',
    tab: 'operations',
  },
  {
    name: '7-Section Visitor Cockpit, QR PNGs & Search SEO (/discover/)',
    phase: 'Active (Live)',
    tab: 'visitors',
  },
  {
    name: 'Financial Reports, Expense Voiding, Margins & 7-Day Forecast',
    phase: 'Active (Live)',
    tab: 'insights',
  },
  {
    name: 'Rewards Tiers, Referrals, Birthday Perks & Gift Cards',
    phase: 'Active (Live)',
    tab: 'rewards',
  },
  {
    name: 'Customer Alerts, Pinned Banners & SMS/Email Broadcasts',
    phase: 'Active (Live)',
    tab: 'alerts',
  },
  {
    name: 'Promo Codes, Channel Attribution & Verified Reviews',
    phase: 'Active (Live)',
    tab: 'promos',
  },
  {
    name: 'Meal Prep Plans, Gym Pop-Up Events & Custom Catering Quotes',
    phase: 'Active (Live)',
    tab: 'inquiries',
  },
  {
    name: 'Public Photo Gallery, Branded Videos & Storefront Slots',
    phase: 'Active (Live)',
    tab: 'media',
  },
  {
    name: 'Conversational Ask Kate & 19-Tab Admin Guide AI',
    phase: 'Active (Live)',
    tab: 'overview',
    sectionId: 'admin-overview-ai',
  },
  {
    name: 'Weekly Kitchen Plan, 4-Week Forecast, Waste & Suppliers',
    phase: 'Active (Live)',
    tab: 'operations',
  },
  {
    name: 'Cloudflare Production Hosting, Discovery SEO & Nightly Vault Prep',
    phase: 'Active (Live)',
    tab: 'settings',
  },
  {
    name: 'Direct Square Merchant OAuth & Webhook Auto-Reconciliation',
    phase: 'Deferred (Awaiting Kate’s Square Auth)',
    tab: null,
  },
  {
    name: 'Automated Email / Background Push & Paid SMS Gateway',
    phase: 'Roadmap (Next)',
    tab: null,
  },
] as const;
