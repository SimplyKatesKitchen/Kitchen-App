import type { DietaryTag, EventType, MediaCategory, MenuCategory, SiteConfig } from '../types';

export const AUTHORIZED_ADMIN_EMAILS = [
  'simplykatesllc@gmail.com',
  'mynewline2025s@gmail.com',
] as const;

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
  const base = import.meta.env.BASE_URL || '/';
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
  mealPrepVideo: resolveAssetPath('/assets/aistudio/v12044gd0000d6o0eanog65vnfiaglj0_7ad6efc9.mp4'),
  cateringVideo: resolveAssetPath('/assets/aistudio/v12044gd0000dar79cnog65mjmjanmo0_b955fa8c.mp4'),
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
    title: 'Meal Prep Lineup Reel',
    url: AUTHENTIC_MEDIA.mealPrepVideo,
    rawPath: '/assets/aistudio/v12044gd0000d6o0eanog65vnfiaglj0_7ad6efc9.mp4',
    category: 'video',
    altText: 'Short video showcasing prepared meal prep containers',
    isVideo: true,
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
  websiteUrl: 'https://simplykateskitchen.github.io/Kitchen-App/',
  contactEmail: '',
  contactPhone: '',
  serviceArea: '',
  operatingHours: '',
  pickupWindows: '',
  aboutStory:
    "Simply Kate's LLC was created around a simple philosophy: balanced food that genuinely tastes good. From fresh fruit cups and protein snacks to prepared meals and thoughtfully styled catering spreads, every offering is made with care.",
  mealPrepIntro:
    'Designed to make balanced eating effortless during busy weeks. Our weekly prep lineup is managed directly in our kitchen and updated as fresh menus release.',
  cateringIntro:
    'Whether you are hosting a brunch, bridal shower, team lunch, or wellness gathering, we craft custom spreads tailored to your guests. Share your event details to start the conversation.',
  popUpIntro:
    'Catch Simply Kate’s around the community at local markets, gym pop-ups, and seasonal events. Check our calendar below for upcoming dates and locations.',
  policiesNote: '',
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

export const FUTURE_ROADMAP_MODULES = [
  { name: 'Online Meal Ordering', phase: 'Active (Phase 2)' },
  { name: 'Meal Prep Subscriptions', phase: 'Active (Phase 2)' },
  { name: 'Gym Pop-Up Preordering', phase: 'Active (Phase 2)' },
  { name: 'Rewards & Loyalty Program', phase: 'Active (Phase 2)' },
  { name: 'Digital Gift Cards & E-Cards', phase: 'Active (Phase 2)' },
  { name: 'Ask Kate Assistant (Workers AI Ready)', phase: 'Active (Phase 3)' },
  { name: 'Card Payments (Square Link) & Prep Sheet', phase: 'Active (Phase 3)' },
  { name: 'Customer Alerts, SMS & Email Broadcasts', phase: 'Active (Phase 3)' },
  { name: 'Promo Codes & Checkout Discounts', phase: 'Active (Phase 4)' },
  { name: 'Verified Customer Reviews & One-Tap Reorder', phase: 'Active (Phase 4)' },
  { name: 'Business Insights & Revenue CSV Exports', phase: 'Active (Phase 4)' },
  { name: 'Catering Proposals & Quote Tracking', phase: 'Active (Phase 5)' },
  { name: 'Saved Customer Favorites', phase: 'Active (Phase 5)' },
  { name: 'Pop-Up Event RSVPs & Calendar Invites (.ics)', phase: 'Active (Phase 5)' },
  { name: 'Dietary Filters, Allergens & Drop Post Generator', phase: 'Active (Phase 6)' },
  { name: 'Pickup Time Windows, SMS/Email Comms & Packing Slips', phase: 'Active (Phase 6)' },
  { name: 'Live Ask Kate Cloudflare Worker & Cross-Agent Handoff', phase: 'Active (Phase 6)' },
  { name: 'Private Admin-Only Staff Notes & Legacy Migration', phase: 'Active (Phase 7)' },
  { name: 'Atomic Order Rewards Ledger (Double-Award Lock)', phase: 'Active (Phase 7)' },
  { name: 'Separated Revenue Streams, Coverage Health & Pagination', phase: 'Active (Phase 7)' },
  { name: 'Public Photo Gallery & Admin Media Uploads', phase: 'Active (Phase 8)' },
] as const;
