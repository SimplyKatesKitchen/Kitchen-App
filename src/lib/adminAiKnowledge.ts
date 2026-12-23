import type { AdminTabKey } from '../components/admin/AdminOverviewTab';
import type {
  AdminCollectionHealth,
  AdminCollectionKey,
  Announcement,
  CateringInquiry,
  CustomerOrder,
  CustomerReview,
  GiftCard,
  MealPrepPlan,
  MealPrepSubscription,
  MediaAsset,
  MenuItem,
  PopupEvent,
  PromoCode,
  RoutePath,
  SiteConfig,
  UserProfile,
} from '../types';
import { formatCurrencyCents } from './validation';

/**
 * Non-PII operational snapshot of the live Simply Kate's Admin Dashboard.
 * Intentionally excludes customer names, emails, phones, addresses, order notes,
 * and private staff note contents so zero PII ever leaves the browser.
 */
export interface AdminOperationalSnapshot {
  generatedAt: string;
  activeTab: AdminTabKey;
  orderingEnabled: boolean;
  askKateEnabled: boolean;
  hasSquareLink: boolean;
  hasVenmoLink: boolean;
  hasContactEmail: boolean;
  hasContactPhone: boolean;
  publishedMenuCount: number;
  draftMenuCount: number;
  totalMenuCount: number;
  publishedPlansCount: number;
  activeOrRequestedSubsCount: number;
  publishedEventsCount: number;
  openOrdersCount: number;
  unpaidActiveOrdersCount: number;
  paidActiveOrdersCount: number;
  prepQueueDishesCount: number;
  openCateringInquiriesCount: number;
  pendingReviewsCount: number;
  activePromosCount: number;
  liveAlertsCount: number;
  requestedGiftCardsCount: number;
  activeGiftCardsCount: number;
  customersCount: number;
  uploadedMediaCount: number;
  legacyStaffNotesCount: number;
  erroredCollections: string[];
  truncatedCollections: string[];
  paidOrderRevenueLabel: string;
  paidGiftCardRevenueLabel: string;
  paidCateringRevenueLabel: string;
}

export interface AdminTabGuide {
  tab: AdminTabKey;
  label: string;
  summary: string;
  keywords: string[];
  steps: string[];
  tips: string[];
  quickPrompts: string[];
  publicPreviewRoute?: { label: string; route: RoutePath };
}

export interface AdminTopicPlaybook {
  id: string;
  title: string;
  tab: AdminTabKey;
  keywords: string[];
  steps: string[];
  notes?: string[];
  publicPreviewRoute?: { label: string; route: RoutePath };
}

export const ADMIN_TAB_LABELS: Record<AdminTabKey, string> = {
  overview: 'Overview',
  orders: 'Orders',
  prep: 'Prep Sheet',
  alerts: 'Alerts & SMS',
  promos: 'Promos & Reviews',
  visitors: 'Visitors',
  operations: 'Operations',
  insights: 'Insights',
  menu: 'Menu',
  plans: 'Plans',
  events: 'Events',
  inquiries: 'Catering',
  rewards: 'Rewards & Gifts',
  customers: 'Customers',
  business: 'Business',
  media: 'Photos',
  settings: 'Settings',
};

