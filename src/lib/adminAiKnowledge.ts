import type { AdminTabKey } from '../components/admin/AdminOverviewTab';
import type {
  AdminCollectionHealth,
  AdminCollectionKey,
  Announcement,
  CateringInquiry,
  CustomerOrder,
  CustomerReview,
  GiftCard,
  GymMembership,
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
  pendingGymMembershipsCount: number;
  approvedGymMembershipsCount: number;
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
  notifications: 'Notifications',
  messages: 'Messages',
  orders: 'Orders',
  prep: 'Prep Sheet',
  alerts: 'Alerts & SMS',
  marketing: 'Marketing Center',
  promos: 'Promos & Reviews',
  affiliates: 'Gym Partners',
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
      'Review the top command tiles and gauges to see open orders, dishes queued for prep, collected cashflow, and your live Action Queue.',
      'Click any summary tile or tab button to jump straight to that tool (the page automatically scrolls back to the top).',
      'Check the Data Coverage & Collection Health strip for any truncated collections or read warnings.',
      'If the Private Staff Notes Vault banner shows legacy notes, click "Migrate Legacy Staff Notes" to move old notes into the admin-only /staffNotes collection.',
    ],
    tips: [
      'Use Refresh Data in the top-right header anytime you want to pull the latest Firestore records.',
      'Click the Action Queue tile in the top banner to open your prioritized Admin Notification Center.',
    ],
    quickPrompts: [
      'What needs my attention right now?',
      'Walk me through my daily opening checklist',
      'How do I migrate legacy staff notes safely?',
      'Tour all 18 Admin tabs',
    ],
  },
  notifications: {
    tab: 'notifications',
    label: 'Notifications',
    summary:
      'Prioritized Admin Notification Center aggregating unpaid open orders, ready pickups, low-stock and sold-out dishes, weekly cutoff warnings, new catering inquiries, pending reviews, requested gift cards/subscriptions, and collection health alerts with 1-click tab jumps.',
    keywords: [
      'notification',
      'notifications',
      'notification center',
      'inbox',
      'urgent',
      'triage',
      'unreviewed',
      'reviewed',
      'bell',
    ],
    steps: [
      'Open the Notifications tab (or tap the Action Queue tile in the top banner) to see every live operational alert sorted by urgency.',
      'Filter by All Active, Urgent, Orders & Prep, Stock & Cycle, Catering & Gifts, Reviews, or System Health.',
      'Click the dark action button on any card (like Open Orders, Manage Stock, or Open Catering) to jump straight to that tab at the top of the page.',
      'Click Reviewed to clear an item you have handled, or toggle Show Reviewed to audit earlier alerts. Click Broadcast Customer Alert to jump to Alerts & SMS.',
    ],
    tips: [
      'Customers also have their own Notification Center (bell icon in the top bar) showing live pickup reminders, order updates, catering proposals, gift cards, and published announcements.',
    ],
    quickPrompts: [
      'How does the Admin Notification Center work?',
      'What do customers see in their Notification Center?',
      'How do I broadcast an announcement to customers?',
    ],
    publicPreviewRoute: { label: 'Preview Customer Notifications', route: 'notifications' },
  },
  messages: {
    tab: 'messages',
    label: 'Messages',
    summary:
      'Private Direct Messaging inbox for Admin-to-Admin team chats (strictly hidden from customers) and 1-on-1 private text threads with registered customers, complete with profile photos, emoji picker, message reactions, and Inbox Refresh.',
    keywords: [
      'messages',
      'dm',
      'direct message',
      'chat',
      'text',
      'inbox',
      'team chat',
      'customer message',
      'emoji',
      'reaction',
      'refresh inbox',
    ],
    steps: [
      'Open the Messages tab to see all Admin Team threads and private Customer conversations with live unread badges.',
      'Use the All / Admin Team / Customers filter pills or search bar to find a thread, or click Kitchen Admin Team for private staff-only chat.',
      'Click New Message to start a private 1-on-1 text thread with a fellow admin or any registered customer.',
      'Use the emoji button in the composer to insert emojis, tap the smile-plus icon next to any bubble to add/toggle reactions, and click Refresh Inbox anytime to pull fresh threads and messages directly from Firestore.',
    ],
    tips: [
      'Admin Team threads are strictly protected by Firestore rules so customers can never see or access them.',
      'Signed-in customers can message Kate & the team from the Bell icon (Notifications -> Direct Messages).',
    ],
    quickPrompts: [
      'How do I message another admin privately?',
      'How do I start a private text thread with a customer?',
      'Where do customers see my DM replies?',
    ],
    publicPreviewRoute: { label: 'Preview Customer Messages', route: 'notifications' },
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
      'Live kitchen production command center with dish quantity tallies, pickup-date filtering (Today / All Dates / custom date), Dispatch Fulfillment Checklist (Handed Off / Missed / Late + 4-column Portion Labels), and Grocery & Recipe Costing.',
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
      'dispatch',
      'handoff',
      'handed off',
      'label',
      'labels',
      'portion label',
      'grocery',
      'recipe',
      'food cost',
      'ingredient cost',
    ],
    steps: [
      'Use the Pickup Date bar (Today, All dates, or a specific date), Order Type filter (Pickup vs. Pop-Up Preorder), and Event filter to isolate the exact batch you are cooking.',
      'Toggle "Include Ready orders" when you want already-packed orders included in totals, then use Copy Prep Summary, Download CSV, or Print Kitchen Sheet.',
      'Scroll to Dispatch & Pickup Fulfillment to check orders off as Handed Off, mark Missed/Late pickups, or print 4-column Portion Labels with dish names and allergen warnings.',
      'Open the Grocery & Recipe Costing section to attach ingredient recipes and unit costs to dishes, auto-build your kitchen grocery list for active orders, and track dish food-cost margins.',
    ],
    tips: [
      'Unpaid orders are excluded automatically so you never cook food before Square or Venmo payment is verified.',
      'You can also ask Admin AI "Grocery list" or "Best sellers this week" for an instant private on-device report.',
    ],
    quickPrompts: [
      'How do I use the Dispatch checklist and print portion labels?',
      'How does Grocery & Recipe Costing calculate food costs?',
      'Why is a customer order missing from the Prep Sheet?',
      'How do I filter the Prep Sheet for today or one pop-up?',
    ],
  },
  marketing: {tab:'marketing',label:'Marketing Center',summary:'Plan and measure opted-in customer push campaigns.',keywords:['push','marketing','campaign'],steps:['Choose Create Campaign and review a preview.','Test on your own device before confirming.'],tips:['Keep Marketing Center open for scheduled sends.'],quickPrompts:['How do I test a push?'],publicPreviewRoute:{label:'Weekly Menu',route:'menu'}},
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
  affiliates: {
    tab: 'affiliates',
    label: 'Gym Partners',
    summary:
      'Manage private, non-public discount codes for our 4 official South Jersey partner gyms — Club Sweat (West Deptford), GFiT Cherry Hill (women-owned HIIT gym, Est. 2018), Laughing Buddha (hot yoga & fitness oasis across Mount Laurel, West Deptford, and Washington Township), and The Firm (private gym & training at 230 N Maple Ave Suite G5, Marlton, NJ 08053) — and approve or deny member verification requests submitted under Account → Memberships.',
    keywords: [
      'affiliate',
      'affiliates',
      'gym',
      'gyms',
      'partner',
      'partners',
      'club sweat',
      'gfit',
      'laughing buddha',
      'the firm',
      'membership',
      'memberships',
      'post-workout',
      'pairing',
      'approve',
      'deny',
    ],
    steps: [
      'Configure each of the 4 gyms’ private discount codes, % or $ amount, and Online/Pop-Up settings in the Private Partner Codes section.',
      'Share each gym’s private code directly with that studio — private gym codes are never exposed publicly on the website.',
      'When members enter their gym code under Account → Memberships, confirm their active gym membership and click Approve Membership (or Deny) in the Member Verification Queue.',
      'Once approved, the discount automatically activates on their account for both online checkout and pop-ups, and they receive a Verified Gym Member Pass in their Account.',
    ],
    tips: [
      'Kate’s Post-Workout Pairings on the Partners page: Club Sweat (Post-sculpt high-protein bowls · Fresh seasonal fruit cups · Monday meal prep boxes), GFiT Cherry Hill (High-protein post-HIIT meals · Loaded protein waffle bowls · Weekly macro-friendly prep), Laughing Buddha (Hydrating fresh fruit cups · Clean greens & lean protein wraps · Refuel bowls after heated flow), and The Firm (High-protein strength meals · Weekly meal prep bundles · Pop-up recovery fuel).',
      'Approved gym codes are tied strictly to the approved member’s account and verified by Firestore rules at checkout.',
    ],
    quickPrompts: [
      'How do I set up private codes for our 4 partner gyms?',
      'How do I approve or deny a gym membership request?',
      'What are the post-workout pairings for each partner gym?',
      'Are gym discount codes visible to the public?',
    ],
    publicPreviewRoute: { label: 'Preview Gym Partners Page', route: 'affiliates' },
  },
  visitors: {
    tab: 'visitors',
    label: 'Visitors',
    summary:
      '7-section Visitor Intelligence Cockpit combining privacy-safe traffic telemetry, acquisition sources, page/device/city breakdowns, Performance Sales Report & Promo Channel Attribution, Google Search Console & /discover/ SEO pages, and Campaign QR PNG downloads + cart abandonment estimates.',
    keywords: [
      'visitor',
      'visitors',
      'cockpit',
      'traffic',
      'source',
      'tiktok',
      'instagram',
      'views',
      'city',
      'device',
      'qr',
      'qr code',
      'campaign',
      'utm',
      'abandonment',
      'search console',
      'seo',
      'sitemap',
      'discover',
      'attribution',
      'performance',
    ],
    steps: [
      'Open Visitors to inspect the 7 cockpit sections: Live Traffic Telemetry, Acquisition Sources (Instagram, TikTok, Google, Direct), Top Pages, Device & City Geography, Performance & Promo Attribution, Campaign QR Builder, and Search Visibility.',
      'Switch date ranges (7d / 30d / 90d) to measure traffic spikes after Instagram reels or pop-up promos, and export CSV anytime.',
      'In Campaign Links & QR Codes, build tracked campaign URLs, download print-ready QR PNG flyers, and inspect estimated cart abandonment by source.',
      'In Search Visibility, copy your public sitemap.xml and /discover/ landing page URLs for Google Search Console indexing.',
    ],
    tips: [
      'Visitor analytics respect browser Do Not Track / GPC privacy signals and never record customer contact details, payment IDs, or chat text.',
      'Ask Admin AI "Which campaigns generated orders?" for an instant private conversion breakdown.',
    ],
    quickPrompts: [
      'How do I generate a tracked Campaign QR code PNG?',
      'How do I see which promos and channels drive real sales?',
      'How do I submit Simply Kate’s to Google Search Console?',
      'How do I read the 7 sections of the Visitor Cockpit?',
    ],
  },
  operations: {
    tab: 'operations',
    label: 'Operations',
    summary:
      'Weekly ordering cycle control center: open/cutoff schedule, 1-click "Move draft 1 week ahead", live item stock & pickup slot limits, Square/Venmo Receipt Payment Matcher, System Health audit, and passphrase-encrypted (.skbk) Backup & Recovery.',
    keywords: [
      'operation',
      'operations',
      'cycle',
      'cutoff',
      'pickup window',
      'capacity',
      'schedule',
      'week ahead',
      'rollover',
      'receipt',
      'matcher',
      'transaction id',
      'backup',
      'recovery',
      'restore',
      'skbk',
      'encrypted',
    ],
    steps: [
      'Set your Weekly Ordering Cycle opens/closes timestamps, pickup instructions, per-dish stock quantities, and pickup slot capacities, then save to operations/live.',
      'When preparing next week’s drop, click "Move draft 1 week ahead" to roll dates forward cleanly without retyping everything.',
      'Use the Receipt Payment Matcher to cross-check Square or Venmo transaction IDs and dollar amounts against recorded receipts and flag any discrepancies.',
      'Use Encrypted Backup & Recovery to download a passphrase-protected .skbk archive of your kitchen data, verify backup integrity, or restore safely.',
    ],
    tips: [
      'Never lose your .skbk backup passphrase — encryption happens locally in your browser so passphrases are never stored on servers.',
      'When the cutoff timestamp passes, new storefront orders pause automatically until you open the next cycle.',
    ],
    quickPrompts: [
      'How do I roll my weekly ordering cycle 1 week ahead?',
      'How do I use the Square & Venmo Receipt Matcher?',
      'How do I create or restore an encrypted .skbk backup?',
      'How do pickup slot limits and stock cutoffs work?',
    ],
  },
  insights: {
    tab: 'insights',
    label: 'Insights',
    summary:
      'Financial & bookkeeping suite showing separated Paid Orders, Gift Card Sales, and Paid Catering revenue, Expense Recording & Voiding, Net Profit calculations, 7-day demand forecasting, Data Coverage checks, and Bookkeeping CSV export.',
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
      'finance',
      'expense',
      'expenses',
      'void',
      'profit',
      'net profit',
      'forecast',
    ],
    steps: [
      'Check the Data Coverage strip at the top first — if Orders or Gift Cards shows "Truncated", click Load More until all records are loaded before exporting accounting totals.',
      'Review separated revenue cards: Paid Order Revenue, Paid Gift Card Sales, Paid Catering Collected (Deposits + Full), and Combined Paid Cashflow.',
      'Scroll to Financial Reports & Expenses to log food, packaging, rent, or fee expenses (or void an erroneous entry with an audit trail) and view Net Profit plus the 7-day demand forecast.',
      'Click Export Bookkeeping CSV to download a clean spreadsheet for your accountant or tax records.',
    ],
    tips: [
      'Cancelled and unpaid orders are excluded from collected revenue so numbers match your Square and Venmo deposits.',
      'Voiding an expense preserves an audit record instead of silently deleting financial history.',
    ],
    quickPrompts: [
      'How do I record or void an expense and view Net Profit?',
      'How do I export a bookkeeping CSV with complete data?',
      'How are Orders, Gift Cards, and Catering revenue separated?',
      'Why does Insights say data is truncated and how do I fix it?',
    ],
  },
  menu: {
    tab: 'menu',
    label: 'Menu',
    summary:
      'Import all 50 dishes from simplykateskitchen.shop/meals (starting at qty 20 each), upload or assign per-dish photos that publish live on the Weekly Menu, adjust live portion quantities inline, and edit prices, categories, ingredients, dietary tags, allergens, and verified nutrition facts.',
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
      'dish photo',
      'meal photo',
      'add photo',
    ],
    steps: [
      'To load all 50 items from simplykateskitchen.shop/meals at once, set Start Qty (defaults to 20) in the top Shop Menu Import bar and click Import All 50 Shop Items.',
      'To add or change a dish photo so it appears live on the Weekly Menu: click Edit (pencil) on that dish, upload a photo straight from your phone/computer or pick one from the Gallery picker, and click Save Menu Item (dishes without photos stay clean text cards until you add one).',
      'To adjust inventory on the fly, use the inline Qty (- / number / + / ∞) controls on any dish row, or click Set All Qty to reset stock for a new week.',
      'Use Search, Category filters, and Status filters (Published, Draft, Low Stock ≤5 / Sold Out) to find dishes fast and toggle Availability or Verified Nutrition.',
    ],
    tips: [
      'Items in Draft status stay hidden from customers and Ask Kate until switched to Published.',
      'Once you add a photo to a published menu item and click Save, it renders live on the public Weekly Menu immediately.',
    ],
    quickPrompts: [
      'How do I add a photo to a menu item so it shows live?',
      'How do I import the 50 shop menu items and set stock qty?',
      'Why is a menu item not showing up on the public Weekly Menu?',
      'How do I mark a dish Sold Out or update calories/protein?',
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
      'Manage loyalty points and tiers (Member → Fresh Friend → Rose Regular → Gold Kitchen VIP), review Customer Referrals/Invite codes, Birthday Month perks, Retention & win-back cohorts, and digital Gift Card activation/balances.',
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
      'referral',
      'referrals',
      'invite',
      'birthday',
      'retention',
      'tier',
      'vip',
    ],
    steps: [
      'To adjust loyalty points manually, select a registered customer, enter a positive (bonus) or negative (redemption) points amount, add a clear customer-visible reason, and submit.',
      'For Gift Card requests, verify the exact payment amount in your Square or Venmo dashboard first, then click Generate Code, mark Paid (Square/Venmo), and set status to Active.',
      'When a customer redeems part or all of a gift card, update the Remaining Balance and change status to Redeemed once balance reaches $0.00.',
      'Scroll to the Growth & Retention section to review customer Referral/Invite claims, upcoming Birthday Month perks, and repeat-buyer retention cohorts.',
    ],
    tips: [
      'For regular food orders, prefer the Award Points button inside the Orders tab so the atomic /rewardAwards/{orderId} lock prevents awarding points twice for the same order.',
    ],
    quickPrompts: [
      'How do I review customer referrals, invites, and birthday perks?',
      'How do I activate a requested Gift Card after payment?',
      'How do I deduct a redeemed Gift Card balance?',
      'How do I manually add or redeem loyalty points?',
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
      'To stop ALL new orders temporarily (e.g., weekly capacity reached): go to Settings and click "Ordering Open (Pause)" — or set an automatic cutoff time in Operations.',
      'To mark just one or two dishes unavailable while keeping ordering open: go to Menu, set its inline Qty to 0 or edit the dish and set Availability to Sold Out, then Save.',
      'Optionally post a banner in Alerts & SMS letting customers know when the next weekly menu opens.',
    ],
  },
  {
    id: 'shop-menu-import-photos-stock',
    title: 'Import 50 Shop Dishes, Set Stock Qty & Add Live Dish Photos',
    tab: 'menu',
    keywords: [
      'import',
      '50',
      'simplykateskitchen',
      'dish photo',
      'meal photo',
      'add photo',
      'menu photo',
      'stock',
      'qty',
      'quantity',
      'set all qty',
    ],
    steps: [
      'Open the Menu tab. In the Shop Menu Import console at the top, enter your desired starting quantity (default is 20 per dish) and click "Import All 50 Shop Items" to sync all 50 meals live.',
      'Adjust individual dish stock anytime using the inline - / number / + / ∞ controls on each menu row, or click "Set All Qty" to reset stock for a new weekly drop.',
      'To add a photo to a dish: click the Edit (pencil) button on that menu item, upload an image straight from your device or pick one from your Gallery library, and click Save Menu Item.',
      'Published dishes without a photo render cleanly without broken placeholders; the moment you save a photo, it appears live on the customer Weekly Menu.',
    ],
    publicPreviewRoute: { label: 'Preview Weekly Menu', route: 'menu' },
  },
  {
    id: 'dispatch-labels-grocery-costing',
    title: 'Pickup Dispatch Checklist, Portion Labels & Grocery Costing',
    tab: 'prep',
    keywords: [
      'dispatch',
      'handed off',
      'handoff',
      'portion label',
      'labels',
      'grocery',
      'recipe',
      'food cost',
      'margin',
      'pickup date',
    ],
    steps: [
      'Open Prep Sheet and pick Today, All dates, or a specific pickup date at the top so your kitchen tally matches the pickup batch.',
      'Scroll to the Dispatch & Pickup Fulfillment checklist to mark orders Handed Off as customers arrive, flag Missed or Late pickups, or Reopen if needed.',
      'Click Print Portion Labels inside Dispatch to generate a clean 4-column printable sheet with dish names, order numbers, and allergen alerts for containers.',
      'Use Grocery & Recipe Costing below to save ingredient recipes and unit prices per dish — it automatically calculates your total grocery shopping list and food-cost % margin.',
    ],
  },
  {
    id: 'weekly-cycle-backup-recovery',
    title: 'Weekly Cycle Rollover, Receipt Matcher & Encrypted .skbk Backup',
    tab: 'operations',
    keywords: [
      'week ahead',
      'rollover',
      'weekly cycle',
      'receipt matcher',
      'transaction id',
      'backup',
      'skbk',
      'restore',
      'encrypted',
      'recovery',
    ],
    steps: [
      'Open the Operations tab to configure your weekly Opens/Closes timestamps, pickup slot caps, and customer pickup instructions.',
      'When starting next week’s drop, click "Move draft 1 week ahead" to shift the schedule forward by 7 days cleanly, then adjust quantities and Save.',
      'To audit Square or Venmo payouts, open the Receipt Payment Matcher inside Operations, choose the provider, enter the transaction reference ID and dollar amount, and verify it matches recorded receipts.',
      'For disaster recovery, open Backup & Recovery in Operations, enter a strong passphrase, and click Export Encrypted Backup (.skbk). Store the file and passphrase safely; you can verify or restore from that same panel anytime.',
    ],
  },
  {
    id: 'visitor-cockpit-campaigns-seo',
    title: 'Visitor Cockpit, Campaign QR PNGs, Promo Attribution & Search SEO',
    tab: 'visitors',
    keywords: [
      'cockpit',
      'qr',
      'qr code',
      'campaign',
      'utm',
      'attribution',
      'search console',
      'seo',
      'sitemap',
      'discover',
      'abandonment',
    ],
    steps: [
      'Open the Visitors tab to inspect all 7 telemetry sections: Live Traffic, Acquisition Sources, Top Pages, Device & City Geography, Performance & Promo Attribution, Campaign QR Builder, and Google Search Visibility.',
      'In Campaign Links & QR Codes, enter a campaign name and destination page to generate a tracked link and download a crisp QR code PNG for gym flyers, pickup bags, or table tents.',
      'Check Performance & Promo Attribution to see repeat-buyer rate, average order value, estimated cart abandonment, and which promo codes/channels drive verified orders.',
      'In Search Visibility, copy your sitemap.xml and /discover/ landing URLs to submit in Google Search Console.',
    ],
  },
  {
    id: 'financial-reports-expenses',
    title: 'Financial Reports, Recording/Voiding Expenses & 7-Day Forecast',
    tab: 'insights',
    keywords: [
      'expense',
      'expenses',
      'void',
      'net profit',
      'profit',
      'finance',
      'financial',
      'forecast',
      '7-day',
    ],
    steps: [
      'Open the Insights tab and check Data Coverage first (click Load More on any truncated collection so revenue totals are 100% complete).',
      'Scroll to Financial Reports & Expenses to add kitchen expenses by category (Ingredients, Packaging, Fees, Marketing, Rent/Utilities) with date and notes.',
      'If you enter an expense by mistake, click Void (instead of erasing history) so your accounting audit trail stays intact and Net Profit updates automatically.',
      'Review the 7-day demand forecast and click Export Bookkeeping CSV whenever you need a spreadsheet for taxes or accounting.',
    ],
  },
  {
    id: 'referrals-birthdays-retention',
    title: 'Customer Referrals, Birthday Perks & Retention Tracking',
    tab: 'rewards',
    keywords: [
      'referral',
      'referrals',
      'invite',
      'birthday',
      'retention',
      'win-back',
      'returning',
    ],
    steps: [
      'Open the Rewards & Gifts tab and scroll to the Growth & Retention panels.',
      'Review customer Invite/Referral code claims to verify qualifying friend orders before awarding referral bonus points.',
      'Check the Birthday Month list so you can send birthday promos or bonus loyalty points to customers celebrating this month.',
      'Monitor Repeat Buyers and Returning Customer cohorts (or ask Admin AI "Returning customers") to plan timely win-back SMS or Email broadcasts in Alerts & SMS.',
    ],
  },
  {
    id: 'notification-center-triage',
    title: 'Using the Admin & Customer Notification Centers',
    tab: 'notifications',
    keywords: [
      'notification center',
      'notifications',
      'inbox',
      'triage',
      'customer bell',
      'alerts tab',
    ],
    steps: [
      'Open the Notifications tab (second tab in the Admin bar, or click the Action Queue tile in the dark command header) to see every live operational alert in one prioritized feed.',
      'Filter by Urgent, Orders & Prep, Stock & Cycle, Catering & Gifts, Reviews, or System Health.',
      'Click the action button on any card to jump directly to the top of the right Admin tab, then click Reviewed once handled.',
      'To push a proactive banner or SMS/Email drop notice out to customers (which also appears inside their top-bar Bell Notification Center), click Broadcast Customer Alert.',
    ],
    publicPreviewRoute: { label: 'Preview Customer Notifications', route: 'notifications' },
  },
  {
    id: 'gym-partner-codes-approvals',
    title: 'Private Gym Partner Codes, Pairings & Member Verification Queue',
    tab: 'affiliates',
    keywords: [
      'gym partner',
      'gym partners',
      'gym code',
      'gym discount',
      'club sweat',
      'gfit',
      'laughing buddha',
      'the firm',
      'post-workout pairing',
      'membership approval',
      'verify membership',
      'affiliate',
    ],
    steps: [
      'Open the Gym Partners tab to set the private, non-public discount code, % or $ off value, minimum order, and Online / Pop-Up toggles for Club Sweat, GFiT Cherry Hill, Laughing Buddha, and The Firm.',
      'Give each studio their private code directly — codes are stored in admin-only /affiliateGyms and are never shown on the public website or Partners page.',
      'When a gym member submits their code under Account → Memberships, it appears in your Member Verification Queue with an instant match indicator against your configured code.',
      'Confirm their active membership with the gym, then click Approve Membership (or Deny / Revoke anytime). Approved perks immediately work at online checkout and pop-up preorders and display a Verified Gym Member Pass in their Account.',
    ],
    notes: [
      'Club Sweat (West Deptford, NJ) — Kate’s Post-Workout Pairing: Post-sculpt high-protein bowls · Fresh seasonal fruit cups · Monday meal prep boxes.',
      'GFiT Cherry Hill (Cherry Hill, NJ · Women-Owned HIIT · Est. 2018) — Kate’s Post-Workout Pairing: High-protein post-HIIT meals · Loaded protein waffle bowls · Weekly macro-friendly prep.',
      'Laughing Buddha (Mount Laurel, West Deptford & Washington Township, NJ) — Kate’s Post-Workout Pairing: Hydrating fresh fruit cups · Clean greens & lean protein wraps · Refuel bowls after heated flow.',
      'The Firm (230 N Maple Ave, Suite G5, Marlton, NJ 08053 · Est. 1995) — Kate’s Post-Workout Pairing: High-protein strength meals · Weekly meal prep bundles · Pop-up recovery fuel.',
    ],
    publicPreviewRoute: { label: 'Preview Gym Partners Page', route: 'affiliates' },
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
  gymMemberships?: GymMembership[];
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
    gymMemberships = [],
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
  const pendingGymMembershipsCount = gymMemberships.filter((m) => m.status === 'pending').length;
  const approvedGymMembershipsCount = gymMemberships.filter((m) => m.status === 'approved').length;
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
    pendingGymMembershipsCount,
    approvedGymMembershipsCount,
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

  if (snapshot.pendingGymMembershipsCount > 0) {
    actionItems.push(
      `${actionItems.length + 1}. Gym Member Approvals: ${snapshot.pendingGymMembershipsCount} pending gym membership request(s) waiting for confirmation in Gym Partners (${snapshot.approvedGymMembershipsCount} approved).`
    );
    if (priorityTab === 'overview') priorityTab = 'affiliates';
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
  snapshot: AdminOperationalSnapshot,
  history: Array<{ role: 'user' | 'assistant'; text: string }> = []
): {
  answer: string;
  suggestedTab?: { label: string; tab: AdminTabKey };
  suggestedRoute?: { label: string; route: RoutePath };
} {
  const q = question.trim().toLowerCase();
  const totalTabs = Object.keys(ADMIN_TAB_GUIDES).length;

  // 0. Friendly greeting
  if (/^(hi|hey|hello|good morning|good afternoon|good evening)[\s!?.]*$/.test(q)) {
    const activeGuide = ADMIN_TAB_GUIDES[activeTab];
    return {
      answer: `Hey! I'm your Admin Guide AI — the complete source of truth for all ${totalTabs} Simply Kate's Admin Dashboard tools.\n\nYou're currently on ${activeGuide.label}. Want a live check of what needs attention right now, a step-by-step walkthrough of ${activeGuide.label}, or help with another tab?`,
      suggestedTab:
        activeTab !== 'notifications' &&
        (snapshot.unpaidActiveOrdersCount > 0 || snapshot.openCateringInquiriesCount > 0)
          ? { label: 'Open Notifications', tab: 'notifications' }
          : undefined,
    };
  }

  // 0b. Conversational follow-ups using recent chat history
  const isFollowUp =
    /^(tell me more|more details|what next|what's next|next step|where is that|where do i click|how do i do that|walk me through it|give me steps)/.test(
      q
    ) && history.length > 0;
  if (isFollowUp) {
    const prevText = history
      .slice(-4)
      .map((h) => h.text)
      .join(' ')
      .toLowerCase();
    const inferred = detectBestTabForQuestion(prevText, activeTab);
    const guide = inferred ? ADMIN_TAB_GUIDES[inferred.tab] : ADMIN_TAB_GUIDES[activeTab];
    const numberedSteps = guide.steps.map((s, i) => `${i + 1}. ${s}`).join('\n');
    const tipsBlock = guide.tips.length
      ? `\n\nKey reminders:\n${guide.tips.map((t) => `• ${t}`).join('\n')}`
      : '';
    return {
      answer: `Here's the full step-by-step walkthrough for ${guide.label}:\n\n${numberedSteps}${tipsBlock}`,
      suggestedTab:
        guide.tab !== activeTab
          ? { label: `Open ${guide.label}`, tab: guide.tab }
          : undefined,
      suggestedRoute: guide.publicPreviewRoute,
    };
  }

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
    /all tabs|every tab|what tools|what can i do|full tour|list.*tabs|all features|how does.*dashboard work|tour all/.test(
      q
    )
  ) {
    const lines = Object.values(ADMIN_TAB_GUIDES).map(
      (g, idx) => `${idx + 1}. ${g.label}: ${g.summary}`
    );
    return {
      answer: `Here is your complete map of all ${totalTabs} Simply Kate's Admin Dashboard tabs:\n\n${lines.join(
        '\n'
      )}\n\nAsk me for step-by-step instructions on any tool (for example, "How do I add a photo to a menu item?", "How do I print portion labels?", or "How do I create an encrypted .skbk backup?").`,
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

  // 4. Score all 18 tab guides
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
      answer: `Why a menu item might not appear publicly:\n\n1. Open the Menu tab and check the item's Status — only Published items appear on Weekly Menu (Draft items stay hidden).\n2. Check if its inline Qty is 0 or Availability is Sold Out (it still shows as Sold Out unless moved to Draft).\n3. Click Save after changing Status or uploading a dish photo, then tap Refresh Data if needed.\n\nLive check: ${extra}`,
      suggestedTab:
        activeTab !== 'menu' ? { label: 'Open Menu Tab', tab: 'menu' } : undefined,
      suggestedRoute: { label: 'Preview Weekly Menu', route: 'menu' },
    };
  }

  if (/missing.*prep|not.*prep sheet|why.*prep/.test(q)) {
    return {
      answer: `Why an order might be missing from the Prep Sheet:\n\n1. Only verified Paid orders (Paid Square, Paid Venmo, or $0 promo-covered orders) appear on the Prep Sheet.\n2. Order Status must be Confirmed or Preparing (toggle "Include Ready orders" if it is already marked Ready).\n3. Check your Pickup Date filter (Today vs. All dates), Type Filter (Pickup vs. Pop-Up Preorder), and Event Filter at the top of Prep Sheet.\n\nLive check: You currently have ${snapshot.unpaidActiveOrdersCount} open unpaid order(s) and ${snapshot.prepQueueDishesCount} dish(es) queued in Prep Sheet.`,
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
      answer: `How to award Loyalty Points safely (with duplicate protection):\n\n1. Open the Orders tab and find a Paid, non-cancelled order placed by a signed-in customer.\n2. Enter the points amount (1–5,000) and click Award Points.\n3. The app uses an atomic lock in /rewardAwards/{orderId} so points can only be awarded ONCE per order.\n4. For manual bonuses, referral credits, or redemptions outside an order, go to Rewards & Gifts → Adjust Customer Points and enter a customer-visible reason.`,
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