export const ADMIN_TAB_GUIDES: Record<AdminTabKey, AdminTabGuide> = {
  overview: {
    tab: 'overview',
    label: 'Overview',
    summary:
      'Command center showing live counts for open orders, kitchen prep queue, alerts, promos/reviews, meal prep plans, separated revenue streams, legacy staff note migration, and database collection health.',
    keywords: [
      'overview',
      'dashboard',
      'home',
      'summary',
      'status',
      'health',
      'legacy notes',
      'migrate notes',
      'attention',
      'start',
    ],
    steps: [
      'Review the top summary cards to see open orders, dishes queued for prep, pending reviews, and open catering inquiries.',
      'Click any summary card to jump straight to that management tab.',
      'Check the Data Coverage & Collection Health strip for any truncated collections (meaning you can click Load More inside Orders or Gift Cards for full history) or read warnings.',
      'If the Private Staff Notes Vault banner shows legacy notes, click "Migrate Legacy Staff Notes" to move old notes into the admin-only /staffNotes collection and clean customer-readable docs.',
    ],
    tips: [
      'Use the Refresh Data button in the top-right header anytime you want to pull the latest Firestore changes.',
      'Revenue on Overview is split cleanly across Paid Orders, Gift Card Sales, and Catering.',
    ],
    quickPrompts: [
      'What needs my attention right now?',
      'How do I migrate legacy staff notes safely?',
      'Walk me through my daily opening checklist',
      'What does truncated collection health mean?',
    ],
  },
  orders: {
    tab: 'orders',
    label: 'Orders',
    summary:
      'Manage pickup and pop-up preorder requests, verify Square or Venmo payments, update order statuses, print packing slips, save private staff notes, and atomically award loyalty points.',
    keywords: [
      'order',
      'orders',
      'preorder',
      'payment',
      'square',
      'venmo',
      'reconcile',
      'paid',
      'unpaid',
      'refund',
      'packing slip',
      'points',
      'award points',
      'staff note',
      'status',
      'cancel',
      'kitchen',
    ],
    steps: [
      'Filter orders by Status (Pending, Confirmed, Preparing, Ready, Completed, Cancelled) or Type (Weekly Pickup vs. Pop-Up Preorder).',
      'Before moving any priced order out of Pending/Cancelled, open your Square or Venmo merchant dashboard and verify the EXACT dollar amount and matching Order Number.',
      'Never mark an order paid based solely on a customer screenshot or link click — Simply Kate’s accepts Square and Venmo only (no cash or pay-at-pickup).',
      'Change Payment Status to Paid (Square) or Paid (Venmo) and set Order Status to Confirmed (or Preparing / Ready / Completed), then confirm the verification prompt.',
      'Optional: Click Packing Slip to print an order ticket, save an internal note in the Private Staff Note box (stored in admin-only /staffNotes, never visible to customers), or click Award Points on a paid active account order (atomic single-award lock prevents duplicates).',
    ],
    tips: [
      'Orders are capped at 4 distinct menu lines per order so checkout stays fast and accurate.',
      'Only Paid orders (or $0 promo-covered orders) in Confirmed or Preparing status appear on the Kitchen Prep Sheet.',
      'If an order was placed as a guest without a linked account, loyalty points cannot be awarded.',
    ],
    quickPrompts: [
      'How do I verify Square or Venmo payment and mark an order paid?',
      'Why will an order not move to Confirmed or Preparing?',
      'How do I award loyalty points without double-crediting?',
      'How do I print a packing slip or save a private staff note?',
    ],
    publicPreviewRoute: { label: 'Preview Weekly Menu', route: 'menu' },
  },
  prep: {
    tab: 'prep',
    label: 'Prep Sheet',
    summary:
      'Live kitchen production tally aggregating dish quantities across confirmed and preparing paid orders, with event filtering, printable kitchen sheet, and copy-to-clipboard summary.',
    keywords: [
      'prep',
      'prep sheet',
      'production',
      'kitchen',
      'cook',
      'batch',
      'tally',
      'quantities',
      'print',
      'csv',
    ],
    steps: [
      'Open the Prep Sheet tab to see every dish aggregated by total quantity across paid Confirmed and Preparing orders.',
      'Use the Order Type filter (All, Pickup, Pop-Up Preorder) or Pop-Up Event filter to isolate a single batch or gym event.',
      'Toggle "Include Ready orders" if you also want already-packed orders included in your tally.',
      'Review each dish breakdown for customer notes and preferred pickup dates, then use Copy Prep Summary or Download CSV / Print for kitchen use.',
    ],
    tips: [
      'Unpaid orders are excluded automatically so you never cook food that has not been verified and paid in Square or Venmo.',
      'If an expected order is missing from Prep Sheet, check the Orders tab to verify its Payment Status is Paid and Order Status is Confirmed or Preparing.',
    ],
    quickPrompts: [
      'Why is a customer order missing from the Prep Sheet?',
      'How do I filter the Prep Sheet for one pop-up event?',
      'How do I print or export the Prep Sheet for cooking?',
    ],
  },
  alerts: {
    tab: 'alerts',
    label: 'Alerts & SMS',
    summary:
      'Publish pinned storefront announcements with optional destination links (Menu, Events, Gallery, Catering, etc.) and generate audience-filtered SMS or Email broadcast drafts.',
    keywords: [
      'alert',
      'alerts',
      'banner',
      'announcement',
      'sms',
      'text',
      'email',
      'broadcast',
      'notify',
      'notification',
      'opt-in',
    ],
    steps: [
      'To post a live banner at the top of the storefront, fill out the Announcement Title, Body, Tone (Info, Promo, Urgent), and optional Link Route (for example Weekly Menu, Pop-Up Events, or Gallery).',
      'Set Status to Published (and toggle Pinned if you want it prioritized) and click Save Announcement.',
      'To message opted-in customers, scroll to the SMS & Email Broadcast Composer, pick your audience segment (All Opt-In, SMS Opt-In, Email Opt-In, etc.), write your message, and use the Copy or Open Email/SMS Draft action.',
    ],
    tips: [
      'Only customers who opted into alerts in their Account preferences appear in broadcast lists.',
      'Unpublish or delete expired announcements promptly so customers always see fresh drop schedules.',
    ],
    quickPrompts: [
      'How do I publish a storefront banner announcement?',
      'How do I send an SMS or email drop alert to opted-in customers?',
      'How do I link an announcement banner to the Gallery or Menu?',
    ],
    publicPreviewRoute: { label: 'Preview Storefront Banner', route: 'home' },
  },
  promos: {
    tab: 'promos',
    label: 'Promos & Reviews',
    summary:
      'Create percentage or fixed-dollar promo codes with minimum order rules and expirations, and moderate customer reviews (approve, feature on homepage, hide, or post Kate’s reply).',
    keywords: [
      'promo',
      'promos',
      'coupon',
      'discount',
      'code',
      'review',
      'reviews',
      'rating',
      'testimonial',
      'moderate',
      'reply',
      'feature',
    ],
    steps: [
      'To create a promo code, enter an uppercase Code (like KATE10), select Percent or Fixed Dollar Off, enter the discount amount, optional minimum subtotal, and optional expiration date, then click Save Promo Code.',
      'Toggle a promo code Active or Inactive anytime without deleting its history.',
      'In the Customer Reviews section, review pending submissions and click Approve to publish them publicly, Feature to highlight them on the Home page, or Reject/Hide to keep them off the storefront.',
      'Use the Owner Reply field on any review to publish an official response from Simply Kate’s.',
    ],
    tips: [
      'New customer reviews start as Pending so nothing unverified appears publicly until an admin approves it.',
      'Promo codes are validated automatically in the shopping bag before checkout.',
    ],
    quickPrompts: [
      'How do I create a percentage or dollar-off promo code?',
      'How do I approve and feature customer reviews?',
      'How do I turn off an expired promo code?',
    ],
  },
  visitors: {
    tab: 'visitors',
    label: 'Visitors',
    summary:
      'Privacy-friendly visitor traffic overview showing page visits, traffic sources (Instagram, TikTok, Google, direct), device types, approximate city/region, and CSV export.',
    keywords: [
      'visitor',
      'visitors',
      'traffic',
      'source',
      'tiktok',
      'instagram',
      'views',
      'city',
      'device',
    ],
    steps: [
      'Open the Visitors tab to view privacy-safe storefront visits, top pages, traffic sources, and device breakdown.',
      'Select your date range filter to inspect recent traffic spikes after Instagram or TikTok drops.',
      'Use the CSV export button if you want to save traffic reports for marketing review.',
    ],
    tips: [
      'Visitor analytics respect browser privacy signals (Do Not Track / GPC) and never log customer contact info or chat text.',
    ],
    quickPrompts: [
      'How do I see where storefront visitors are coming from?',
      'How do I export a visitor traffic CSV?',
    ],
  },
  operations: {
    tab: 'operations',
    label: 'Operations',
    summary:
      'Manage weekly ordering cycle cutoff times, pickup schedule windows, kitchen capacity controls, and operational logs.',
    keywords: [
      'operation',
      'operations',
      'cycle',
      'cutoff',
      'pickup window',
      'capacity',
      'schedule',
    ],
    steps: [
      'Open the Operations tab to review or update your current weekly ordering cycle, cutoff date/time, and pickup window.',
      'Adjust capacity or cycle settings before launching a new Weekly Menu drop, then click Save.',
      'Check the operational summary cards to confirm storefront cutoff messaging matches your kitchen schedule.',
    ],
    tips: [
      'Update the Operations cycle whenever your weekly pickup day or order cutoff changes.',
    ],
    quickPrompts: [
      'How do I update my weekly order cutoff and pickup schedule?',
      'How do I manage weekly kitchen capacity in Operations?',
    ],
  },
  insights: {
    tab: 'insights',
    label: 'Insights',
    summary:
      'Bookkeeping and performance analytics showing separated Paid Orders, Gift Card Sales, and Paid Catering revenue, top-selling dishes, collection coverage checks, and CSV export.',
    keywords: [
      'insight',
      'insights',
      'analytics',
      'revenue',
      'sales',
      'report',
      'bookkeeping',
      'csv',
      'export',
      'tax',
      'coverage',
      'load more',
    ],
    steps: [
      'Check the Data Coverage strip at the top first — if Orders or Gift Cards shows "Truncated", click Load More until all records are loaded before exporting bookkeeping totals.',
      'Review separated revenue cards: Paid Order Revenue, Paid Gift Card Sales, Paid Catering Collected (Deposits + Full), and Combined Paid Cashflow.',
      'Inspect top-ordered dishes, discount totals, and pending unpaid order estimates separately from collected cashflow.',
      'Click Export Bookkeeping CSV to download a clean spreadsheet for accounting.',
    ],
    tips: [
      'Cancelled and unpaid orders are excluded from collected revenue so numbers match your Square and Venmo deposits.',
    ],
    quickPrompts: [
      'How do I export a bookkeeping CSV with complete data?',
      'How are Orders, Gift Cards, and Catering revenue separated?',
      'Why does Insights say data is truncated and how do I fix it?',
    ],
  },
  menu: {
    tab: 'menu',
    label: 'Menu',
    summary:
      'Import all 50 dishes from simplykateskitchen.shop/meals (starting at qty 20 each), adjust live portion quantities inline, or add, edit, publish, draft, feature, duplicate, and mark sold-out dishes including prices, categories, ingredients, dietary tags, allergens, photos, and verified nutrition facts.',
    keywords: [
      'menu',
      'dish',
      'dishes',
      'item',
      'meal',
      'price',
      'qty',
      'quantity',
      'stock',
      'inventory',
      'import',
      'sold out',
      'draft',
      'publish',
      'nutrition',
      'calories',
      'protein',
      'allergen',
      'ingredients',
    ],
    steps: [
      'To load all 50 items from simplykateskitchen.shop/meals at once, set Start Qty (defaults to 20) in the top Shop Menu Import console and click Import All 50 Shop Items.',
      'To change any dish quantity on the fly, use the inline Qty (- / number / + / ∞) controls directly on that dish row, or click Set All Qty to reset every dish for a new drop week.',
      'Use the Search bar, Category pills, and Status filter (Published, Draft, Low Stock ≤5 / Sold Out) to find any dish fast.',
      'Click New Menu Item (or the Pencil Edit button on any dish) to edit Name, Category, Description, Price, Remaining Qty, Ingredients, Dietary Tags, Allergens, verified Nutrition Facts, Photo, Visibility, and Availability, then click Save Menu Item.',
    ],
    tips: [
      'Items in Draft status stay hidden from customers and Ask Kate until you switch Status to Published.',
      'Use Availability = Sold Out instead of deleting a popular dish so you can easily bring it back next week.',
    ],
    quickPrompts: [
      'How do I add and publish a new Weekly Menu dish?',
      'Why is a menu item not showing up on the public Weekly Menu?',
      'How do I mark a dish Sold Out without deleting it?',
      'How do I add verified calories and protein to a dish?',
    ],
    publicPreviewRoute: { label: 'Preview Weekly Menu', route: 'menu' },
  },
  plans: {
    tab: 'plans',
    label: 'Plans',
    summary:
      'Create and publish weekly or biweekly Meal Prep Plans and track incoming customer subscription requests (inquiry-based; no automatic recurring card billing).',
    keywords: [
      'plan',
      'plans',
      'meal prep',
      'subscription',
      'subscriptions',
      'weekly plan',
      'biweekly',
      'recurring',
    ],
    steps: [
      'To add a plan, fill in Plan Name, Cadence (Weekly or Biweekly), Meals per Week, Price, Description, and Status (Published to display publicly), then save.',
      'Scroll to Customer Plan Requests / Subscriptions to view incoming requests, preferred start dates, and notes.',
      'Update each request status (Requested → Active → Paused or Cancelled) after confirming schedule and Square/Venmo payment directly with the customer.',
    ],
    tips: [
      'Submitting a Meal Prep Plan request does NOT charge a card automatically — coordinate payment via Square or Venmo before activating.',
    ],
    quickPrompts: [
      'How do I publish a new weekly Meal Prep Plan?',
      'How do I manage incoming Meal Prep Plan requests?',
      'Does a plan request automatically charge the customer?',
    ],
    publicPreviewRoute: { label: 'Preview Meal Prep Page', route: 'meal-prep' },
  },
  events: {
    tab: 'events',
    label: 'Events',
    summary:
      'Schedule gym pop-ups and local market events, set date/time/location, toggle preorders on or off, publish events, and view customer RSVPs.',
    keywords: [
      'event',
      'events',
      'pop-up',
      'popup',
      'gym',
      'market',
      'rsvp',
      'rsvps',
      'schedule',
    ],
    steps: [
      'Click Add Event (or Edit an existing event) and enter Title, Event Type (Gym Pop-Up, Market, etc.), Date, Time Window, Location Name, and Address.',
      'Toggle Preorder Enabled ON if you want customers to place pop-up preorders tied to this event.',
      'Set Status to Published and save so it appears on the public Pop-Up Events page and in Ask Kate.',
      'Check the RSVP list inside the tab to monitor expected headcount.',
    ],
    tips: [
      'After an event finishes, switch its status to Draft or Completed so your Events page stays focused on upcoming dates.',
    ],
    quickPrompts: [
      'How do I add a new gym pop-up event with preorders?',
      'How do I see who RSVPed to an upcoming pop-up?',
      'How do I hide a past event from the public page?',
    ],
    publicPreviewRoute: { label: 'Preview Events Page', route: 'events' },
  },
  inquiries: {
    tab: 'inquiries',
    label: 'Catering',
    summary:
      'Review catering inquiries, enter quoted total and deposit amounts, write customer-visible proposal summaries, send email drafts, record Square/Venmo payments, print proposals, and save private staff notes.',
    keywords: [
      'catering',
      'inquiry',
      'inquiries',
      'quote',
      'proposal',
      'deposit',
      'event quote',
      'print proposal',
    ],
    steps: [
      'Expand any catering inquiry to view event date, guest count, dietary requests, and contact info.',
      'Enter the Quoted Amount and Deposit Amount in dollars, write a clear Proposal Summary (this section is visible to signed-in customers in their Account), and update Inquiry Status (New → Reviewed → Contacted → Archived).',
      'Keep private internal comments in the Private Staff Note box — those are stored in admin-only /staffNotes and never shown to customers.',
      'Click Save Proposal, then use Email Proposal Draft or Print Proposal to share the quote.',
      'Once you verify receipt in Square or Venmo, update Payment Status to Deposit Paid, Paid (Square), or Paid (Venmo).',
    ],
    tips: [
      'Deposit Paid and Paid (Square/Venmo) amounts automatically feed into the Catering Revenue card in Insights.',
    ],
    quickPrompts: [
      'How do I build and send a catering quote and proposal?',
      'What parts of a catering proposal can the customer see?',
      'How do I record a catering deposit or final payment?',
    ],
    publicPreviewRoute: { label: 'Preview Catering Page', route: 'catering' },
  },
  rewards: {
    tab: 'rewards',
    label: 'Rewards & Gifts',
    summary:
      'Manually award or redeem customer loyalty points with a visible reason, and manage digital gift card requests, code generation, Square/Venmo payment verification, and remaining balances.',
    keywords: [
      'reward',
      'rewards',
      'loyalty',
      'points',
      'gift',
      'gift card',
      'gift cards',
      'balance',
      'redeem',
      'code',
    ],
    steps: [
      'To adjust loyalty points manually, select a registered customer, enter a positive (bonus) or negative (redemption) points amount, add a clear customer-visible reason, and submit.',
      'For Gift Card requests, verify the exact payment amount in your Square or Venmo dashboard first.',
      'Click Generate Code (or enter a custom code), confirm the starting balance, set Payment Status to Paid (Square) or Paid (Venmo), and set Card Status to Active.',
      'When a customer redeems part or all of a gift card, update the Remaining Balance and change status to Redeemed once balance reaches $0.00.',
    ],
    tips: [
      'For regular food orders, prefer the Award Points button inside the Orders tab so the atomic lock prevents awarding points twice for the same order.',
    ],
    quickPrompts: [
      'How do I activate a requested Gift Card after payment?',
      'How do I deduct a redeemed Gift Card balance?',
      'How do I manually add or redeem loyalty points for a customer?',
    ],
    publicPreviewRoute: { label: 'Preview Gift Cards Page', route: 'gift-cards' },
  },
  customers: {
    tab: 'customers',
    label: 'Customers',
    summary:
      'Directory of registered Simply Kate’s accounts showing contact details, notification opt-in preferences, dietary preferences, and order/reward context.',
    keywords: [
      'customer',
      'customers',
      'user',
      'users',
      'directory',
      'profile',
      'dietary',
      'account',
    ],
    steps: [
      'Browse or search registered customer profiles to check preferred contact methods and dietary notes.',
      'Verify whether a customer opted into SMS or Email alerts before adding them to manual outreach.',
      'Use this tab alongside Orders and Rewards & Gifts when supporting a repeat customer.',
    ],
    tips: [
      'Guest checkout orders without a signed-in account do not automatically create a registered profile in Customers.',
    ],
    quickPrompts: [
      'What information can I check in the Customers tab?',
      'Why is a customer who ordered not listed under Customers?',
    ],
  },
  business: {
    tab: 'business',
    label: 'Business',
    summary:
      'Edit public brand info including Business Name, Tagline, Public Email, Phone, Service Area, Instagram/Social URLs, Operating Hours, Pickup/Policy notes, and Square/Venmo payment links.',
    keywords: [
      'business',
      'contact',
      'hours',
      'phone',
      'email',
      'instagram',
      'social',
      'policy',
      'policies',
      'pickup',
      'venmo link',
      'square link',
      'about',
      'story',
    ],
    steps: [
      'Update any public field: Business Name, Tagline, Contact Email, Contact Phone, Service Area, Instagram Handle/URL, Operating Hours, or Policies Note.',
      'Review payment link fields (Square payment link and Venmo URL) so customers always receive the right checkout links.',
      'Click "Save Business Info" in the top-right corner to publish updates across Home, Footer, About, Checkout, and Ask Kate immediately.',
    ],
    tips: [
      'Leave unverified fields blank rather than typing placeholder text — the storefront hides blank optional fields cleanly.',
    ],
    quickPrompts: [
      'How do I update business hours, phone, or pickup instructions?',
      'Where do I update my Square or Venmo payment links?',
      'How do I edit my About story and Instagram handle?',
    ],
    publicPreviewRoute: { label: 'Preview About Page', route: 'about' },
  },
  media: {
    tab: 'media',
    label: 'Photos',
    summary:
      'Upload 1–10 photos directly from phone or computer with automatic compression, add MP4 video URLs, curate the public Gallery, assign homepage/section slots, delete any uploaded or built-in photo/video, and restore removed built-in media.',
    keywords: [
      'photo',
      'photos',
      'media',
      'gallery',
      'upload',
      'image',
      'images',
      'video',
      'delete photo',
      'remove photo',
      'restore',
      'hero',
      'slot',
      'flyer',
    ],
    steps: [
      'To upload photos from your phone or computer, open the Photos tab, tap or drag 1–10 images into the Upload Photos dropzone, enter an optional Title, Category, Caption, and keep "Show in Public Gallery" checked, then click Upload.',
      'Photos are automatically resized and optimized so they load fast and save smoothly to Firestore.',
      'To add a video or external image URL, switch to the "Add by URL / Video" panel, paste an HTTPS image or .mp4 URL, set Media Type, and save.',
      'On any media card, toggle In Gallery (visible on public Gallery page), Featured, assign a Storefront Slot (Hero, Featured Dishes, Catering, Pop-Up, or Menu Flyer), or click Delete to remove any uploaded OR built-in photo/video.',
      'If you ever delete a built-in photo by mistake, open the "Removed Built-In Media" panel at the bottom and click Restore.',
    ],
    tips: [
      'Use "View Public Gallery" in the Photos tab header to immediately verify how your changes look to customers.',
    ],
    quickPrompts: [
      'How do I upload photos from my phone to the public Gallery?',
      'How do I delete an existing or built-in photo?',
      'How do I change the Hero or Menu Flyer photo?',
      'Can I restore a built-in photo after deleting it?',
    ],
    publicPreviewRoute: { label: 'Open Public Gallery', route: 'gallery' },
  },
  settings: {
    tab: 'settings',
    label: 'Settings',
    summary:
      'Master switches to Open/Pause Online Ordering, Enable/Hide customer Ask Kate, view Square link readiness, verify authorized admin accounts, check installed PWA version, and trigger app updates.',
    keywords: [
      'setting',
      'settings',
      'pause ordering',
      'ordering open',
      'ask kate',
      'pwa',
      'update',
      'version',
      'admin account',
      'authorized',
      'install',
    ],
    steps: [
      'Click "Ordering Open (Pause)" / "Ordering Paused (Open)" to immediately pause or reopen online order requests across the storefront.',
      'Click "Ask Kate Live (Hide)" / "Ask Kate Hidden (Enable)" to control whether customers see the floating Ask Kate helper.',
      'Verify Square Payment Link status and review the Authorized Administrators list (simplykatesllc@gmail.com and mynewline2025s@gmail.com).',
      'Use Check for App Update to verify you are running the latest installed PWA version and app icon.',
    ],
    tips: [
      'Pausing Online Ordering still lets customers browse your Weekly Menu, Events, Gallery, and submit Catering inquiries.',
    ],
    quickPrompts: [
      'How do I pause online ordering when I sell out for the week?',
      'How do I hide or enable the customer Ask Kate assistant?',
      'Who has administrator access to this dashboard?',
      'How do I make sure my installed app has the latest update?',
    ],
  },
};

export const ADMIN_PLAYBOOKS: AdminTopicPlaybook[] = [
  {
    id: 'payment-reconciliation',
    title: 'Verify Square or Venmo Payment & Approve an Order',
    tab: 'orders',
    keywords: [
      'square',
      'venmo',
      'reconcile',
      'verify payment',
      'mark paid',
      'unpaid',
      'cash',
      'pickup payment',
      'confirm order',
      'screenshot',
    ],
    steps: [
      'Open the Orders tab and locate the pending order by Order Number.',
      'Open your Square or Venmo merchant app/dashboard separately — never trust a screenshot or checkout link click alone.',
      'Confirm the payment has settled for the EXACT order total and references the matching Order Number.',
      'Back in Orders, change Payment Status to Paid (Square) or Paid (Venmo) and set Order Status to Confirmed (or Preparing).',
      'Approve the confirmation prompt verifying the amount and provider. The order will now flow into your Prep Sheet automatically.',
    ],
    notes: [
      'Simply Kate’s accepts Square and Venmo only (due immediately — no cash or pay-at-pickup).',
      'The app intentionally blocks moving an unpaid priced order to Confirmed/Preparing/Ready/Completed until payment is verified.',
    ],
  },
  {
    id: 'upload-gallery-photos',
    title: 'Upload, Organize, or Delete Gallery & Storefront Photos',
    tab: 'media',
    keywords: [
      'upload',
      'photo',
      'photos',
      'gallery',
      'delete photo',
      'remove photo',
      'picture',
      'video',
      'hero photo',
      'flyer',
      'restore photo',
    ],
    steps: [
      'Open the Photos tab in the Admin Dashboard.',
      'To upload from your phone or computer: tap or drag 1–10 images into the Upload Photos area, add an optional Title/Category/Caption, make sure "Show in Public Gallery" is checked, and click Upload.',
      'To assign a photo to a homepage or section slot (Hero, Featured, Catering, Pop-Up, Menu Flyer), use the slot selector on that photo card.',
      'To remove ANY photo or video (including built-in ones), click Delete on its card and confirm.',
      'If you deleted a built-in photo and want it back, scroll to "Removed Built-In Media" at the bottom of Photos and click Restore.',
    ],
    publicPreviewRoute: { label: 'View Public Gallery', route: 'gallery' },
  },
  {
    id: 'daily-opening-checklist',
    title: 'Daily Admin Opening & Kitchen Prep Checklist',
    tab: 'overview',
    keywords: [
      'daily',
      'checklist',
      'routine',
      'morning',
      'workflow',
      'start my day',
      'getting started',
    ],
    steps: [
      'Start on Overview: scan Open Orders, Pending Reviews, Open Catering Inquiries, and check if any Legacy Staff Notes need migration.',
      'Open Orders: verify any new Square or Venmo payments in your merchant dashboard and move verified orders to Confirmed or Preparing.',
      'Open Prep Sheet: review exact dish totals across confirmed paid orders and filter by Pop-Up Event if prepping for an event.',
      'Open Menu (if selling fast): switch low dishes to Limited or Sold Out, or pause ordering under Settings once capacity is full.',
      'Open Alerts & SMS: post a quick storefront banner or broadcast update if pickup times change or a new menu drops.',
    ],
  },
  {
    id: 'legacy-staff-notes',
    title: 'Private Staff Notes & Migrating Legacy Notes',
    tab: 'overview',
    keywords: [
      'staff note',
      'staff notes',
      'private note',
      'migrate',
      'legacy',
      'vault',
      'privacy',
    ],
    steps: [
      'Private Staff Notes are stored in the admin-only /staffNotes Firestore collection — customers can never read them.',
      'If Overview shows a Legacy Staff Notes banner, click "Migrate Legacy Staff Notes" once to move older notes into the private vault and strip them from customer-readable order/inquiry/gift-card documents.',
      'Going forward, always write internal notes in the "Private Staff Note" field inside Orders, Catering, or Rewards & Gifts — never inside customer-visible Proposal Summary or order notes.',
    ],
  },
  {
    id: 'bookkeeping-csv-export',
    title: 'Export Complete Revenue & Bookkeeping CSV',
    tab: 'insights',
    keywords: [
      'csv',
      'export',
      'bookkeeping',
      'accounting',
      'taxes',
      'revenue',
      'truncated',
      'load more',
    ],
    steps: [
      'Open the Insights tab.',
      'Check the Data Coverage strip at the top. If Orders or Gift Cards shows "Truncated", click "Load More" until full coverage is loaded.',
      'Verify the separated revenue totals: Paid Orders, Paid Gift Card Sales, and Paid Catering (Deposits + Paid Full).',
      'Click Export Bookkeeping CSV to save the spreadsheet to your device.',
    ],
  },
  {
    id: 'pause-ordering-sold-out',
    title: 'Pause Online Ordering or Mark Dishes Sold Out',
    tab: 'settings',
    keywords: [
      'pause',
      'close ordering',
      'stop orders',
      'sold out',
      'capacity',
      'turn off ordering',
    ],
    steps: [
      'To stop ALL new orders temporarily (e.g., weekly capacity reached): go to Settings and click "Ordering Open (Pause)".',
      'To mark just one or two dishes unavailable while keeping ordering open: go to Menu, edit the dish, change Availability to Sold Out, and Save.',
      'Optionally post a banner in Alerts & SMS letting customers know when the next weekly menu opens.',
    ],
  },
];

export interface BuildOperationalSnapshotInput {
  activeTab: AdminTabKey;
  siteConfig: SiteConfig;
  menuItems: MenuItem[];
  mealPrepPlans: MealPrepPlan[];
  events: PopupEvent[];
  orders: CustomerOrder[];
  inquiries: CateringInquiry[];
  subscriptions: MealPrepSubscription[];
  giftCards: GiftCard[];
  announcements: Announcement[];
  promoCodes: PromoCode[];
  reviews: CustomerReview[];
  customers: UserProfile[];
  mediaAssets: MediaAsset[];
  legacyAdminNotesCount: number;
  adminHealth: Record<AdminCollectionKey, AdminCollectionHealth>;
}

export function buildAdminOperationalSnapshot(
  input: BuildOperationalSnapshotInput
): AdminOperationalSnapshot {
  const {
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
    legacyAdminNotesCount,
    adminHealth,
  } = input;

  const publishedMenuCount = menuItems.filter((m) => m.status === 'published').length;
  const draftMenuCount = menuItems.filter((m) => m.status !== 'published').length;
  const publishedPlansCount = mealPrepPlans.filter((p) => p.status === 'published').length;
  const activeOrRequestedSubsCount = subscriptions.filter(
    (s) => s.status === 'active' || s.status === 'requested'
  ).length;
  const publishedEventsCount = events.filter((e) => e.status === 'published').length;

  const openOrders = orders.filter(
    (o) =>
      o.status === 'pending' ||
      o.status === 'confirmed' ||
      o.status === 'preparing' ||
      o.status === 'ready'
  );
  const unpaidActiveOrdersCount = openOrders.filter(
    (o) => o.paymentStatus === 'unpaid'
  ).length;
  const paidActiveOrdersCount = openOrders.filter((o) =>
    o.paymentStatus.startsWith('paid_')
  ).length;

  const prepQueueDishesCount = orders
    .filter(
      (o) =>
        (o.paymentStatus.startsWith('paid_') ||
          (o.paymentStatus === 'unpaid' &&
            o.subtotalCents === 0 &&
            !o.hasUnpricedItems &&
            !!o.promoId)) &&
        (o.status === 'confirmed' || o.status === 'preparing')
    )
    .reduce(
      (sum, o) => sum + o.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
      0
    );

  const openCateringInquiriesCount = inquiries.filter(
    (i) => i.status === 'new' || i.status === 'reviewed'
  ).length;
  const pendingReviewsCount = reviews.filter((r) => r.status === 'pending').length;
  const activePromosCount = promoCodes.filter((p) => p.active).length;
  const liveAlertsCount = announcements.filter((a) => a.status === 'published').length;
  const requestedGiftCardsCount = giftCards.filter(
    (g) => g.status === 'requested'
  ).length;
  const activeGiftCardsCount = giftCards.filter((g) => g.status === 'active').length;

  const paidOrderRevenueCents = orders
    .filter((o) => o.status !== 'cancelled' && o.paymentStatus.startsWith('paid_'))
    .reduce((sum, o) => sum + (o.subtotalCents || 0), 0);
  const paidGiftCardSalesCents = giftCards
    .filter((g) => g.paymentStatus.startsWith('paid_'))
    .reduce((sum, g) => sum + (g.amountCents || 0), 0);
  const paidCateringCents = inquiries.reduce((sum, inq) => {
    if (inq.paymentStatus === 'deposit_paid') {
      return sum + (inq.depositAmountCents || 0);
    }
    if (inq.paymentStatus && inq.paymentStatus.startsWith('paid_')) {
      return sum + (inq.quotedAmountCents || 0);
    }
    return sum;
  }, 0);

  const healthEntries = Object.entries(adminHealth) as Array<
    [AdminCollectionKey, AdminCollectionHealth]
  >;
  const erroredCollections = healthEntries
    .filter(([, h]) => Boolean(h.error))
    .map(([k]) => k);
  const truncatedCollections = healthEntries
    .filter(([, h]) => h.truncated)
    .map(([k]) => k);

  return {
    generatedAt: new Date().toISOString(),
    activeTab,
    orderingEnabled: Boolean(siteConfig.orderingEnabled),
    askKateEnabled: Boolean(siteConfig.askKateEnabled),
    hasSquareLink: Boolean(siteConfig.stripePaymentLinkUrl?.trim()),
    hasVenmoLink: Boolean(siteConfig.venmoUrl?.trim()),
    hasContactEmail: Boolean(siteConfig.contactEmail?.trim()),
    hasContactPhone: Boolean(siteConfig.contactPhone?.trim()),
    publishedMenuCount,
    draftMenuCount,
    totalMenuCount: menuItems.length,
    publishedPlansCount,
    activeOrRequestedSubsCount,
    publishedEventsCount,
    openOrdersCount: openOrders.length,
    unpaidActiveOrdersCount,
    paidActiveOrdersCount,
    prepQueueDishesCount,
    openCateringInquiriesCount,
    pendingReviewsCount,
    activePromosCount,
    liveAlertsCount,
    requestedGiftCardsCount,
    activeGiftCardsCount,
    customersCount: customers.length,
    uploadedMediaCount: mediaAssets.length,
    legacyStaffNotesCount: legacyAdminNotesCount,
    erroredCollections,
    truncatedCollections,
    paidOrderRevenueLabel: formatCurrencyCents(paidOrderRevenueCents),
    paidGiftCardRevenueLabel: formatCurrencyCents(paidGiftCardSalesCents),
    paidCateringRevenueLabel: formatCurrencyCents(paidCateringCents),
  };
}

export function getQuickPromptsForTab(tab: AdminTabKey): string[] {
  return ADMIN_TAB_GUIDES[tab]?.quickPrompts ?? ADMIN_TAB_GUIDES.overview.quickPrompts;
}

/**
 * Finds the most relevant Admin tab for a question so we can offer a one-click jump action
 * alongside both Cloudflare Workers AI answers and local playbook answers.
 */
export function detectBestTabForQuestion(
  question: string,
  activeTab: AdminTabKey
): { tab: AdminTabKey; label: string; route?: { label: string; route: RoutePath } } | null {
  const q = question.toLowerCase();

  let bestScore = 0;
  let bestTab: AdminTabKey | null = null;

  for (const guide of Object.values(ADMIN_TAB_GUIDES)) {
    let score = 0;
    for (const kw of guide.keywords) {
      if (q.includes(kw)) {
        score += kw.includes(' ') ? 4 : 2;
      }
    }
    if (q.includes(guide.label.toLowerCase())) {
      score += 5;
    }
    if (score > bestScore) {
      bestScore = score;
      bestTab = guide.tab;
    }
  }

  if (!bestTab || bestScore < 2) {
    return null;
  }

  const guide = ADMIN_TAB_GUIDES[bestTab];
  if (bestTab === activeTab) {
    return guide.publicPreviewRoute
      ? { tab: bestTab, label: guide.label, route: guide.publicPreviewRoute }
      : null;
  }

  return {
    tab: bestTab,
    label: guide.label,
    route: guide.publicPreviewRoute,
  };
}

/**
 * Formats a clean, structured live status briefing from non-PII counts.
 */
function buildLiveStatusAnswer(snapshot: AdminOperationalSnapshot): {
  answer: string;
  suggestedTab?: { label: string; tab: AdminTabKey };
} {
  const actionItems: string[] = [];
  let priorityTab: AdminTabKey = 'overview';

  if (snapshot.unpaidActiveOrdersCount > 0) {
    actionItems.push(
      `1. Orders to verify: ${snapshot.unpaidActiveOrdersCount} open unpaid order(s) waiting for Square/Venmo verification (${snapshot.paidActiveOrdersCount} paid open orders, ${snapshot.prepQueueDishesCount} dishes queued in Prep Sheet).`
    );
    priorityTab = 'orders';
  } else if (snapshot.prepQueueDishesCount > 0) {
    actionItems.push(
      `1. Kitchen Prep: ${snapshot.prepQueueDishesCount} paid dish(es) currently queued across active orders.`
    );
    priorityTab = 'prep';
  }

  if (snapshot.openCateringInquiriesCount > 0) {
    actionItems.push(
      `${actionItems.length + 1}. Catering Inquiries: ${snapshot.openCateringInquiriesCount} open inquiry(ies) needing review or a quote.`
    );
    if (priorityTab === 'overview') priorityTab = 'inquiries';
  }

  if (snapshot.requestedGiftCardsCount > 0) {
    actionItems.push(
      `${actionItems.length + 1}. Gift Cards: ${snapshot.requestedGiftCardsCount} gift card request(s) waiting for Square/Venmo verification and activation.`
    );
    if (priorityTab === 'overview') priorityTab = 'rewards';
  }

  if (snapshot.pendingReviewsCount > 0) {
    actionItems.push(
      `${actionItems.length + 1}. Pending Reviews: ${snapshot.pendingReviewsCount} customer review(s) awaiting approval in Promos & Reviews.`
    );
    if (priorityTab === 'overview') priorityTab = 'promos';
  }

  if (snapshot.legacyStaffNotesCount > 0) {
    actionItems.push(
      `${actionItems.length + 1}. Privacy Cleanup: ${snapshot.legacyStaffNotesCount} legacy staff note(s) ready to migrate into the private vault from Overview.`
    );
  }

  if (snapshot.truncatedCollections.length > 0) {
    actionItems.push(
      `${actionItems.length + 1}. Data Coverage: ${snapshot.truncatedCollections.join(', ')} reached initial page size — click Load More in Orders/Gift Cards/Insights before exporting accounting totals.`
    );
  }

  if (snapshot.erroredCollections.length > 0) {
    actionItems.push(
      `${actionItems.length + 1}. Collection Health: ${snapshot.erroredCollections.join(', ')} reported a read warning — click Refresh Data in the top bar.`
    );
  }

  const setupLines = [
    `• Storefront ordering: ${snapshot.orderingEnabled ? 'Open' : 'Paused'} | Ask Kate: ${snapshot.askKateEnabled ? 'Live' : 'Hidden'}`,
    `• Payment links: Square ${snapshot.hasSquareLink ? 'configured' : 'not set'} | Venmo ${snapshot.hasVenmoLink ? 'configured' : 'not set'}`,
    `• Catalog: ${snapshot.publishedMenuCount} published dishes (${snapshot.draftMenuCount} draft), ${snapshot.publishedPlansCount} published plans, ${snapshot.publishedEventsCount} published events, ${snapshot.uploadedMediaCount} custom gallery uploads`,
    `• Collected revenue (loaded): Orders ${snapshot.paidOrderRevenueLabel} · Gift Cards ${snapshot.paidGiftCardRevenueLabel} · Catering ${snapshot.paidCateringRevenueLabel}`,
  ];

  const header =
    actionItems.length > 0
      ? `Here is what needs your attention right now:\n\n${actionItems.join('\n')}`
      : 'Everything looks caught up right now — no urgent unpaid orders, pending reviews, or open catering inquiries.';

  return {
    answer: `${header}\n\nCurrent Storefront Snapshot:\n${setupLines.join('\n')}`,
    suggestedTab:
      priorityTab !== snapshot.activeTab
        ? { label: `Open ${ADMIN_TAB_LABELS[priorityTab]}`, tab: priorityTab }
        : undefined,
  };
}

/**
 * Intelligent, zero-quota local Admin Playbook Engine.
 * Works instantly offline, in local dev, or if the Cloudflare Worker has not been redeployed yet.
 */
export function answerAdminQuestionLocally(
  question: string,
  activeTab: AdminTabKey,
  snapshot: AdminOperationalSnapshot
): {
  answer: string;
  suggestedTab?: { label: string; tab: AdminTabKey };
  suggestedRoute?: { label: string; route: RoutePath };
} {
  const q = question.trim().toLowerCase();

  // 1. Live dashboard attention / status check
  if (
    /what needs|attention|right now|current status|my status|how many|summary|overview status|pending right now|anything urgent/.test(
      q
    )
  ) {
    return buildLiveStatusAnswer(snapshot);
  }

  // 2. All tabs / tour / what can I do
  if (
    /all tabs|every tab|what tools|what can i do|full tour|list.*tabs|all features|how does.*dashboard work/.test(
      q
    )
  ) {
    const lines = Object.values(ADMIN_TAB_GUIDES).map(
      (g, idx) => `${idx + 1}. ${g.label}: ${g.summary}`
    );
    return {
      answer: `Here is your complete map of all 15 Simply Kate's Admin Dashboard tabs:\n\n${lines.join(
        '\n'
      )}\n\nAsk me for step-by-step instructions on any tab (for example, "How do I verify a Square payment?" or "How do I upload photos to the Gallery?").`,
    };
  }

  // 3. Score specific playbooks first for razor-sharp task walkthroughs
  let bestPlaybook: AdminTopicPlaybook | null = null;
  let bestPlaybookScore = 0;

  for (const pb of ADMIN_PLAYBOOKS) {
    let score = 0;
    for (const kw of pb.keywords) {
      if (q.includes(kw)) {
        score += kw.includes(' ') ? 5 : 2;
      }
    }
    if (pb.tab === activeTab && score > 0) score += 1;
    if (score > bestPlaybookScore) {
      bestPlaybookScore = score;
      bestPlaybook = pb;
    }
  }

  // 4. Score all 15 tab guides
  let bestGuide: AdminTabGuide = ADMIN_TAB_GUIDES[activeTab];
  let bestGuideScore = 0;

  for (const guide of Object.values(ADMIN_TAB_GUIDES)) {
    let score = 0;
    for (const kw of guide.keywords) {
      if (q.includes(kw)) {
        score += kw.includes(' ') ? 4 : 2;
      }
    }
    if (q.includes(guide.label.toLowerCase())) {
      score += 5;
    }
    if (score > bestGuideScore) {
      bestGuideScore = score;
      bestGuide = guide;
    }
  }

  // Specific high-frequency troubleshooting checks
  if (/why.*not showing|missing.*menu|menu.*not appear|draft/.test(q)) {
    const extra =
      snapshot.draftMenuCount > 0
        ? `Right now you have ${snapshot.draftMenuCount} menu item(s) in Draft and ${snapshot.publishedMenuCount} Published.`
        : `Right now all ${snapshot.publishedMenuCount} menu item(s) are Published.`;
    return {
      answer: `Why a menu item might not appear publicly:\n\n1. Open the Menu tab and check the item's Status — only Published items appear on Weekly Menu (Draft items stay hidden).\n2. Check if the item is marked Sold Out (it still shows as Sold Out unless moved to Draft).\n3. Click Save after changing Status, then tap Refresh Data if needed.\n\nLive check: ${extra}`,
      suggestedTab:
        activeTab !== 'menu' ? { label: 'Open Menu Tab', tab: 'menu' } : undefined,
      suggestedRoute: { label: 'Preview Weekly Menu', route: 'menu' },
    };
  }

  if (/missing.*prep|not.*prep sheet|why.*prep/.test(q)) {
    return {
      answer: `Why an order might be missing from the Prep Sheet:\n\n1. Only verified Paid orders (Paid Square, Paid Venmo, or $0 promo-covered orders) appear on the Prep Sheet.\n2. Order Status must be Confirmed or Preparing (toggle "Include Ready orders" if it is already marked Ready).\n3. Check your Type Filter (Pickup vs. Pop-Up Preorder) and Event Filter at the top of Prep Sheet.\n\nLive check: You currently have ${snapshot.unpaidActiveOrdersCount} open unpaid order(s) and ${snapshot.prepQueueDishesCount} dish(es) queued in Prep Sheet.`,
      suggestedTab:
        activeTab !== 'orders' ? { label: 'Open Orders Tab', tab: 'orders' } : undefined,
    };
  }

  if (/why.*move|cannot confirm|block.*status|verify payment before/.test(q)) {
    return {
      answer: `Why the Orders tab blocks moving an order to Confirmed or Preparing:\n\n1. Simply Kate's requires payment verification before any priced order enters the kitchen.\n2. Verify the exact total and Order Number inside your Square or Venmo dashboard first.\n3. Change Payment Status from Unpaid to Paid (Square) or Paid (Venmo) at the same time you change Order Status to Confirmed or Preparing.\n4. Confirm the verification popup to save.`,
      suggestedTab:
        activeTab !== 'orders' ? { label: 'Open Orders Tab', tab: 'orders' } : undefined,
    };
  }

  if (/loyalty|award points|double.*point|double-credit/.test(q)) {
    return {
      answer: `How to award Loyalty Points safely (with duplicate protection):\n\n1. Open the Orders tab and find a Paid, non-cancelled order placed by a signed-in customer.\n2. Enter the points amount (1–5,000) and click Award Points.\n3. The app uses an atomic lock in /rewardAwards/{orderId} so points can only be awarded ONCE per order.\n4. For manual bonuses or redemptions outside an order, go to Rewards & Gifts → Adjust Customer Points and enter a customer-visible reason.`,
      suggestedTab:
        activeTab !== 'rewards'
          ? { label: 'Open Rewards & Gifts', tab: 'rewards' }
          : undefined,
    };
  }

  // Prefer playbook if strong match
  if (bestPlaybook && bestPlaybookScore >= 4 && bestPlaybookScore >= bestGuideScore) {
    const numbered = bestPlaybook.steps
      .map((step, i) => `${i + 1}. ${step}`)
      .join('\n');
    const noteBlock = bestPlaybook.notes?.length
      ? `\n\nImportant notes:\n${bestPlaybook.notes.map((n) => `• ${n}`).join('\n')}`
      : '';
    return {
      answer: `${bestPlaybook.title}\n\n${numbered}${noteBlock}`,
      suggestedTab:
        bestPlaybook.tab !== activeTab
          ? {
              label: `Open ${ADMIN_TAB_LABELS[bestPlaybook.tab]}`,
              tab: bestPlaybook.tab,
            }
          : undefined,
      suggestedRoute: bestPlaybook.publicPreviewRoute,
    };
  }

  // Otherwise answer with the matched tab guide (or active tab if general "help me with this tab")
  const targetGuide = bestGuideScore >= 2 ? bestGuide : ADMIN_TAB_GUIDES[activeTab];
  const numberedSteps = targetGuide.steps
    .map((step, i) => `${i + 1}. ${step}`)
    .join('\n');
  const tipsBlock = targetGuide.tips.length
    ? `\n\nPro tips:\n${targetGuide.tips.map((t) => `• ${t}`).join('\n')}`
    : '';

  return {
    answer: `How to use the ${targetGuide.label} tab\n\n${targetGuide.summary}\n\nStep-by-step:\n${numberedSteps}${tipsBlock}`,
    suggestedTab:
      targetGuide.tab !== activeTab
        ? {
            label: `Open ${targetGuide.label}`,
            tab: targetGuide.tab,
          }
        : undefined,
    suggestedRoute: targetGuide.publicPreviewRoute,
  };
}
