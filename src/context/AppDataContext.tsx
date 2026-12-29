
import {adjust} from '../lib/loyalty'
import {useCycle,reserve,reconcile,record,logRef,entry,live,emptyCycle,type Cycle} from '../lib/operations'
import {track} from '../lib/traffic'
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  onSnapshot,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { DEFAULT_SITE_CONFIG, DIETARY_TAGS, resolveAssetPath } from '../lib/constants';
import {
  buildLiveShopMenuItems,
  DEFAULT_SHOP_STARTING_QTY,
  SIMPLY_KATES_SHOP_MENU,
} from '../lib/importedShopMenu';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
} from '../lib/firebase';
import { clampText, generateOrderNumber, LIMITS, sanitizeId } from '../lib/validation';
import {
  calculateOrderPricing,
  isCompleteSavedAddress,
  isMondayDate,
  isMondayOrderOpen,
  MAX_DELIVERY_RADIUS_MILES,
  MIN_ORDER_CENTS,
  normalizeSavedAddress,
  validateSavedAddress,
} from '../lib/delivery';
import {
  calculateGymDiscountCents,
  getGymAffiliateById,
  getGymMembershipDocId,
  isValidGymAffiliateId,
  normalizeGymCode,
} from '../lib/affiliates';
import type {
  AdminCollectionHealth,
  AdminCollectionKey,
  AffiliateGymConfig,
  Announcement,
  AnnouncementActionRoute,
  AnnouncementCategory,
  CateringInquiry,
  CateringPaymentStatus,
  CustomerOrder,
  CustomerReview,
  DeliveryAddressLabel,
  DietaryTag,
  EventRsvp,
  EventType,
  FulfillmentMethod,
  GiftCard,
  GiftCardPaymentStatus,
  GiftCardStatus,
  GymAffiliateId,
  GymMembership,
  InquiryStatus,
  MealPrepPlan,
  MealPrepSubscription,
  MediaAsset,
  MediaCategory,
  MenuAvailability,
  MenuCategory,
  MenuItem,
  NutritionInfo,
  OrderLineItem,
  OrderStatus,
  OrderType,
  PaymentStatus,
  PopupEvent,
  PrepCadence,
  PromoCode,
  PromoDiscountType,
  PublishStatus,
  ReviewCategory,
  ReviewStatus,
  RewardAward,
  RewardsAccount,
  SavedAddress,
  SiteConfig,
  StaffNote,
  StaffNoteTarget,
  SubscriptionStatus,
  UserProfile,
} from '../types';
import { useAuth } from './AuthContext';

const ADMIN_LIMITS: Record<AdminCollectionKey, number> = {
  orders: 100,
  inquiries: 100,
  customers: 100,
  subscriptions: 100,
  rewardsAccounts: 100,
  giftCards: 100,
  eventRsvps: 200,
  staffNotes: 500,
  rewardAwards: 200,
  affiliateGyms: 20,
  gymMemberships: 200,
};

function createInitialAdminHealth(): Record<
  AdminCollectionKey,
  AdminCollectionHealth
> {
  return {
    orders: { loaded: 0, limit: ADMIN_LIMITS.orders, truncated: false, error: null },
    inquiries: { loaded: 0, limit: ADMIN_LIMITS.inquiries, truncated: false, error: null },
    customers: { loaded: 0, limit: ADMIN_LIMITS.customers, truncated: false, error: null },
    subscriptions: { loaded: 0, limit: ADMIN_LIMITS.subscriptions, truncated: false, error: null },
    rewardsAccounts: { loaded: 0, limit: ADMIN_LIMITS.rewardsAccounts, truncated: false, error: null },
    giftCards: { loaded: 0, limit: ADMIN_LIMITS.giftCards, truncated: false, error: null },
    eventRsvps: { loaded: 0, limit: ADMIN_LIMITS.eventRsvps, truncated: false, error: null },
    staffNotes: { loaded: 0, limit: ADMIN_LIMITS.staffNotes, truncated: false, error: null },
    rewardAwards: { loaded: 0, limit: ADMIN_LIMITS.rewardAwards, truncated: false, error: null },
    affiliateGyms: { loaded: 0, limit: ADMIN_LIMITS.affiliateGyms, truncated: false, error: null },
    gymMemberships: { loaded: 0, limit: ADMIN_LIMITS.gymMemberships, truncated: false, error: null },
  };
}

function getStaffNoteDocId(targetCollection: StaffNoteTarget, targetId: string): string {
  return `${targetCollection}__${targetId}`;
}

function formatQueryError(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  return 'Query failed to load from Firestore.';
}

export interface MenuItemDraft {
  name: string;
  category: MenuCategory;
  description: string;
  priceCents?: number | null;
  priceLabel?: string;
  ingredients?: string;
  allergens?: string;
  dietaryTags?: DietaryTag[];
  nutrition?: NutritionInfo | null;
  imageUrl?: string;
  status: PublishStatus;
  availability: MenuAvailability;
  featured: boolean;
  sortOrder: number;
  isDevelopmentSample?: boolean;
}

export interface EventDraft {
  title: string;
  eventType: EventType;
  date: string;
  startTime?: string;
  endTime?: string;
  locationName: string;
  locationAddress?: string;
  description: string;
  imageUrl?: string;
  status: PublishStatus;
  preorderEnabled: boolean;
  isDevelopmentSample?: boolean;
}

export interface CateringInquiryDraft {
  customerName: string;
  email: string;
  phone: string;
  eventType: string;
  eventDate: string;
  guestCount: number;
  eventLocation: string;
  additionalRequests?: string;
}

export interface MediaAssetDraft {
  title: string;
  url: string;
  category: MediaCategory;
  altText: string;
  caption?: string;
  isVideo: boolean;
  featured: boolean;
  showInGallery?: boolean;
}

export interface OrderDraft {
  orderType: OrderType;
  fulfillmentMethod?: FulfillmentMethod;
  deliveryFeeCents?: number | null;
  deliveryAddressLabel?: DeliveryAddressLabel | null;
  deliveryAddress?: SavedAddress | null;
  deliveryDistanceMiles?: number | null;
  deliveryOutsideRadius?: boolean | null;
  deliveryRadiusVerifiedFromProfile?: boolean | null;
  eventId?: string;
  eventTitle?: string;
  customerName: string;
  email: string;
  phone: string;
  preferredDate?: string;
  pickupWindow?: string;
  notes?: string;
  items: OrderLineItem[];
  subtotalCents: number;
  promoCode?: string;
  gymMembershipId?: string;
  discountCents?: number;
  hasUnpricedItems: boolean;
}

export interface MealPrepPlanDraft {
  name: string;
  description: string;
  mealsPerWeek: number;
  priceCents?: number | null;
  priceLabel?: string;
  cadence: PrepCadence;
  highlights?: string;
  status: PublishStatus;
  sortOrder: number;
}

export interface SubscriptionDraft {
  planId: string;
  planName: string;
  cadence: PrepCadence;
  mealsPerWeek: number;
  customerName: string;
  email: string;
  phone: string;
  startDate?: string;
  dietaryNotes?: string;
}

export interface GiftCardDraft {
  senderName: string;
  senderEmail: string;
  recipientName: string;
  recipientEmail: string;
  amountCents: number;
  message?: string;
}

export interface AnnouncementDraft {
  title: string;
  message: string;
  category: AnnouncementCategory;
  actionRoute: AnnouncementActionRoute;
  pinned: boolean;
  status: PublishStatus;
}

export interface PromoCodeDraft {
  code: string;
  description?: string;
  discountType: PromoDiscountType;
  discountValue: number;
  minSubtotalCents?: number | null;
  expiresAt?: string;
  active: boolean;
}

export interface ReviewDraft {
  customerName: string;
  rating: number;
  category: ReviewCategory;
  comment: string;
}

export interface EventRsvpDraft {
  eventId: string;
  eventTitle: string;
  eventDate: string;
  customerName: string;
  email: string;
  partySize: number;
}

export interface GymMembershipSubmitDraft {
  gymId: GymAffiliateId;
  submittedCode: string;
  memberNote?: string;
}

export interface AffiliateGymConfigDraft {
  gymId: GymAffiliateId;
  code: string;
  discountType: PromoDiscountType;
  discountValue: number;
  minSubtotalCents?: number | null;
  active: boolean;
  appliesToOnline: boolean;
  appliesToPopups: boolean;
  notes?: string;
}

export interface GymMembershipReviewDraft {
  decision: 'approved' | 'denied';
  approvedCode?: string;
  discountType?: PromoDiscountType;
  discountValue?: number;
  minSubtotalCents?: number | null;
  adminNotes?: string;
}

interface AppDataContextValue {
  siteConfig: SiteConfig;
  menuItems: MenuItem[];
  events: PopupEvent[];
  mediaAssets: MediaAsset[];
  mealPrepPlans: MealPrepPlan[];
  announcements: Announcement[];
  promoCodes: PromoCode[];
  reviews: CustomerReview[];
  myOrders: CustomerOrder[];
  mySubscriptions: MealPrepSubscription[];
  myRewards: RewardsAccount | null;
  myGiftCards: GiftCard[];
  myReviews: CustomerReview[];
  myInquiries: CateringInquiry[];
  myEventRsvps: EventRsvp[];
  myGymMemberships: GymMembership[];
  inquiries: CateringInquiry[];
  customers: UserProfile[];
  orders: CustomerOrder[];
  subscriptions: MealPrepSubscription[];
  rewardsAccounts: RewardsAccount[];
  giftCards: GiftCard[];
  eventRsvps: EventRsvp[];
  staffNotesMap: Record<string, string>;
  rewardAwards: RewardAward[];
  affiliateGyms: AffiliateGymConfig[];
  gymMemberships: GymMembership[];
  adminHealth: Record<AdminCollectionKey, AdminCollectionHealth>;
  legacyAdminNotesCount: number;
  loadingPublic: boolean;
  loadingAdmin: boolean;
  loadingMoreOrders: boolean;
  loadingMoreGiftCards: boolean;
  refreshPublicData: () => Promise<void>;
  refreshCustomerData: () => Promise<void>;
  refreshAdminData: () => Promise<void>;
  loadMoreOrders: () => Promise<void>;
  loadMoreGiftCards: () => Promise<void>;
  getStaffNote: (
    targetCollection: StaffNoteTarget,
    targetId: string,
    legacyFallback?: string | null
  ) => string;
  saveStaffNote: (
    targetCollection: StaffNoteTarget,
    targetId: string,
    note: string
  ) => Promise<void>;
  migrateLegacyAdminNotes: () => Promise<{ migrated: number; cleaned: number }>;
  awardOrderPointsAtomic: (params: {
    orderId: string;
    orderNumber: string;
    userId: string;
    customerName: string;
    email: string;
    points: number;
  }) => Promise<void>;
  createMenuItem: (draft: MenuItemDraft) => Promise<string>;
  updateMenuItem: (id: string, draft: Partial<MenuItemDraft>) => Promise<void>;
  deleteMenuItem: (id: string) => Promise<void>;
  setMenuStockQuantity: (itemId: string, qty: number | null) => Promise<void>;
  setBulkMenuStockQuantities: (
    updates: Record<string, number | null>
  ) => Promise<void>;
  importShopMenu: (options?: {
    startingQty?: number;
    overwriteExisting?: boolean;
  }) => Promise<{
    imported: number;
    updated: number;
    skipped: number;
    total: number;
  }>;
  createEvent: (draft: EventDraft) => Promise<void>;
  updateEvent: (id: string, draft: Partial<EventDraft>) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  submitCateringInquiry: (draft: CateringInquiryDraft) => Promise<string>;
  updateInquiry: (
    id: string,
    updates: {
      status: InquiryStatus;
      adminNotes?: string;
      quotedAmountCents?: number | null;
      depositAmountCents?: number | null;
      proposalSummary?: string;
      paymentStatus?: CateringPaymentStatus | null;
    }
  ) => Promise<void>;
  deleteInquiry: (id: string) => Promise<void>;
  saveSiteConfig: (config: Partial<SiteConfig>) => Promise<void>;
  createMediaAsset: (draft: MediaAssetDraft) => Promise<string>;
  updateMediaAsset: (id: string, draft: Partial<MediaAssetDraft>) => Promise<void>;
  deleteMediaAsset: (id: string) => Promise<void>;
  hideBuiltInMedia: (key: string) => Promise<void>;
  restoreBuiltInMedia: (key: string) => Promise<void>;
  submitOrder: (draft: OrderDraft) => Promise<string>;
  cancelMyOrder: (id: string) => Promise<void>;
  updateOrderAdmin: (
    id: string,
    updates: {
      status: OrderStatus;
      paymentStatus: PaymentStatus;
      reference?: string; expected?: string;
      adminNotes?: string;
      pointsAwarded?: number | null;
    }
  ) => Promise<void>;
  createMealPrepPlan: (draft: MealPrepPlanDraft) => Promise<void>;
  updateMealPrepPlan: (
    id: string,
    draft: Partial<MealPrepPlanDraft>
  ) => Promise<void>;
  deleteMealPrepPlan: (id: string) => Promise<void>;
  requestMealPrepSubscription: (draft: SubscriptionDraft) => Promise<string>;
  updateMySubscription: (
    id: string,
    updates: { status: 'paused' | 'cancelled' | 'requested'; dietaryNotes?: string }
  ) => Promise<void>;
  updateSubscriptionAdmin: (
    id: string,
    updates: { status: SubscriptionStatus; adminNotes?: string; startDate?: string }
  ) => Promise<void>;
  deleteSubscription: (id: string) => Promise<void>;
  adjustRewardsPoints: (params: {
    userId: string;
    customerName: string;
    email: string;
    deltaPoints: number;
    note: string;
  }) => Promise<void>;
  submitGiftCardRequest: (draft: GiftCardDraft) => Promise<string>;
  updateGiftCardAdmin: (
    id: string,
    updates: {
      status: GiftCardStatus;
      paymentStatus: GiftCardPaymentStatus;
      balanceCents: number;
      code?: string;
      adminNotes?: string;
    }
  ) => Promise<void>;
  deleteGiftCard: (id: string) => Promise<void>;
  createAnnouncement: (draft: AnnouncementDraft) => Promise<void>;
  updateAnnouncement: (id: string, draft: Partial<AnnouncementDraft>) => Promise<void>;
  deleteAnnouncement: (id: string) => Promise<void>;
  createPromoCode: (draft: PromoCodeDraft) => Promise<void>;
  updatePromoCode: (id: string, draft: Partial<PromoCodeDraft>) => Promise<void>;
  deletePromoCode: (id: string) => Promise<void>;
  submitReview: (draft: ReviewDraft) => Promise<void>;
  moderateReview: (
    id: string,
    updates: { status: ReviewStatus; featured: boolean; adminReply?: string }
  ) => Promise<void>;
  deleteReview: (id: string) => Promise<void>;
  submitEventRsvp: (draft: EventRsvpDraft) => Promise<string>;
  deleteEventRsvp: (id: string) => Promise<void>;
  submitGymMembership: (draft: GymMembershipSubmitDraft) => Promise<void>;
  removeMyGymMembership: (membershipId: string) => Promise<void>;
  saveAffiliateGymConfig: (draft: AffiliateGymConfigDraft) => Promise<void>;
  reviewGymMembershipAdmin: (
    membershipId: string,
    draft: GymMembershipReviewDraft
  ) => Promise<void>;
  deleteGymMembershipAdmin: (membershipId: string) => Promise<void>;
}

const SITE_CONFIG_CACHE_KEY = 'sk_site_config_cache_v1';

function readCachedSiteConfig(): SiteConfig {
  if (typeof window === 'undefined') return DEFAULT_SITE_CONFIG;
  try {
    const raw = localStorage.getItem(SITE_CONFIG_CACHE_KEY);
    if (!raw) return DEFAULT_SITE_CONFIG;
    const parsed = JSON.parse(raw) as Partial<SiteConfig>;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_SITE_CONFIG;
    return {
      ...DEFAULT_SITE_CONFIG,
      ...parsed,
      stripePaymentLinkUrl: DEFAULT_SITE_CONFIG.stripePaymentLinkUrl,
      venmoUrl: DEFAULT_SITE_CONFIG.venmoUrl,
    };
  } catch {
    return DEFAULT_SITE_CONFIG;
  }
}

function writeCachedSiteConfig(config: SiteConfig): void {
  if (typeof window === 'undefined') return;
  try {
    const { updatedAt: _u, updatedBy: _b, ...safeFields } = config as SiteConfig & {
      updatedAt?: unknown;
      updatedBy?: unknown;
    };
    void _u;
    void _b;
    localStorage.setItem(SITE_CONFIG_CACHE_KEY, JSON.stringify(safeFields));
  } catch {
    // ignore storage quota errors
  }
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export const AppDataProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user, authReady, isAdmin } = useAuth();

  const [siteConfig, setSiteConfig] = useState<SiteConfig>(() => readCachedSiteConfig());
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [events, setEvents] = useState<PopupEvent[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);
  const [mealPrepPlans, setMealPrepPlans] = useState<MealPrepPlan[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>([]);
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [myOrders, setMyOrders] = useState<CustomerOrder[]>([]);
  const [mySubscriptions, setMySubscriptions] = useState<MealPrepSubscription[]>([]);
  const [myRewards, setMyRewards] = useState<RewardsAccount | null>(null);
  useEffect(()=>{
    setMyRewards(null)
    if(!user?.uid)return
    return onSnapshot(doc(db,'rewardsAccounts',user.uid),snap=>{
      setMyRewards(snap.exists()?snap.data() as RewardsAccount:null)
    },()=>setMyRewards(null))
  },[user?.uid])
  const [myGiftCards, setMyGiftCards] = useState<GiftCard[]>([]);
  const [myReviews, setMyReviews] = useState<CustomerReview[]>([]);
  const [myInquiries, setMyInquiries] = useState<CateringInquiry[]>([]);
  const [myEventRsvps, setMyEventRsvps] = useState<EventRsvp[]>([]);
  const [myGymMemberships, setMyGymMemberships] = useState<GymMembership[]>([]);
  const [inquiries, setInquiries] = useState<CateringInquiry[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [subscriptions, setSubscriptions] = useState<MealPrepSubscription[]>([]);
  const [rewardsAccounts, setRewardsAccounts] = useState<RewardsAccount[]>([]);
  const [giftCards, setGiftCards] = useState<GiftCard[]>([]);
  const [eventRsvps, setEventRsvps] = useState<EventRsvp[]>([]);
  const [staffNotesMap, setStaffNotesMap] = useState<Record<string, string>>({});
  const [rewardAwards, setRewardAwards] = useState<RewardAward[]>([]);
  const [affiliateGyms, setAffiliateGyms] = useState<AffiliateGymConfig[]>([]);
  const [gymMemberships, setGymMemberships] = useState<GymMembership[]>([]);
  const [adminHealth, setAdminHealth] = useState<
    Record<AdminCollectionKey, AdminCollectionHealth>
  >(() => createInitialAdminHealth());
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [loadingAdmin, setLoadingAdmin] = useState(false);
  const [loadingMoreOrders, setLoadingMoreOrders] = useState(false);
  const [loadingMoreGiftCards, setLoadingMoreGiftCards] = useState(false);

  const lastOrderDocRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const lastGiftCardDocRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const firestoreMenuCountRef = useRef(0);
  const hasLoadedPublicOnceRef = useRef(false);
  const publicFetchGenRef = useRef(0);
  const prevCustomerUidRef = useRef<string | null>(null);
  const seedShopPromiseRef = useRef<Promise<void> | null>(null);
  const importShopMenuRef = useRef<
    | ((options?: {
        startingQty?: number;
        overwriteExisting?: boolean;
      }) => Promise<unknown>)
    | null
  >(null);

  const liveShopMenuItems = useMemo(() => buildLiveShopMenuItems(), []);
  const effectiveMenuItems = useMemo(
    () => (menuItems.length > 0 ? menuItems : liveShopMenuItems),
    [menuItems, liveShopMenuItems]
  );

  const ensureShopCatalogSeeded = useCallback(async () => {
    if (firestoreMenuCountRef.current > 0) return;
    if (!auth.currentUser?.uid) return;
    if (!seedShopPromiseRef.current && importShopMenuRef.current) {
      seedShopPromiseRef.current = importShopMenuRef
        .current({
          startingQty: DEFAULT_SHOP_STARTING_QTY,
          overwriteExisting: false,
        })
        .then(() => undefined)
        .finally(() => {
          seedShopPromiseRef.current = null;
        });
    }
    if (seedShopPromiseRef.current) {
      await seedShopPromiseRef.current;
    }
  }, []);

  const legacyAdminNotesCount = useMemo(() => {
    const hasLegacy = (val?: string | null) =>
      typeof val === 'string' && val.trim().length > 0;
    return (
      orders.filter((o) => hasLegacy(o.adminNotes)).length +
      inquiries.filter((i) => hasLegacy(i.adminNotes)).length +
      giftCards.filter((g) => hasLegacy(g.adminNotes)).length +
      subscriptions.filter((s) => hasLegacy(s.adminNotes)).length
    );
  }, [orders, inquiries, giftCards, subscriptions]);

  const refreshPublicData = useCallback(async () => {
    const fetchGen = ++publicFetchGenRef.current;
    if (!hasLoadedPublicOnceRef.current) {
      setLoadingPublic(true);
    }
    try {
      const menuQuery = isAdmin
        ? query(collection(db, 'menuItems'), limit(150))
        : query(
            collection(db, 'menuItems'),
            where('status', '==', 'published'),
            limit(150)
          );
      const eventsQuery = isAdmin
        ? query(collection(db, 'events'), limit(100))
        : query(
            collection(db, 'events'),
            where('status', '==', 'published'),
            limit(100)
          );
      const plansQuery = isAdmin
        ? query(collection(db, 'mealPrepPlans'), limit(50))
        : query(
            collection(db, 'mealPrepPlans'),
            where('status', '==', 'published'),
            limit(50)
          );
      const annQuery = isAdmin
        ? query(collection(db, 'announcements'), limit(50))
        : query(
            collection(db, 'announcements'),
            where('status', '==', 'published'),
            limit(25)
          );
      const promoQuery = isAdmin
        ? query(collection(db, 'promoCodes'), limit(50))
        : query(
            collection(db, 'promoCodes'),
            where('active', '==', true),
            limit(30)
          );
      const reviewsQuery = isAdmin
        ? query(collection(db, 'reviews'), limit(100))
        : query(
            collection(db, 'reviews'),
            where('status', '==', 'approved'),
            limit(40)
          );

      // Run all 8 public reads in parallel so the UI updates in one smooth batched frame
      const [
        configSnap,
        menuSnap,
        eventSnap,
        mediaSnap,
        plansSnap,
        annSnap,
        promoSnap,
        revSnap,
      ] = await Promise.all([
        getDoc(doc(db, 'siteConfig', 'business')).catch((err) => {
          console.warn('Site config read notice:', err);
          return null;
        }),
        getDocs(menuQuery).catch((err) => {
          console.warn('Menu read notice:', err);
          return null;
        }),
        getDocs(eventsQuery).catch((err) => {
          console.warn('Events read notice:', err);
          return null;
        }),
        getDocs(query(collection(db, 'mediaAssets'), limit(200))).catch((err) => {
          console.warn('Media assets read notice:', err);
          return null;
        }),
        getDocs(plansQuery).catch((err) => {
          console.warn('Meal prep plans read notice:', err);
          return null;
        }),
        getDocs(annQuery).catch((err) => {
          console.warn('Announcements read notice:', err);
          return null;
        }),
        getDocs(promoQuery).catch((err) => {
          console.warn('Promo codes read notice:', err);
          return null;
        }),
        getDocs(reviewsQuery).catch((err) => {
          console.warn('Reviews read notice:', err);
          return null;
        }),
      ]);

      // Discard stale responses if a newer refresh started
      if (fetchGen !== publicFetchGenRef.current) return;

      if (configSnap?.exists()) {
        const nextConfig: SiteConfig = {
          ...DEFAULT_SITE_CONFIG,
          ...(configSnap.data() as Partial<SiteConfig>),
          // Only the owner-approved payment destinations are supported.
          stripePaymentLinkUrl: DEFAULT_SITE_CONFIG.stripePaymentLinkUrl,
          venmoUrl: DEFAULT_SITE_CONFIG.venmoUrl,
        };
        writeCachedSiteConfig(nextConfig);
        setSiteConfig(nextConfig);
      }

      if (menuSnap) {
        const loaded = menuSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<MenuItem, 'id'>) }))
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
        firestoreMenuCountRef.current = loaded.length;
        setMenuItems(loaded);
      }

      if (eventSnap) {
        const loadedEvents = eventSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<PopupEvent, 'id'>) }))
          .sort((a, b) => a.date.localeCompare(b.date));
        setEvents(loadedEvents);
      }

      if (mediaSnap) {
        setMediaAssets(
          mediaSnap.docs
            .map((d) => ({
              id: d.id,
              ...(d.data() as Omit<MediaAsset, 'id'>),
            }))
            .sort(
              (a, b) =>
                (b.createdAt?.toMillis?.() ?? 0) -
                (a.createdAt?.toMillis?.() ?? 0)
            )
        );
      }

      if (plansSnap) {
        setMealPrepPlans(
          plansSnap.docs
            .map((d) => ({
              id: d.id,
              ...(d.data() as Omit<MealPrepPlan, 'id'>),
            }))
            .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        );
      }

      if (annSnap) {
        setAnnouncements(
          annSnap.docs
            .map((d) => ({
              id: d.id,
              ...(d.data() as Omit<Announcement, 'id'>),
            }))
            .sort((a, b) => {
              if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
              return (
                (b.createdAt?.toMillis?.() ?? 0) -
                (a.createdAt?.toMillis?.() ?? 0)
              );
            })
        );
      }

      if (promoSnap) {
        setPromoCodes(
          promoSnap.docs
            .map((d) => ({
              id: d.id,
              ...(d.data() as Omit<PromoCode, 'id'>),
            }))
            .sort((a, b) => a.code.localeCompare(b.code))
        );
      }

      if (revSnap) {
        setReviews(
          revSnap.docs
            .map((d) => ({
              id: d.id,
              ...(d.data() as Omit<CustomerReview, 'id'>),
            }))
            .sort((a, b) => {
              if (a.featured !== b.featured) return a.featured ? -1 : 1;
              return (
                (b.createdAt?.toMillis?.() ?? 0) -
                (a.createdAt?.toMillis?.() ?? 0)
              );
            })
        );
      }
    } finally {
      if (fetchGen === publicFetchGenRef.current) {
        hasLoadedPublicOnceRef.current = true;
        setLoadingPublic(false);
      }
    }
  }, [isAdmin]);

  const refreshCustomerData = useCallback(async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) {
      setMyOrders([]);
      setMySubscriptions([]);
      setMyRewards(null);
      setMyGiftCards([]);
      setMyReviews([]);
      setMyInquiries([]);
      setMyEventRsvps([]);
      setMyGymMemberships([]);
      return;
    }

    try {
      const [ordSnap, subSnap, gcSnap, revSnap, inqSnap, rsvpSnap, gymSnap] =
        await Promise.all([
          getDocs(
            query(
              collection(db, 'orders'),
              where('userId', '==', uid),
              limit(50)
            )
          ).catch(() => null),
          getDocs(
            query(
              collection(db, 'mealPrepSubscriptions'),
              where('userId', '==', uid),
              limit(25)
            )
          ).catch(() => null),

          getDocs(
            query(
              collection(db, 'giftCards'),
              where('requestedByUid', '==', uid),
              limit(25)
            )
          ).catch(() => null),
          getDocs(
            query(
              collection(db, 'reviews'),
              where('userId', '==', uid),
              limit(25)
            )
          ).catch(() => null),
          getDocs(
            query(
              collection(db, 'cateringInquiries'),
              where('userId', '==', uid),
              limit(25)
            )
          ).catch(() => null),
          getDocs(
            query(
              collection(db, 'eventRsvps'),
              where('userId', '==', uid),
              limit(40)
            )
          ).catch(() => null),
          getDocs(
            query(
              collection(db, 'gymMemberships'),
              where('userId', '==', uid),
              limit(10)
            )
          ).catch(() => null),
        ]);

      if (ordSnap) {
        const list = ordSnap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<CustomerOrder, 'id'>),
          }))
          .sort(
            (a, b) =>
              (b.createdAt?.toMillis?.() ?? 0) -
              (a.createdAt?.toMillis?.() ?? 0)
          );
        setMyOrders(list);
      }
      if (subSnap) {
        const list = subSnap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<MealPrepSubscription, 'id'>),
          }))
          .sort(
            (a, b) =>
              (b.createdAt?.toMillis?.() ?? 0) -
              (a.createdAt?.toMillis?.() ?? 0)
          );
        setMySubscriptions(list);
      }
      if (gcSnap) {
        const list = gcSnap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<GiftCard, 'id'>),
          }))
          .sort(
            (a, b) =>
              (b.createdAt?.toMillis?.() ?? 0) -
              (a.createdAt?.toMillis?.() ?? 0)
          );
        setMyGiftCards(list);
      }
      if (revSnap) {
        const list = revSnap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<CustomerReview, 'id'>),
          }))
          .sort(
            (a, b) =>
              (b.createdAt?.toMillis?.() ?? 0) -
              (a.createdAt?.toMillis?.() ?? 0)
          );
        setMyReviews(list);
      }
      if (inqSnap) {
        const list = inqSnap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<CateringInquiry, 'id'>),
          }))
          .sort(
            (a, b) =>
              (b.createdAt?.toMillis?.() ?? 0) -
              (a.createdAt?.toMillis?.() ?? 0)
          );
        setMyInquiries(list);
      }
      if (rsvpSnap) {
        const list = rsvpSnap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<EventRsvp, 'id'>),
          }))
          .sort((a, b) => a.eventDate.localeCompare(b.eventDate));
        setMyEventRsvps(list);
      }
      if (gymSnap) {
        const list = gymSnap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<GymMembership, 'id'>),
          }))
          .sort(
            (a, b) =>
              (b.updatedAt?.toMillis?.() ?? b.createdAt?.toMillis?.() ?? 0) -
              (a.updatedAt?.toMillis?.() ?? a.createdAt?.toMillis?.() ?? 0)
          );
        setMyGymMemberships(list);
      }
    } catch (err) {
      console.warn('Customer data read notice:', err);
    }
  }, []);

  const refreshAdminData = useCallback(async () => {
    if (!isAdmin) {
      setInquiries([]);
      setCustomers([]);
      setOrders([]);
      setSubscriptions([]);
      setRewardsAccounts([]);
      setGiftCards([]);
      setEventRsvps([]);
      setStaffNotesMap({});
      setRewardAwards([]);
      setAffiliateGyms([]);
      setGymMemberships([]);
      setAdminHealth(createInitialAdminHealth());
      lastOrderDocRef.current = null;
      lastGiftCardDocRef.current = null;
      return;
    }
    setLoadingAdmin(true);
    try {
      const safeFetch = async <T,>(
        key: AdminCollectionKey,
        run: () => Promise<T>
      ): Promise<{ ok: true; data: T } | { ok: false; error: string }> => {
        try {
          const data = await run();
          return { ok: true, data };
        } catch (err) {
          console.warn(`Admin collection "${key}" query error:`, err);
          return { ok: false, error: formatQueryError(err) };
        }
      };

      const [
        inqRes,
        userRes,
        ordRes,
        subRes,
        rewRes,
        gcRes,
        rsvpRes,
        notesRes,
        awardsRes,
        affGymsRes,
        gymMemRes,
      ] = await Promise.all([
        safeFetch('inquiries', () =>
          getDocs(
            query(
              collection(db, 'cateringInquiries'),
              orderBy('createdAt', 'desc'),
              limit(ADMIN_LIMITS.inquiries)
            )
          )
        ),
        safeFetch('customers', () =>
          getDocs(query(collection(db, 'users'), limit(ADMIN_LIMITS.customers)))
        ),
        safeFetch('orders', () =>
          getDocs(
            query(
              collection(db, 'orders'),
              orderBy('createdAt', 'desc'),
              limit(ADMIN_LIMITS.orders)
            )
          )
        ),
        safeFetch('subscriptions', () =>
          getDocs(
            query(
              collection(db, 'mealPrepSubscriptions'),
              orderBy('createdAt', 'desc'),
              limit(ADMIN_LIMITS.subscriptions)
            )
          )
        ),
        safeFetch('rewardsAccounts', () =>
          getDocs(
            query(
              collection(db, 'rewardsAccounts'),
              limit(ADMIN_LIMITS.rewardsAccounts)
            )
          )
        ),
        safeFetch('giftCards', () =>
          getDocs(
            query(
              collection(db, 'giftCards'),
              orderBy('createdAt', 'desc'),
              limit(ADMIN_LIMITS.giftCards)
            )
          )
        ),
        safeFetch('eventRsvps', () =>
          getDocs(
            query(
              collection(db, 'eventRsvps'),
              orderBy('createdAt', 'desc'),
              limit(ADMIN_LIMITS.eventRsvps)
            )
          )
        ),
        safeFetch('staffNotes', () =>
          getDocs(
            query(collection(db, 'staffNotes'), limit(ADMIN_LIMITS.staffNotes))
          )
        ),
        safeFetch('rewardAwards', () =>
          getDocs(
            query(
              collection(db, 'rewardAwards'),
              limit(ADMIN_LIMITS.rewardAwards)
            )
          )
        ),
        safeFetch('affiliateGyms', () =>
          getDocs(
            query(
              collection(db, 'affiliateGyms'),
              limit(ADMIN_LIMITS.affiliateGyms)
            )
          )
        ),
        safeFetch('gymMemberships', () =>
          getDocs(
            query(
              collection(db, 'gymMemberships'),
              orderBy('updatedAt', 'desc'),
              limit(ADMIN_LIMITS.gymMemberships)
            )
          )
        ),
      ]);

      const nextHealth = createInitialAdminHealth();

      if (inqRes.ok) {
        setInquiries(
          inqRes.data.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<CateringInquiry, 'id'>),
          }))
        );
        nextHealth.inquiries = {
          loaded: inqRes.data.docs.length,
          limit: ADMIN_LIMITS.inquiries,
          truncated: inqRes.data.docs.length >= ADMIN_LIMITS.inquiries,
          error: null,
        };
      } else {
        nextHealth.inquiries.error = inqRes.error;
      }

      if (userRes.ok) {
        setCustomers(userRes.data.docs.map((d) => d.data() as UserProfile));
        nextHealth.customers = {
          loaded: userRes.data.docs.length,
          limit: ADMIN_LIMITS.customers,
          truncated: userRes.data.docs.length >= ADMIN_LIMITS.customers,
          error: null,
        };
      } else {
        nextHealth.customers.error = userRes.error;
      }

      if (ordRes.ok) {
        const docs = ordRes.data.docs;
        lastOrderDocRef.current = docs.length > 0 ? docs[docs.length - 1] : null;
        setOrders(
          docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<CustomerOrder, 'id'>),
          }))
        );
        nextHealth.orders = {
          loaded: docs.length,
          limit: ADMIN_LIMITS.orders,
          truncated: docs.length >= ADMIN_LIMITS.orders,
          error: null,
        };
      } else {
        nextHealth.orders.error = ordRes.error;
      }

      if (subRes.ok) {
        setSubscriptions(
          subRes.data.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<MealPrepSubscription, 'id'>),
          }))
        );
        nextHealth.subscriptions = {
          loaded: subRes.data.docs.length,
          limit: ADMIN_LIMITS.subscriptions,
          truncated: subRes.data.docs.length >= ADMIN_LIMITS.subscriptions,
          error: null,
        };
      } else {
        nextHealth.subscriptions.error = subRes.error;
      }

      if (rewRes.ok) {
        setRewardsAccounts(
          rewRes.data.docs.map((d) => d.data() as RewardsAccount)
        );
        nextHealth.rewardsAccounts = {
          loaded: rewRes.data.docs.length,
          limit: ADMIN_LIMITS.rewardsAccounts,
          truncated: rewRes.data.docs.length >= ADMIN_LIMITS.rewardsAccounts,
          error: null,
        };
      } else {
        nextHealth.rewardsAccounts.error = rewRes.error;
      }

      if (gcRes.ok) {
        const docs = gcRes.data.docs;
        lastGiftCardDocRef.current =
          docs.length > 0 ? docs[docs.length - 1] : null;
        setGiftCards(
          docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<GiftCard, 'id'>),
          }))
        );
        nextHealth.giftCards = {
          loaded: docs.length,
          limit: ADMIN_LIMITS.giftCards,
          truncated: docs.length >= ADMIN_LIMITS.giftCards,
          error: null,
        };
      } else {
        nextHealth.giftCards.error = gcRes.error;
      }

      if (rsvpRes.ok) {
        setEventRsvps(
          rsvpRes.data.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<EventRsvp, 'id'>),
          }))
        );
        nextHealth.eventRsvps = {
          loaded: rsvpRes.data.docs.length,
          limit: ADMIN_LIMITS.eventRsvps,
          truncated: rsvpRes.data.docs.length >= ADMIN_LIMITS.eventRsvps,
          error: null,
        };
      } else {
        nextHealth.eventRsvps.error = rsvpRes.error;
      }

      if (notesRes.ok) {
        const nextMap: Record<string, string> = {};
        notesRes.data.docs.forEach((d) => {
          const data = d.data() as Omit<StaffNote, 'id'>;
          if (typeof data.note === 'string') {
            nextMap[d.id] = data.note;
          }
        });
        setStaffNotesMap(nextMap);
        nextHealth.staffNotes = {
          loaded: notesRes.data.docs.length,
          limit: ADMIN_LIMITS.staffNotes,
          truncated: notesRes.data.docs.length >= ADMIN_LIMITS.staffNotes,
          error: null,
        };
      } else {
        nextHealth.staffNotes.error = notesRes.error;
      }

      if (awardsRes.ok) {
        setRewardAwards(
          awardsRes.data.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<RewardAward, 'id'>),
          }))
        );
        nextHealth.rewardAwards = {
          loaded: awardsRes.data.docs.length,
          limit: ADMIN_LIMITS.rewardAwards,
          truncated: awardsRes.data.docs.length >= ADMIN_LIMITS.rewardAwards,
          error: null,
        };
      } else {
        nextHealth.rewardAwards.error = awardsRes.error;
      }

      if (affGymsRes.ok) {
        setAffiliateGyms(
          affGymsRes.data.docs.map((d) => ({
            id: d.id as GymAffiliateId,
            ...(d.data() as Omit<AffiliateGymConfig, 'id'>),
          }))
        );
        nextHealth.affiliateGyms = {
          loaded: affGymsRes.data.docs.length,
          limit: ADMIN_LIMITS.affiliateGyms,
          truncated: affGymsRes.data.docs.length >= ADMIN_LIMITS.affiliateGyms,
          error: null,
        };
      } else {
        nextHealth.affiliateGyms.error = affGymsRes.error;
      }

      if (gymMemRes.ok) {
        setGymMemberships(
          gymMemRes.data.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<GymMembership, 'id'>),
          }))
        );
        nextHealth.gymMemberships = {
          loaded: gymMemRes.data.docs.length,
          limit: ADMIN_LIMITS.gymMemberships,
          truncated: gymMemRes.data.docs.length >= ADMIN_LIMITS.gymMemberships,
          error: null,
        };
      } else {
        nextHealth.gymMemberships.error = gymMemRes.error;
      }

      setAdminHealth(nextHealth);
    } finally {
      setLoadingAdmin(false);
    }
  }, [isAdmin]);

  const loadMoreOrders = useCallback(async () => {
    if (!isAdmin || !lastOrderDocRef.current || loadingMoreOrders) return;
    setLoadingMoreOrders(true);
    try {
      const snap = await getDocs(
        query(
          collection(db, 'orders'),
          orderBy('createdAt', 'desc'),
          startAfter(lastOrderDocRef.current),
          limit(ADMIN_LIMITS.orders)
        )
      );
      const docs = snap.docs;
      if (docs.length > 0) {
        lastOrderDocRef.current = docs[docs.length - 1];
      }
      const nextItems = docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CustomerOrder, 'id'>),
      }));
      let totalLoaded = orders.length;
      setOrders((prev) => {
        const seen = new Set(prev.map((o) => o.id));
        const merged = [...prev];
        nextItems.forEach((item) => {
          if (!seen.has(item.id)) merged.push(item);
        });
        totalLoaded = merged.length;
        return merged;
      });
      setAdminHealth((prev) => ({
        ...prev,
        orders: {
          ...prev.orders,
          loaded: totalLoaded,
          truncated: docs.length >= ADMIN_LIMITS.orders,
          error: null,
        },
      }));
    } catch (err) {
      setAdminHealth((prev) => ({
        ...prev,
        orders: { ...prev.orders, error: formatQueryError(err) },
      }));
    } finally {
      setLoadingMoreOrders(false);
    }
  }, [isAdmin, loadingMoreOrders, orders.length]);

  const loadMoreGiftCards = useCallback(async () => {
    if (!isAdmin || !lastGiftCardDocRef.current || loadingMoreGiftCards) return;
    setLoadingMoreGiftCards(true);
    try {
      const snap = await getDocs(
        query(
          collection(db, 'giftCards'),
          orderBy('createdAt', 'desc'),
          startAfter(lastGiftCardDocRef.current),
          limit(ADMIN_LIMITS.giftCards)
        )
      );
      const docs = snap.docs;
      if (docs.length > 0) {
        lastGiftCardDocRef.current = docs[docs.length - 1];
      }
      const nextItems = docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<GiftCard, 'id'>),
      }));
      let totalLoaded = giftCards.length;
      setGiftCards((prev) => {
        const seen = new Set(prev.map((g) => g.id));
        const merged = [...prev];
        nextItems.forEach((item) => {
          if (!seen.has(item.id)) merged.push(item);
        });
        totalLoaded = merged.length;
        return merged;
      });
      setAdminHealth((prev) => ({
        ...prev,
        giftCards: {
          ...prev.giftCards,
          loaded: totalLoaded,
          truncated: docs.length >= ADMIN_LIMITS.giftCards,
          error: null,
        },
      }));
    } catch (err) {
      setAdminHealth((prev) => ({
        ...prev,
        giftCards: { ...prev.giftCards, error: formatQueryError(err) },
      }));
    } finally {
      setLoadingMoreGiftCards(false);
    }
  }, [isAdmin, loadingMoreGiftCards, giftCards.length]);

  const getStaffNote = useCallback(
    (
      targetCollection: StaffNoteTarget,
      targetId: string,
      legacyFallback?: string | null
    ): string => {
      const key = getStaffNoteDocId(targetCollection, targetId);
      if (Object.prototype.hasOwnProperty.call(staffNotesMap, key)) {
        return staffNotesMap[key];
      }
      return legacyFallback ?? '';
    },
    [staffNotesMap]
  );

  const persistPrivateStaffNote = useCallback(
    async (
      targetCollection: StaffNoteTarget,
      targetId: string,
      rawNote: string,
      stripLegacyParent = true
    ) => {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error('Admin sign-in required.');
      const noteId = getStaffNoteDocId(targetCollection, targetId);
      const noteRef = doc(db, 'staffNotes', noteId);
      const cleanNote = clampText(rawNote, LIMITS.adminNotes);

      const existingSnap = await getDoc(noteRef);
      if (!cleanNote) {
        if (existingSnap.exists()) {
          await deleteDoc(noteRef);
        }
        setStaffNotesMap((prev) => {
          const next = { ...prev };
          delete next[noteId];
          return next;
        });
      } else if (existingSnap.exists()) {
        await updateDoc(noteRef, {
          note: cleanNote,
          updatedBy: uid,
          updatedAt: serverTimestamp(),
        });
        setStaffNotesMap((prev) => ({ ...prev, [noteId]: cleanNote }));
      } else {
        await setDoc(noteRef, {
          targetCollection,
          targetId,
          note: cleanNote,
          updatedBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setStaffNotesMap((prev) => ({ ...prev, [noteId]: cleanNote }));
      }

      if (stripLegacyParent) {
        await updateDoc(doc(db, targetCollection, targetId), {
          adminNotes: deleteField(),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    },
    []
  );

  const saveStaffNote = useCallback(
    async (
      targetCollection: StaffNoteTarget,
      targetId: string,
      note: string
    ) => {
      try {
        await persistPrivateStaffNote(targetCollection, targetId, note, true);
        await refreshAdminData();
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.WRITE,
          `staffNotes/${getStaffNoteDocId(targetCollection, targetId)}`
        );
      }
    },
    [persistPrivateStaffNote, refreshAdminData]
  );

  const migrateLegacyAdminNotes = useCallback(async (): Promise<{
    migrated: number;
    cleaned: number;
  }> => {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Admin sign-in required.');

    const targets: Array<{
      col: StaffNoteTarget;
      id: string;
      legacyNote: string;
    }> = [];

    const collect = (
      col: StaffNoteTarget,
      records: Array<{ id: string; adminNotes?: string | null }>
    ) => {
      records.forEach((rec) => {
        if (typeof rec.adminNotes === 'string' && rec.adminNotes.trim().length > 0) {
          targets.push({ col, id: rec.id, legacyNote: rec.adminNotes.trim() });
        }
      });
    };

    collect('orders', orders);
    collect('cateringInquiries', inquiries);
    collect('giftCards', giftCards);
    collect('mealPrepSubscriptions', subscriptions);

    let migrated = 0;
    let cleaned = 0;

    for (const item of targets) {
      const noteId = getStaffNoteDocId(item.col, item.id);
      const noteRef = doc(db, 'staffNotes', noteId);
      const existingSnap = await getDoc(noteRef);
      if (!existingSnap.exists()) {
        await setDoc(noteRef, {
          targetCollection: item.col,
          targetId: item.id,
          note: clampText(item.legacyNote, LIMITS.adminNotes),
          updatedBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        migrated += 1;
      }
      await updateDoc(doc(db, item.col, item.id), {
        adminNotes: deleteField(),
        updatedAt: serverTimestamp(),
      });
      cleaned += 1;
    }

    await refreshAdminData();
    return { migrated, cleaned };
  }, [orders, inquiries, giftCards, subscriptions, refreshAdminData]);

  const awardOrderPointsAtomic = useCallback(
    async (params: {
      orderId: string;
      orderNumber: string;
      userId: string;
      customerName: string;
      email: string;
      points: number;
    }) => {
      const adminUid = auth.currentUser?.uid;
      if (!adminUid) throw new Error('Admin sign-in required.');
      const pts = Math.max(1, Math.min(5000, Math.round(params.points)));
      const awardId = `order_${params.orderId}`;
      const awardRef = doc(db, 'rewardAwards', awardId);
      const orderRef = doc(db, 'orders', params.orderId);
      const rewardsRef = doc(db, 'rewardsAccounts', params.userId);

      try {
        await runTransaction(db, async (tx) => {
          const [awardSnap, orderSnap, rewardsSnap] = await Promise.all([
            tx.get(awardRef),
            tx.get(orderRef),
            tx.get(rewardsRef),
          ]);

          if (awardSnap.exists()) {
            throw new Error(
              'Loyalty points have already been awarded for this order.'
            );
          }
          if (!orderSnap.exists()) {
            throw new Error('Order record could not be found.');
          }
          const orderData = orderSnap.data() as Omit<CustomerOrder, 'id'>;
          if (
            typeof orderData.pointsAwarded === 'number' &&
            orderData.pointsAwarded > 0
          ) {
            throw new Error(
              'Loyalty points were already recorded on this order.'
            );
          }

          if (orderData.userId !== params.userId || orderData.status === 'cancelled' ||
             !['paid_square','paid_venmo'].includes(orderData.paymentStatus)) throw new Error('Verify payment before awarding points.');
          const existingRewards = rewardsSnap.exists()
            ? (rewardsSnap.data() as RewardsAccount)
            : null;
          const nextBalance = Math.max(
            0,
            (existingRewards?.pointsBalance ?? 0) + pts
          );
          const nextLifetime = Math.max(
            0,
            (existingRewards?.lifetimePoints ?? 0) + pts
          );

          tx.set(rewardsRef, {
            userId: params.userId,
            customerName: clampText(
              params.customerName || existingRewards?.customerName,
              120
            ),
            email: clampText(params.email || existingRewards?.email, 160),
            pointsBalance: nextBalance,
            lifetimePoints: nextLifetime,
            lastNote: clampText(`Order ${params.orderNumber} reward`, 400),
            updatedBy: adminUid,
            updatedAt: serverTimestamp(),
          });

          tx.set(logRef(),entry('Award points',params.orderId));
          tx.set(awardRef, {
            orderId: params.orderId,
            orderNumber: clampText(params.orderNumber, 40),
            userId: params.userId,
            points: pts,
            awardedBy: adminUid,
            createdAt: serverTimestamp(),
          });

          tx.update(orderRef, {
            pointsAwarded: pts,
            updatedAt: serverTimestamp(),
          });
        });

        await refreshAdminData();
        if (params.userId === auth.currentUser?.uid) {
          refreshCustomerData().catch(() => {});
        }
      } catch (error) {
        if (
          error instanceof Error &&
          (error.message.includes('already been awarded') ||
            error.message.includes('already recorded') ||
            error.message.includes('could not be found'))
        ) {
          throw error;
        }
        handleFirestoreError(error, OperationType.WRITE, `rewardAwards/${awardId}`);
      }
    },
    [refreshAdminData, refreshCustomerData]
  );

  useEffect(() => {
    if (!authReady) return;
    refreshPublicData().catch(() => {});
  }, [authReady, isAdmin, refreshPublicData]);

  useEffect(() => {
    const nextUid = user?.uid ?? null;
    if (prevCustomerUidRef.current !== nextUid) {
      prevCustomerUidRef.current = nextUid;
      setMyOrders([]);
      setMySubscriptions([]);
      setMyGiftCards([]);
      setMyReviews([]);
      setMyInquiries([]);
      setMyEventRsvps([]);
      setMyGymMemberships([]);
    }
    if (!authReady || !nextUid) return;
    refreshCustomerData().catch(() => {});
  }, [authReady, user?.uid, refreshCustomerData]);

  useEffect(() => {
    if (!isAdmin) {
      refreshAdminData().catch(() => {});
      return;
    }
    if (!authReady) return;
    refreshAdminData().catch(() => {});
  }, [authReady, isAdmin, refreshAdminData]);

  // Menu CRUD
  const createMenuItem = useCallback(
    async (draft: MenuItemDraft) => {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error('Admin sign-in required.');
      const id = sanitizeId('item');
      const payload = {
        name: clampText(draft.name, LIMITS.menuName),
        category: draft.category,
        description: clampText(draft.description, LIMITS.menuDescription),
        priceCents:
          typeof draft.priceCents === 'number' && Number.isFinite(draft.priceCents)
            ? Math.round(draft.priceCents)
            : null,
        priceLabel: clampText(draft.priceLabel, LIMITS.priceLabel),
        ingredients: clampText(draft.ingredients, LIMITS.ingredients),
        allergens: clampText(draft.allergens, 300),
        dietaryTags: Array.isArray(draft.dietaryTags)
          ? Array.from(
              new Set(
                draft.dietaryTags.filter((tag): tag is DietaryTag =>
                  DIETARY_TAGS.includes(tag)
                )
              )
            )
          : [],
        nutrition: draft.nutrition
          ? {
              calories: draft.nutrition.calories ?? null,
              proteinGrams: draft.nutrition.proteinGrams ?? null,
              carbsGrams: draft.nutrition.carbsGrams ?? null,
              fatGrams: draft.nutrition.fatGrams ?? null,
              fiberGrams: draft.nutrition.fiberGrams ?? null,
              verified: Boolean(draft.nutrition.verified),
            }
          : null,
        imageUrl: clampText(draft.imageUrl, LIMITS.url),
        status: draft.status,
        availability: draft.availability,
        featured: Boolean(draft.featured),
        sortOrder: Number.isFinite(draft.sortOrder) ? draft.sortOrder : 0,
        isDevelopmentSample: Boolean(draft.isDevelopmentSample),
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await record('save',doc(db, 'menuItems', id), payload);
        await refreshPublicData();
        return id;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `menuItems/${id}`);
        throw error;
      }
    },
    [refreshPublicData]
  );

  const updateMenuItem = useCallback(
    async (id: string, draft: Partial<MenuItemDraft>) => {
      const updates: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (draft.name !== undefined) updates.name = clampText(draft.name, LIMITS.menuName);
      if (draft.category !== undefined) updates.category = draft.category;
      if (draft.description !== undefined)
        updates.description = clampText(draft.description, LIMITS.menuDescription);
      if (draft.priceCents !== undefined)
        updates.priceCents =
          typeof draft.priceCents === 'number' && Number.isFinite(draft.priceCents)
            ? Math.round(draft.priceCents)
            : null;
      if (draft.priceLabel !== undefined)
        updates.priceLabel = clampText(draft.priceLabel, LIMITS.priceLabel);
      if (draft.ingredients !== undefined)
        updates.ingredients = clampText(draft.ingredients, LIMITS.ingredients);
      if (draft.allergens !== undefined)
        updates.allergens = clampText(draft.allergens, 300);
      if (draft.dietaryTags !== undefined)
        updates.dietaryTags = Array.isArray(draft.dietaryTags)
          ? Array.from(
              new Set(
                draft.dietaryTags.filter((tag): tag is DietaryTag =>
                  DIETARY_TAGS.includes(tag)
                )
              )
            )
          : [];
      if (draft.nutrition !== undefined) updates.nutrition = draft.nutrition;
      if (draft.imageUrl !== undefined)
        updates.imageUrl = clampText(draft.imageUrl, LIMITS.url);
      if (draft.status !== undefined) updates.status = draft.status;
      if (draft.availability !== undefined) updates.availability = draft.availability;
      if (draft.featured !== undefined) updates.featured = Boolean(draft.featured);
      if (draft.sortOrder !== undefined) updates.sortOrder = draft.sortOrder;
      if (draft.isDevelopmentSample !== undefined)
        updates.isDevelopmentSample = Boolean(draft.isDevelopmentSample);

      try {
        if (firestoreMenuCountRef.current === 0) {
          await ensureShopCatalogSeeded();
        }
        await record('edit',doc(db, 'menuItems', id), updates);
        await refreshPublicData();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `menuItems/${id}`);
      }
    },
    [ensureShopCatalogSeeded, refreshPublicData]
  );

  const deleteMenuItem = useCallback(
    async (id: string) => {
      try {
        if (firestoreMenuCountRef.current === 0) {
          await ensureShopCatalogSeeded();
        }
        await record('remove',doc(db, 'menuItems', id));
        await refreshPublicData();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `menuItems/${id}`);
      }
    },
    [ensureShopCatalogSeeded, refreshPublicData]
  );

  const setBulkMenuStockQuantities = useCallback(
    async (updates: Record<string, number | null>) => {
      if (!auth.currentUser?.uid) throw new Error('Admin sign-in required.');
      try {
        if (firestoreMenuCountRef.current === 0) {
          await ensureShopCatalogSeeded();
        }
        await runTransaction(db, async (tx) => {
          const snap = await tx.get(live);
          const current: Cycle = snap.exists()
            ? { ...emptyCycle, ...(snap.data() as Partial<Cycle>) }
            : { ...emptyCycle };
          const nextStock: Record<string, number> = { ...(current.stock || {}) };
          Object.entries(updates).forEach(([itemId, qty]) => {
            if (qty === null || !Number.isFinite(qty)) {
              delete nextStock[itemId];
            } else {
              nextStock[itemId] = Math.max(0, Math.min(99999, Math.round(qty)));
            }
          });
          tx.set(live, {
            ...current,
            stock: nextStock,
            revision: crypto.randomUUID(),
          });
          tx.set(
            logRef(),
            entry('Update menu item quantities', 'operations/live')
          );
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, 'operations/live');
      }
    },
    [ensureShopCatalogSeeded]
  );

  const setMenuStockQuantity = useCallback(
    async (itemId: string, qty: number | null) => {
      await setBulkMenuStockQuantities({ [itemId]: qty });
    },
    [setBulkMenuStockQuantities]
  );

  const importShopMenu = useCallback(
    async (options?: { startingQty?: number; overwriteExisting?: boolean }) => {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error('Admin sign-in required.');

      const startingQty = Math.max(
        0,
        Math.min(
          99999,
          Math.round(options?.startingQty ?? DEFAULT_SHOP_STARTING_QTY)
        )
      );
      const overwriteExisting = Boolean(options?.overwriteExisting);

      const existingSnap = await getDocs(
        query(collection(db, 'menuItems'), limit(250))
      );
      const existingById = new Set<string>();
      const existingIdByName = new Map<string, string>();
      existingSnap.docs.forEach((d) => {
        existingById.add(d.id);
        const nm = String(d.data()?.name || '')
          .trim()
          .toLowerCase();
        if (nm) existingIdByName.set(nm, d.id);
      });

      let imported = 0;
      let updated = 0;
      let skipped = 0;
      const stockUpdates: Record<string, number> = {};

      type Op =
        | { kind: 'create'; id: string; data: Record<string, unknown> }
        | { kind: 'update'; id: string; data: Record<string, unknown> };
      const ops: Op[] = [];

      for (const item of SIMPLY_KATES_SHOP_MENU) {
        const normalizedName = item.name.trim().toLowerCase();
        const existingId = existingById.has(item.id)
          ? item.id
          : existingIdByName.get(normalizedName);

        const baseFields = {
          name: clampText(item.name, LIMITS.menuName),
          category: item.category,
          description: clampText(item.description, LIMITS.menuDescription),
          priceCents: item.priceCents,
          priceLabel: '',
          ingredients: clampText(item.ingredients || '', LIMITS.ingredients),
          allergens: '',
          dietaryTags: item.dietaryTags,
          nutrition: item.nutrition
            ? {
                calories: item.nutrition.calories ?? null,
                proteinGrams: item.nutrition.proteinGrams ?? null,
                carbsGrams: item.nutrition.carbsGrams ?? null,
                fatGrams: item.nutrition.fatGrams ?? null,
                fiberGrams: item.nutrition.fiberGrams ?? null,
                verified: Boolean(item.nutrition.verified),
              }
            : null,
          imageUrl: clampText(item.imageUrl, LIMITS.url),
          status: 'published' as const,
          availability: 'available' as const,
          featured: Boolean(item.featured),
          sortOrder: item.sortOrder,
          isDevelopmentSample: false,
        };

        if (!existingId) {
          ops.push({
            kind: 'create',
            id: item.id,
            data: {
              ...baseFields,
              createdBy: uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            },
          });
          stockUpdates[item.id] = startingQty;
          imported += 1;
        } else if (overwriteExisting) {
          ops.push({
            kind: 'update',
            id: existingId,
            data: {
              ...baseFields,
              updatedAt: serverTimestamp(),
            },
          });
          stockUpdates[existingId] = startingQty;
          updated += 1;
        } else {
          stockUpdates[existingId] = startingQty;
          skipped += 1;
        }
      }

      try {
        const CHUNK_SIZE = 20;
        for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
          const chunk = ops.slice(i, i + CHUNK_SIZE);
          const batch = writeBatch(db);
          chunk.forEach((op) => {
            const ref = doc(db, 'menuItems', op.id);
            if (op.kind === 'create') {
              batch.set(ref, op.data);
            } else {
              batch.update(ref, op.data);
            }
          });
          if (i + CHUNK_SIZE >= ops.length) {
            batch.set(
              logRef(),
              entry(
                `Imported ${imported} shop menu item(s) (qty ${startingQty} each)`,
                'menuItems'
              )
            );
          }
          await batch.commit();
        }

        if (Object.keys(stockUpdates).length > 0) {
          await runTransaction(db, async (tx) => {
            const snap = await tx.get(live);
            const current: Cycle = snap.exists()
              ? { ...emptyCycle, ...(snap.data() as Partial<Cycle>) }
              : { ...emptyCycle };
            const nextStock: Record<string, number> = {
              ...(current.stock || {}),
            };
            Object.entries(stockUpdates).forEach(([id, qty]) => {
              if (overwriteExisting || !Object.hasOwn(nextStock, id)) {
                nextStock[id] = qty;
              }
            });
            tx.set(live, {
              ...current,
              stock: nextStock,
              revision: crypto.randomUUID(),
            });
            tx.set(
              logRef(),
              entry(
                `Initialized starting qty (${startingQty}) for shop menu`,
                'operations/live'
              )
            );
          });
        }

        await refreshPublicData();
        return {
          imported,
          updated,
          skipped,
          total: SIMPLY_KATES_SHOP_MENU.length,
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'menuItems');
        throw error;
      }
    },
    [refreshPublicData]
  );

  importShopMenuRef.current = importShopMenu;

  // Events CRUD
  const createEvent = useCallback(
    async (draft: EventDraft) => {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error('Admin sign-in required.');
      const id = sanitizeId('evt');
      const payload = {
        title: clampText(draft.title, LIMITS.eventTitle),
        eventType: draft.eventType,
        date: draft.date,
        startTime: clampText(draft.startTime, LIMITS.timeLabel),
        endTime: clampText(draft.endTime, LIMITS.timeLabel),
        locationName: clampText(draft.locationName, LIMITS.locationName),
        locationAddress: clampText(draft.locationAddress, LIMITS.locationAddress),
        description: clampText(draft.description, LIMITS.eventDescription),
        imageUrl: clampText(draft.imageUrl, LIMITS.url),
        status: draft.status,
        preorderEnabled: Boolean(draft.preorderEnabled),
        isDevelopmentSample: Boolean(draft.isDevelopmentSample),
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await record('save',doc(db, 'events', id), payload);
        await refreshPublicData();
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `events/${id}`);
      }
    },
    [refreshPublicData]
  );

  const updateEvent = useCallback(
    async (id: string, draft: Partial<EventDraft>) => {
      const updates: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (draft.title !== undefined) updates.title = clampText(draft.title, LIMITS.eventTitle);
      if (draft.eventType !== undefined) updates.eventType = draft.eventType;
      if (draft.date !== undefined) updates.date = draft.date;
      if (draft.startTime !== undefined)
        updates.startTime = clampText(draft.startTime, LIMITS.timeLabel);
      if (draft.endTime !== undefined)
        updates.endTime = clampText(draft.endTime, LIMITS.timeLabel);
      if (draft.locationName !== undefined)
        updates.locationName = clampText(draft.locationName, LIMITS.locationName);
      if (draft.locationAddress !== undefined)
        updates.locationAddress = clampText(draft.locationAddress, LIMITS.locationAddress);
      if (draft.description !== undefined)
        updates.description = clampText(draft.description, LIMITS.eventDescription);
      if (draft.imageUrl !== undefined)
        updates.imageUrl = clampText(draft.imageUrl, LIMITS.url);
      if (draft.status !== undefined) updates.status = draft.status;
      if (draft.preorderEnabled !== undefined)
        updates.preorderEnabled = Boolean(draft.preorderEnabled);
      if (draft.isDevelopmentSample !== undefined)
        updates.isDevelopmentSample = Boolean(draft.isDevelopmentSample);

      try {
        await record('edit',doc(db, 'events', id), updates);
        await refreshPublicData();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `events/${id}`);
      }
    },
    [refreshPublicData]
  );

  const deleteEvent = useCallback(
    async (id: string) => {
      try {
        await record('remove',doc(db, 'events', id));
        await refreshPublicData();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `events/${id}`);
      }
    },
    [refreshPublicData]
  );

  // Catering Inquiries
  const submitCateringInquiry = useCallback(
    async (draft: CateringInquiryDraft): Promise<string> => {
      const id = sanitizeId('inq');
      const payload = {
        customerName: clampText(draft.customerName, LIMITS.customerName),
        email: clampText(draft.email, LIMITS.email),
        phone: clampText(draft.phone, LIMITS.phone),
        eventType: clampText(draft.eventType, LIMITS.eventType),
        eventDate: draft.eventDate,
        guestCount: Math.round(draft.guestCount),
        eventLocation: clampText(draft.eventLocation, LIMITS.locationAddress),
        additionalRequests: clampText(
          draft.additionalRequests,
          LIMITS.additionalRequests
        ),
        status: 'new' as const,
        userId: user?.uid ?? null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'cateringInquiries', id), payload);
        if (user?.uid) {
          refreshCustomerData().catch(() => {});
        }
        if (isAdmin) {
          refreshAdminData().catch(() => {});
        }
        return id;
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `cateringInquiries/${id}`
        );
      }
    },
    [user, isAdmin, refreshCustomerData, refreshAdminData]
  );

  const updateInquiry = useCallback(
    async (
      id: string,
      updates: {
        status: InquiryStatus;
        adminNotes?: string;
        quotedAmountCents?: number | null;
        depositAmountCents?: number | null;
        proposalSummary?: string;
        paymentStatus?: CateringPaymentStatus | null;
      }
    ) => {
      const payload: Record<string, unknown> = {
        status: updates.status,
        updatedAt: serverTimestamp(),
      };
      if (updates.adminNotes !== undefined) {
        payload.adminNotes = deleteField();
      }
      if (updates.quotedAmountCents !== undefined) {
        payload.quotedAmountCents =
          typeof updates.quotedAmountCents === 'number' &&
          Number.isFinite(updates.quotedAmountCents) &&
          updates.quotedAmountCents >= 0
            ? Math.min(50000000, Math.round(updates.quotedAmountCents))
            : null;
      }
      if (updates.depositAmountCents !== undefined) {
        payload.depositAmountCents =
          typeof updates.depositAmountCents === 'number' &&
          Number.isFinite(updates.depositAmountCents) &&
          updates.depositAmountCents >= 0
            ? Math.min(50000000, Math.round(updates.depositAmountCents))
            : null;
      }
      if (updates.proposalSummary !== undefined) {
        payload.proposalSummary = clampText(updates.proposalSummary, 2000);
      }
      if (updates.paymentStatus !== undefined) {
        payload.paymentStatus = updates.paymentStatus;
      }
      try {
        if (updates.adminNotes !== undefined) {
          await persistPrivateStaffNote(
            'cateringInquiries',
            id,
            updates.adminNotes,
            false
          );
        }
        await record('edit',doc(db, 'cateringInquiries', id), payload);
        await refreshAdminData();
        if (user?.uid) refreshCustomerData().catch(() => {});
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.UPDATE,
          `cateringInquiries/${id}`
        );
      }
    },
    [user, persistPrivateStaffNote, refreshAdminData, refreshCustomerData]
  );

  const deleteInquiry = useCallback(
    async (id: string) => {
      try {
        await record('remove',doc(db, 'cateringInquiries', id));
        await deleteDoc(
          doc(db, 'staffNotes', getStaffNoteDocId('cateringInquiries', id))
        ).catch(() => {});
        await refreshAdminData();
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.DELETE,
          `cateringInquiries/${id}`
        );
      }
    },
    [refreshAdminData]
  );

  // Site Config
  const saveSiteConfig = useCallback(
    async (updates: Partial<SiteConfig>) => {
      const uid = auth.currentUser?.uid || '';
      const merged: SiteConfig = {
        ...siteConfig,
        ...updates,
        businessName: clampText(
          updates.businessName ?? siteConfig.businessName,
          LIMITS.businessName
        ),
        tagline: clampText(updates.tagline ?? siteConfig.tagline, LIMITS.tagline),
        instagramHandle: clampText(
          updates.instagramHandle ?? siteConfig.instagramHandle,
          LIMITS.socialHandle
        ),
        instagramUrl: clampText(
          updates.instagramUrl ?? siteConfig.instagramUrl,
          LIMITS.socialUrl
        ),
        tiktokUrl: clampText(
          updates.tiktokUrl ?? siteConfig.tiktokUrl,
          LIMITS.socialUrl
        ),
        facebookUrl: clampText(
          updates.facebookUrl ?? siteConfig.facebookUrl,
          LIMITS.socialUrl
        ),
        websiteUrl: clampText(
          updates.websiteUrl ?? siteConfig.websiteUrl,
          LIMITS.socialUrl
        ),
        contactEmail: clampText(
          updates.contactEmail ?? siteConfig.contactEmail,
          LIMITS.email
        ),
        contactPhone: clampText(
          updates.contactPhone ?? siteConfig.contactPhone,
          LIMITS.phone
        ),
        serviceArea: clampText(
          updates.serviceArea ?? siteConfig.serviceArea,
          LIMITS.serviceArea
        ),
        operatingHours: clampText(
          updates.operatingHours ?? siteConfig.operatingHours,
          LIMITS.operatingHours
        ),
        pickupWindows: clampText(
          updates.pickupWindows ?? siteConfig.pickupWindows,
          500
        ),
        aboutStory: clampText(
          updates.aboutStory ?? siteConfig.aboutStory,
          LIMITS.aboutStory
        ),
        mealPrepIntro: clampText(
          updates.mealPrepIntro ?? siteConfig.mealPrepIntro,
          LIMITS.sectionIntro
        ),
        cateringIntro: clampText(
          updates.cateringIntro ?? siteConfig.cateringIntro,
          LIMITS.sectionIntro
        ),
        popUpIntro: clampText(
          updates.popUpIntro ?? siteConfig.popUpIntro,
          LIMITS.sectionIntro
        ),
        policiesNote: clampText(
          updates.policiesNote ?? siteConfig.policiesNote,
          LIMITS.policiesNote
        ),
        venmoUrl: clampText(
          updates.venmoUrl ?? siteConfig.venmoUrl,
          LIMITS.socialUrl
        ),
        stripePaymentLinkUrl: clampText(
          updates.stripePaymentLinkUrl ?? siteConfig.stripePaymentLinkUrl,
          LIMITS.socialUrl
        ),
        paymentInstructions: clampText(
          updates.paymentInstructions ?? siteConfig.paymentInstructions,
          1000
        ),
        askKateEnabled: Boolean(updates.askKateEnabled ?? siteConfig.askKateEnabled),
        orderingEnabled: Boolean(updates.orderingEnabled ?? siteConfig.orderingEnabled),
        updatedBy: uid,
      };
      try {
        const rawHidden =
          updates.hiddenMediaKeys !== undefined
            ? updates.hiddenMediaKeys
            : siteConfig.hiddenMediaKeys ?? [];
        const hiddenMediaKeys = Array.from(
          new Set(
            (Array.isArray(rawHidden) ? rawHidden : [])
              .filter((k): k is string => typeof k === 'string' && k.trim().length > 0)
              .map((k) => k.trim().slice(0, 80))
          )
        ).slice(0, 100);

        await record('save',doc(db, 'siteConfig', 'business'), {
          businessName: merged.businessName,
          tagline: merged.tagline,
          instagramHandle: merged.instagramHandle,
          instagramUrl: merged.instagramUrl,
          tiktokUrl: merged.tiktokUrl,
          facebookUrl: merged.facebookUrl,
          websiteUrl: merged.websiteUrl,
          contactEmail: merged.contactEmail,
          contactPhone: merged.contactPhone,
          serviceArea: merged.serviceArea,
          operatingHours: merged.operatingHours,
          pickupWindows: merged.pickupWindows,
          aboutStory: merged.aboutStory,
          mealPrepIntro: merged.mealPrepIntro,
          cateringIntro: merged.cateringIntro,
          popUpIntro: merged.popUpIntro,
          policiesNote: merged.policiesNote,
          venmoUrl: merged.venmoUrl,
          stripePaymentLinkUrl: merged.stripePaymentLinkUrl,
          paymentInstructions: merged.paymentInstructions,
          heroImageUrl: clampText(merged.heroImageUrl, LIMITS.url),
          logoUrl: clampText(merged.logoUrl, LIMITS.url),
          bannerLogoUrl: clampText(merged.bannerLogoUrl, LIMITS.url),
          menuFlyerUrl: clampText(merged.menuFlyerUrl, LIMITS.url),
          featuredMealImageUrl: clampText(merged.featuredMealImageUrl, LIMITS.url),
          cateringImageUrl: clampText(merged.cateringImageUrl, LIMITS.url),
          popUpImageUrl: clampText(merged.popUpImageUrl, LIMITS.url),
          qrCardImageUrl: clampText(merged.qrCardImageUrl, LIMITS.url),
          botanicalQrImageUrl: clampText(merged.botanicalQrImageUrl, LIMITS.url),
          hiddenMediaKeys,
          askKateEnabled: merged.askKateEnabled,
          orderingEnabled: merged.orderingEnabled,
          updatedBy: uid,
          updatedAt: serverTimestamp(),
        });
        await refreshPublicData();
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.WRITE,
          'siteConfig/business'
        );
      }
    },
    [siteConfig, refreshPublicData]
  );

  // Media Assets
  const createMediaAsset = useCallback(
    async (draft: MediaAssetDraft): Promise<string> => {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error('Admin sign-in required.');
      const id = sanitizeId('media');
      const trimmedUrl = (draft.url ?? '').trim();
      const safeUrl = trimmedUrl.startsWith('data:image/')
        ? trimmedUrl.slice(0, 350000)
        : clampText(trimmedUrl, LIMITS.url);

      try {
        await record('save',doc(db, 'mediaAssets', id), {
          title: clampText(draft.title, LIMITS.assetTitle),
          url: safeUrl,
          category: draft.category,
          altText: clampText(draft.altText || draft.title, LIMITS.altText),
          caption: clampText(draft.caption, 300),
          isVideo: Boolean(draft.isVideo),
          featured: Boolean(draft.featured),
          showInGallery: draft.showInGallery !== false,
          uploadedBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await refreshPublicData();
        return id;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `mediaAssets/${id}`);
      }
    },
    [refreshPublicData]
  );

  const updateMediaAsset = useCallback(
    async (id: string, draft: Partial<MediaAssetDraft>) => {
      const updates: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (draft.title !== undefined) {
        updates.title = clampText(draft.title, LIMITS.assetTitle);
      }
      if (draft.url !== undefined) {
        const trimmedUrl = draft.url.trim();
        updates.url = trimmedUrl.startsWith('data:image/')
          ? trimmedUrl.slice(0, 350000)
          : clampText(trimmedUrl, LIMITS.url);
      }
      if (draft.category !== undefined) updates.category = draft.category;
      if (draft.altText !== undefined) {
        updates.altText = clampText(draft.altText, LIMITS.altText);
      }
      if (draft.caption !== undefined) {
        updates.caption = clampText(draft.caption, 300);
      }
      if (draft.isVideo !== undefined) updates.isVideo = Boolean(draft.isVideo);
      if (draft.featured !== undefined) updates.featured = Boolean(draft.featured);
      if (draft.showInGallery !== undefined) {
        updates.showInGallery = Boolean(draft.showInGallery);
      }
      try {
        await record('edit',doc(db, 'mediaAssets', id), updates);
        await refreshPublicData();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `mediaAssets/${id}`);
      }
    },
    [refreshPublicData]
  );

  const deleteMediaAsset = useCallback(
    async (id: string) => {
      try {
        await record('remove',doc(db, 'mediaAssets', id));
        const refToken = `media:${id}`;
        const slotKeys: Array<keyof SiteConfig> = [
          'heroImageUrl',
          'logoUrl',
          'bannerLogoUrl',
          'menuFlyerUrl',
          'featuredMealImageUrl',
          'cateringImageUrl',
          'popUpImageUrl',
          'qrCardImageUrl',
          'botanicalQrImageUrl',
        ];
        const resetPatch: Partial<SiteConfig> = {};
        let needsSlotReset = false;
        slotKeys.forEach((slotKey) => {
          if (siteConfig[slotKey] === refToken) {
            (resetPatch as Record<string, unknown>)[slotKey] =
              DEFAULT_SITE_CONFIG[slotKey] ?? '';
            needsSlotReset = true;
          }
        });
        if (needsSlotReset) {
          await saveSiteConfig(resetPatch);
        } else {
          await refreshPublicData();
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `mediaAssets/${id}`);
      }
    },
    [siteConfig, saveSiteConfig, refreshPublicData]
  );

  const hideBuiltInMedia = useCallback(
    async (key: string) => {
      const cleanKey = key.trim().slice(0, 80);
      if (!cleanKey) return;
      const current = Array.isArray(siteConfig.hiddenMediaKeys)
        ? siteConfig.hiddenMediaKeys
        : [];
      if (current.includes(cleanKey)) return;
      await saveSiteConfig({ hiddenMediaKeys: [...current, cleanKey] });
    },
    [siteConfig.hiddenMediaKeys, saveSiteConfig]
  );

  const restoreBuiltInMedia = useCallback(
    async (key: string) => {
      const current = Array.isArray(siteConfig.hiddenMediaKeys)
        ? siteConfig.hiddenMediaKeys
        : [];
      await saveSiteConfig({
        hiddenMediaKeys: current.filter((item) => item !== key),
      });
    },
    [siteConfig.hiddenMediaKeys, saveSiteConfig]
  );

  // Phase 2 & 7: Orders & Pop-Up Preorders (defensive catalog/promo estimate verification)
  const submitOrder = useCallback(
    async (draft: OrderDraft): Promise<string> => {
      const id = sanitizeId('ord');
      const orderNumber = generateOrderNumber();

      // Re-resolve item prices against published catalog when present; totals remain estimates pending staff confirmation.
      const menuById = new Map(effectiveMenuItems.map((m) => [m.id, m]));
      const verifiedItems = draft.items.slice(0, 30).map((item) => {
        const catalogItem = menuById.get(item.menuItemId);
        if (!catalogItem || catalogItem.status !== 'published' || catalogItem.isDevelopmentSample ||
            catalogItem.availability === 'sold_out' || !catalogItem.priceCents ||
            catalogItem.priceCents !== item.unitPriceCents || !Number.isInteger(item.quantity) ||
            item.quantity < 1 || item.quantity > 50) throw new Error('Refresh your cart.');
        const qty = item.quantity;
        const resolvedUnitPrice =
          catalogItem !== undefined
            ? typeof catalogItem.priceCents === 'number' &&
              Number.isFinite(catalogItem.priceCents)
              ? Math.max(0, Math.round(catalogItem.priceCents))
              : null
            : typeof item.unitPriceCents === 'number' &&
                Number.isFinite(item.unitPriceCents)
              ? Math.max(0, Math.round(item.unitPriceCents))
              : null;
        const resolvedLabel =
          catalogItem !== undefined
            ? catalogItem.priceLabel
              ? clampText(catalogItem.priceLabel, 40)
              : null
            : item.priceLabel
              ? clampText(item.priceLabel, 40)
              : null;
        return {
          menuItemId: clampText(item.menuItemId, 128),
          name: clampText(catalogItem?.name ?? item.name, 120),
          quantity: qty,
          unitPriceCents: resolvedUnitPrice,
          priceLabel: resolvedLabel,
        };
      });

      const rawSubtotalCents = verifiedItems.reduce(
        (sum, item) =>
          sum +
          (typeof item.unitPriceCents === 'number'
            ? item.unitPriceCents * item.quantity
            : 0),
        0
      );
      const computedHasUnpriced = verifiedItems.some(
        (item) => typeof item.unitPriceCents !== 'number'
      );

      // Re-verify promo code OR approved account-attached gym membership discount
      let promoId: string | null = null;
      let gymMembershipId: string | null = null;
      let resolvedPromoCode: string | null = null;
      let resolvedDiscountCents: number | null = null;
      if (draft.gymMembershipId && draft.gymMembershipId.trim()) {
        if (!user?.uid) {
          throw new Error('Sign in to use your approved gym partner membership discount.');
        }
        const matchedMembership = myGymMemberships.find(
          (m) =>
            m.id === draft.gymMembershipId &&
            m.userId === user.uid &&
            m.status === 'approved' &&
            Boolean(m.approvedCode)
        );
        if (!matchedMembership) {
          throw new Error(
            'Your gym membership discount must be approved on your account before checkout.'
          );
        }
        const gymDiscount = calculateGymDiscountCents(
          matchedMembership,
          rawSubtotalCents
        );
        if (gymDiscount > 0 && matchedMembership.approvedCode) {
          gymMembershipId = matchedMembership.id;
          resolvedPromoCode = clampText(
            matchedMembership.approvedCode.toUpperCase(),
            40
          );
          resolvedDiscountCents = gymDiscount;
        }
      } else if (draft.promoCode && draft.promoCode.trim()) {
        const normalizedCode = draft.promoCode.trim().toUpperCase();
        const todayIso = new Date().toISOString().slice(0, 10);
        const matchedPromo = promoCodes.find(
          (p) => p.active && p.code.toUpperCase() === normalizedCode
        );
        if (matchedPromo) {
          const isExpired =
            Boolean(matchedPromo.expiresAt) &&
            matchedPromo.expiresAt! < todayIso;
          const meetsMinimum =
            !matchedPromo.minSubtotalCents ||
            rawSubtotalCents >= matchedPromo.minSubtotalCents;
          if (!isExpired && meetsMinimum && rawSubtotalCents > 0) {
            const rawDiscount =
              matchedPromo.discountType === 'percent'
                ? Math.round(
                    (rawSubtotalCents *
                      Math.min(100, Math.max(0, matchedPromo.discountValue))) /
                      100
                  )
                : Math.round(Math.max(0, matchedPromo.discountValue));
            const clampedDiscount = Math.min(rawSubtotalCents, rawDiscount);
            if (clampedDiscount > 0) {
              promoId = matchedPromo.id;
              resolvedPromoCode = clampText(matchedPromo.code.toUpperCase(), 40);
              resolvedDiscountCents = clampedDiscount;
            }
          }
        }
      }

      if (rawSubtotalCents < MIN_ORDER_CENTS) {
        throw new Error('All orders require a $50.00 minimum before delivery fees.');
      }

      const fulfillmentMethod: FulfillmentMethod =
        draft.fulfillmentMethod === 'delivery' && draft.orderType !== 'popup_preorder'
          ? 'delivery'
          : 'pickup';

      let normalizedDeliveryAddress: SavedAddress | null = null;
      if (fulfillmentMethod === 'delivery') {
        const addrErr = validateSavedAddress(draft.deliveryAddress, 'Delivery address');
        normalizedDeliveryAddress = normalizeSavedAddress(draft.deliveryAddress);
        if (addrErr || !isCompleteSavedAddress(normalizedDeliveryAddress)) {
          throw new Error(
            addrErr || 'Please enter a complete delivery street, city, state, and 5-digit ZIP code.'
          );
        }
      }

      const pricing = calculateOrderPricing({
        foodSubtotalCents: rawSubtotalCents,
        discountCents: resolvedDiscountCents ?? 0,
        fulfillmentMethod,
        deliveryZip: normalizedDeliveryAddress?.zip ?? null,
      });

      if (fulfillmentMethod === 'delivery' && pricing.deliveryBlocked) {
        throw new Error(
          `This address is outside our ${MAX_DELIVERY_RADIUS_MILES}-mile max delivery radius. Please contact the kitchen in your Inbox to explore options.`
        );
      }

      if (
        draft.orderType !== 'popup_preorder' &&
        draft.preferredDate &&
        isMondayDate(draft.preferredDate) &&
        !isMondayOrderOpen(draft.preferredDate)
      ) {
        throw new Error(
          'Orders for that Monday closed Friday at 11:59 PM. Please select an upcoming open Monday.'
        );
      }

      const estimatedNetSubtotal = pricing.totalCents;

      if (
        estimatedNetSubtotal !== draft.subtotalCents ||
        computedHasUnpriced ||
        draft.items.length > 4 ||
        (draft.promoCode && !promoId && !gymMembershipId) ||
        (draft.gymMembershipId && !gymMembershipId)
      ) {
        throw new Error('Review order totals.');
      }

      const payload: Record<string, unknown> = {
        ...(promoId ? { promoId } : {}),
        ...(gymMembershipId ? { gymMembershipId } : {}),
        orderNumber,
        orderType: draft.orderType,
        fulfillmentMethod,
        deliveryFeeCents: fulfillmentMethod === 'delivery' ? pricing.deliveryFeeCents : 0,
        deliveryAddressLabel:
          fulfillmentMethod === 'delivery'
            ? draft.deliveryAddressLabel || 'custom'
            : null,
        deliveryAddress: normalizedDeliveryAddress,
        deliveryDistanceMiles:
          fulfillmentMethod === 'delivery' && pricing.radius?.miles !== null
            ? pricing.radius?.miles ?? null
            : null,
        deliveryOutsideRadius:
          fulfillmentMethod === 'delivery'
            ? Boolean(pricing.radius?.outsideRadius)
            : false,
        deliveryRadiusVerifiedFromProfile:
          fulfillmentMethod === 'delivery'
            ? Boolean(draft.deliveryRadiusVerifiedFromProfile)
            : false,
        eventId: clampText(draft.eventId, 128),
        eventTitle: clampText(draft.eventTitle, 140),
        customerName: clampText(draft.customerName, LIMITS.customerName),
        email: clampText(draft.email, LIMITS.email),
        phone: clampText(draft.phone, LIMITS.phone),
        preferredDate: clampText(draft.preferredDate, 10),
        pickupWindow: clampText(draft.pickupWindow, 100),
        notes: clampText(draft.notes, 1000),
        items: verifiedItems,
        subtotalCents: estimatedNetSubtotal,
        promoCode: resolvedPromoCode,
        discountCents: resolvedDiscountCents,
        hasUnpricedItems: computedHasUnpriced,
        status: 'pending' as const,
        paymentStatus: 'unpaid' as const,
        userId: user?.uid ?? null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await reserve(id, payload);
        track('order');
        if (user?.uid) refreshCustomerData().catch(() => {});
        if (isAdmin) refreshAdminData().catch(() => {});
        return orderNumber;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `orders/${id}`);
      }
    },
    [effectiveMenuItems, promoCodes, myGymMemberships, user, isAdmin, refreshCustomerData, refreshAdminData]
  );

  const cancelMyOrder = useCallback(
    async (id: string) => {
      try {
        await updateDoc(doc(db, 'orders', id), {
          status: 'cancelled',
          updatedAt: serverTimestamp(),
        });
        await refreshCustomerData();
        if (isAdmin) refreshAdminData().catch(() => {});
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `orders/${id}`);
      }
    },
    [refreshCustomerData, refreshAdminData, isAdmin]
  );

  const updateOrderAdmin = useCallback(
    async (
      id: string,
      updates: {
        status: OrderStatus;
        paymentStatus: PaymentStatus;
      reference?: string; expected?: string;
        adminNotes?: string;
        pointsAwarded?: number | null;
      }
    ) => {
      const payload: Record<string, unknown> = {
        status: updates.status,
        paymentStatus: updates.paymentStatus,
        updatedAt: serverTimestamp(),
      };
      if (updates.adminNotes !== undefined) {
        payload.adminNotes = deleteField();
      }
      if (updates.pointsAwarded !== undefined && updates.pointsAwarded !== null) {
        payload.pointsAwarded = Math.max(0, Math.round(updates.pointsAwarded));
      }
      try {
        if (updates.adminNotes !== undefined) {
          await persistPrivateStaffNote('orders', id, updates.adminNotes, false);
        }
        await reconcile(id,payload,updates.reference,updates.expected);
        await refreshAdminData();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `orders/${id}`);
      }
    },
    [persistPrivateStaffNote, refreshAdminData]
  );

  // Phase 2: Meal Prep Plans & Subscriptions
  const createMealPrepPlan = useCallback(
    async (draft: MealPrepPlanDraft) => {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error('Admin sign-in required.');
      const id = sanitizeId('plan');
      try {
        await record('save',doc(db, 'mealPrepPlans', id), {
          name: clampText(draft.name, 120),
          description: clampText(draft.description, 1000),
          mealsPerWeek: Math.max(1, Math.min(50, Math.round(draft.mealsPerWeek))),
          priceCents:
            typeof draft.priceCents === 'number' &&
            Number.isFinite(draft.priceCents)
              ? Math.round(draft.priceCents)
              : null,
          priceLabel: clampText(draft.priceLabel, 40),
          cadence: draft.cadence,
          highlights: clampText(draft.highlights, 1000),
          status: draft.status,
          sortOrder: Number.isFinite(draft.sortOrder) ? draft.sortOrder : 0,
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await refreshPublicData();
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `mealPrepPlans/${id}`);
      }
    },
    [refreshPublicData]
  );

  const updateMealPrepPlan = useCallback(
    async (id: string, draft: Partial<MealPrepPlanDraft>) => {
      const updates: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (draft.name !== undefined) updates.name = clampText(draft.name, 120);
      if (draft.description !== undefined)
        updates.description = clampText(draft.description, 1000);
      if (draft.mealsPerWeek !== undefined)
        updates.mealsPerWeek = Math.max(1, Math.min(50, Math.round(draft.mealsPerWeek)));
      if (draft.priceCents !== undefined)
        updates.priceCents =
          typeof draft.priceCents === 'number' && Number.isFinite(draft.priceCents)
            ? Math.round(draft.priceCents)
            : null;
      if (draft.priceLabel !== undefined)
        updates.priceLabel = clampText(draft.priceLabel, 40);
      if (draft.cadence !== undefined) updates.cadence = draft.cadence;
      if (draft.highlights !== undefined)
        updates.highlights = clampText(draft.highlights, 1000);
      if (draft.status !== undefined) updates.status = draft.status;
      if (draft.sortOrder !== undefined) updates.sortOrder = draft.sortOrder;

      try {
        await record('edit',doc(db, 'mealPrepPlans', id), updates);
        await refreshPublicData();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `mealPrepPlans/${id}`);
      }
    },
    [refreshPublicData]
  );

  const deleteMealPrepPlan = useCallback(
    async (id: string) => {
      try {
        await record('remove',doc(db, 'mealPrepPlans', id));
        await refreshPublicData();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `mealPrepPlans/${id}`);
      }
    },
    [refreshPublicData]
  );

  const requestMealPrepSubscription = useCallback(
    async (draft: SubscriptionDraft): Promise<string> => {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error('Please sign in to request a meal prep plan.');
      const id = sanitizeId('sub');
      try {
        await setDoc(doc(db, 'mealPrepSubscriptions', id), {
          userId: uid,
          customerName: clampText(draft.customerName, 120),
          email: clampText(draft.email, 160),
          phone: clampText(draft.phone, 40),
          planId: clampText(draft.planId, 128),
          planName: clampText(draft.planName, 120),
          cadence: draft.cadence,
          mealsPerWeek: Math.max(1, Math.min(50, Math.round(draft.mealsPerWeek))),
          startDate: clampText(draft.startDate, 10),
          dietaryNotes: clampText(draft.dietaryNotes, 1000),
          status: 'requested',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await refreshCustomerData();
        if (isAdmin) refreshAdminData().catch(() => {});
        return id;
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `mealPrepSubscriptions/${id}`
        );
      }
    },
    [refreshCustomerData, refreshAdminData, isAdmin]
  );

  const updateMySubscription = useCallback(
    async (
      id: string,
      updates: { status: 'paused' | 'cancelled' | 'requested'; dietaryNotes?: string }
    ) => {
      const payload: Record<string, unknown> = {
        status: updates.status,
        updatedAt: serverTimestamp(),
      };
      if (updates.dietaryNotes !== undefined) {
        payload.dietaryNotes = clampText(updates.dietaryNotes, 1000);
      }
      try {
        await updateDoc(doc(db, 'mealPrepSubscriptions', id), payload);
        await refreshCustomerData();
        if (isAdmin) refreshAdminData().catch(() => {});
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.UPDATE,
          `mealPrepSubscriptions/${id}`
        );
      }
    },
    [refreshCustomerData, refreshAdminData, isAdmin]
  );

  const updateSubscriptionAdmin = useCallback(
    async (
      id: string,
      updates: { status: SubscriptionStatus; adminNotes?: string; startDate?: string }
    ) => {
      try {
        if (updates.adminNotes !== undefined) {
          await persistPrivateStaffNote(
            'mealPrepSubscriptions',
            id,
            updates.adminNotes,
            false
          );
        }
        const payload: Record<string, unknown> = {
          status: updates.status,
          startDate: clampText(updates.startDate, 10),
          updatedAt: serverTimestamp(),
        };
        if (updates.adminNotes !== undefined) {
          payload.adminNotes = deleteField();
        }
        await record('edit',doc(db, 'mealPrepSubscriptions', id), payload);
        await refreshAdminData();
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.UPDATE,
          `mealPrepSubscriptions/${id}`
        );
      }
    },
    [persistPrivateStaffNote, refreshAdminData]
  );

  const deleteSubscription = useCallback(
    async (id: string) => {
      try {
        await record('remove',doc(db, 'mealPrepSubscriptions', id));
        await deleteDoc(
          doc(db, 'staffNotes', getStaffNoteDocId('mealPrepSubscriptions', id))
        ).catch(() => {});
        await refreshAdminData();
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.DELETE,
          `mealPrepSubscriptions/${id}`
        );
      }
    },
    [refreshAdminData]
  );

  // Phase 2: Rewards & Loyalty
  const adjustRewardsPoints = useCallback(
    async (params: {
      userId: string;
      customerName: string;
      email: string;
      deltaPoints: number;
      note: string;
    }) => {
      const adminUid = auth.currentUser?.uid || '';
      const ref = doc(db, 'rewardsAccounts', params.userId);
      try {
        await runTransaction(db,async tx=>{
          const snap=await tx.get(ref)
          const existing=snap.data() as RewardsAccount|undefined
          const {nextBalance,nextLifetime}=adjust(existing?.pointsBalance??0,existing?.lifetimePoints??0,params.deltaPoints)
          tx.set(logRef(),entry('Rewards adjustment '+params.deltaPoints+' pts',ref.path))
          tx.set(ref, {
          userId: params.userId,
          customerName: clampText(params.customerName || existing?.customerName, 120),
          email: clampText(params.email || existing?.email, 160),
          pointsBalance: nextBalance,
          lifetimePoints: nextLifetime,
          lastNote: clampText(params.note, 400),
          updatedBy: adminUid,
          updatedAt: serverTimestamp(),
        });
        });
        await refreshAdminData();
        if (params.userId === auth.currentUser?.uid) {
          refreshCustomerData().catch(() => {});
        }
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.WRITE,
          `rewardsAccounts/${params.userId}`
        );
      }
    },
    [refreshAdminData, refreshCustomerData]
  );

  // Phase 2: Digital Gift Cards
  const submitGiftCardRequest = useCallback(
    async (draft: GiftCardDraft): Promise<string> => {
      const id = sanitizeId('gc');
      const amountCents = Math.round(draft.amountCents);
      try {
        await setDoc(doc(db, 'giftCards', id), {
          requestedByUid: user?.uid ?? null,
          senderName: clampText(draft.senderName, 120),
          senderEmail: clampText(draft.senderEmail, 160),
          recipientName: clampText(draft.recipientName, 120),
          recipientEmail: clampText(draft.recipientEmail, 160),
          amountCents,
          balanceCents: amountCents,
          message: clampText(draft.message, 500),
          status: 'requested',
          paymentStatus: 'unpaid',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        if (user?.uid) refreshCustomerData().catch(() => {});
        if (isAdmin) refreshAdminData().catch(() => {});
        return id;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `giftCards/${id}`);
      }
    },
    [user, isAdmin, refreshCustomerData, refreshAdminData]
  );

  const updateGiftCardAdmin = useCallback(
    async (
      id: string,
      updates: {
        status: GiftCardStatus;
        paymentStatus: GiftCardPaymentStatus;
        balanceCents: number;
        code?: string;
        adminNotes?: string;
      }
    ) => {
      try {
        if (updates.adminNotes !== undefined) {
          await persistPrivateStaffNote(
            'giftCards',
            id,
            updates.adminNotes,
            false
          );
        }
        const payload: Record<string, unknown> = {
          status: updates.status,
          paymentStatus: updates.paymentStatus,
          balanceCents: Math.max(0, Math.round(updates.balanceCents)),
          code: clampText(updates.code, 40),
          updatedAt: serverTimestamp(),
        };
        if (updates.adminNotes !== undefined) {
          payload.adminNotes = deleteField();
        }
        await record('edit',doc(db, 'giftCards', id), payload);
        await refreshAdminData();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `giftCards/${id}`);
      }
    },
    [persistPrivateStaffNote, refreshAdminData]
  );

  const deleteGiftCard = useCallback(
    async (id: string) => {
      try {
        await record('remove',doc(db, 'giftCards', id));
        await deleteDoc(
          doc(db, 'staffNotes', getStaffNoteDocId('giftCards', id))
        ).catch(() => {});
        await refreshAdminData();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `giftCards/${id}`);
      }
    },
    [refreshAdminData]
  );

  // Kitchen Announcements (Phase 3)
  const createAnnouncement = useCallback(
    async (draft: AnnouncementDraft) => {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error('Admin sign-in required.');
      const id = sanitizeId('ann');
      try {
        await record('save',doc(db, 'announcements', id), {
          title: clampText(draft.title, 140),
          message: clampText(draft.message, 1000),
          category: draft.category,
          actionRoute: draft.actionRoute,
          pinned: Boolean(draft.pinned),
          status: draft.status,
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await refreshPublicData();
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `announcements/${id}`
        );
      }
    },
    [refreshPublicData]
  );

  const updateAnnouncement = useCallback(
    async (id: string, draft: Partial<AnnouncementDraft>) => {
      const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (draft.title !== undefined) payload.title = clampText(draft.title, 140);
      if (draft.message !== undefined)
        payload.message = clampText(draft.message, 1000);
      if (draft.category !== undefined) payload.category = draft.category;
      if (draft.actionRoute !== undefined)
        payload.actionRoute = draft.actionRoute;
      if (draft.pinned !== undefined) payload.pinned = Boolean(draft.pinned);
      if (draft.status !== undefined) payload.status = draft.status;
      try {
        await record('edit',doc(db, 'announcements', id), payload);
        await refreshPublicData();
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.UPDATE,
          `announcements/${id}`
        );
      }
    },
    [refreshPublicData]
  );

  const deleteAnnouncement = useCallback(
    async (id: string) => {
      try {
        await record('remove',doc(db, 'announcements', id));
        await refreshPublicData();
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.DELETE,
          `announcements/${id}`
        );
      }
    },
    [refreshPublicData]
  );

  // Phase 4: Promo Codes
  const createPromoCode = useCallback(
    async (draft: PromoCodeDraft) => {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error('Admin sign-in required.');
      const id = sanitizeId('promo');
      const normalizedCode = clampText(
        draft.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, ''),
        32
      );
      try {
        await record('save',doc(db, 'promoCodes', id), {
          code: normalizedCode,
          description: clampText(draft.description, 200),
          discountType: draft.discountType,
          discountValue: Math.round(draft.discountValue),
          minSubtotalCents:
            typeof draft.minSubtotalCents === 'number' && draft.minSubtotalCents > 0
              ? Math.round(draft.minSubtotalCents)
              : null,
          expiresAt: clampText(draft.expiresAt, 10),
          active: Boolean(draft.active),
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await refreshPublicData();
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `promoCodes/${id}`);
      }
    },
    [refreshPublicData]
  );

  const updatePromoCode = useCallback(
    async (id: string, draft: Partial<PromoCodeDraft>) => {
      const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (draft.code !== undefined) {
        payload.code = clampText(
          draft.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, ''),
          32
        );
      }
      if (draft.description !== undefined)
        payload.description = clampText(draft.description, 200);
      if (draft.discountType !== undefined)
        payload.discountType = draft.discountType;
      if (draft.discountValue !== undefined)
        payload.discountValue = Math.round(draft.discountValue);
      if (draft.minSubtotalCents !== undefined)
        payload.minSubtotalCents =
          typeof draft.minSubtotalCents === 'number' && draft.minSubtotalCents > 0
            ? Math.round(draft.minSubtotalCents)
            : null;
      if (draft.expiresAt !== undefined)
        payload.expiresAt = clampText(draft.expiresAt, 10);
      if (draft.active !== undefined) payload.active = Boolean(draft.active);
      try {
        await record('edit',doc(db, 'promoCodes', id), payload);
        await refreshPublicData();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `promoCodes/${id}`);
      }
    },
    [refreshPublicData]
  );

  const deletePromoCode = useCallback(
    async (id: string) => {
      try {
        await record('remove',doc(db, 'promoCodes', id));
        await refreshPublicData();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `promoCodes/${id}`);
      }
    },
    [refreshPublicData]
  );

  // Phase 4: Verified Customer Reviews
  const submitReview = useCallback(
    async (draft: ReviewDraft) => {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error('Sign in required to submit a review.');
      const id = sanitizeId('rev');
      try {
        await setDoc(doc(db, 'reviews', id), {
          userId: uid,
          customerName: clampText(draft.customerName, 80),
          rating: Math.max(1, Math.min(5, Math.round(draft.rating))),
          category: draft.category,
          comment: clampText(draft.comment, 800),
          status: 'pending' as const,
          featured: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await refreshCustomerData();
        if (isAdmin) await refreshPublicData();
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `reviews/${id}`);
      }
    },
    [isAdmin, refreshCustomerData, refreshPublicData]
  );

  const moderateReview = useCallback(
    async (
      id: string,
      updates: { status: ReviewStatus; featured: boolean; adminReply?: string }
    ) => {
      try {
        await record('edit',doc(db, 'reviews', id), {
          status: updates.status,
          featured: Boolean(updates.featured),
          adminReply: clampText(updates.adminReply, 500),
          updatedAt: serverTimestamp(),
        });
        await refreshPublicData();
        if (user?.uid) await refreshCustomerData();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `reviews/${id}`);
      }
    },
    [user, refreshPublicData, refreshCustomerData]
  );

  const deleteReview = useCallback(
    async (id: string) => {
      try {
        await record('remove',doc(db, 'reviews', id));
        await refreshPublicData();
        if (user?.uid) await refreshCustomerData();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `reviews/${id}`);
      }
    },
    [user, refreshPublicData, refreshCustomerData]
  );

  // Phase 5: Pop-Up Event RSVPs
  const submitEventRsvp = useCallback(
    async (draft: EventRsvpDraft): Promise<string> => {
      const id = sanitizeId('rsvp');
      try {
        await setDoc(doc(db, 'eventRsvps', id), {
          eventId: clampText(draft.eventId, 128),
          eventTitle: clampText(draft.eventTitle, 140),
          eventDate: clampText(draft.eventDate, 10),
          customerName: clampText(draft.customerName, 120),
          email: clampText(draft.email, 160),
          partySize: Math.max(1, Math.min(10, Math.round(draft.partySize))),
          userId: user?.uid ?? null,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        track('rsvp'); if (user?.uid) refreshCustomerData().catch(() => {});
        if (isAdmin) refreshAdminData().catch(() => {});
        return id;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `eventRsvps/${id}`);
      }
    },
    [user, isAdmin, refreshCustomerData, refreshAdminData]
  );

  const deleteEventRsvp = useCallback(
    async (id: string) => {
      try {
        await deleteDoc(doc(db, 'eventRsvps', id));
        if (user?.uid) refreshCustomerData().catch(() => {});
        if (isAdmin) refreshAdminData().catch(() => {});
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `eventRsvps/${id}`);
      }
    },
    [user, isAdmin, refreshCustomerData, refreshAdminData]
  );

  // Private Gym Partner Memberships & Admin Approvals
  const submitGymMembership = useCallback(
    async (draft: GymMembershipSubmitDraft) => {
      const uid = auth.currentUser?.uid;
      const email = auth.currentUser?.email?.trim() || '';
      if (!uid || !email) {
        throw new Error('Please sign in to attach a gym membership code to your account.');
      }
      if (!isValidGymAffiliateId(draft.gymId)) {
        throw new Error('Please choose one of our 4 partner gyms.');
      }
      const gym = getGymAffiliateById(draft.gymId);
      if (!gym) throw new Error('Partner gym not found.');

      const normalizedCode = normalizeGymCode(draft.submittedCode);
      if (normalizedCode.length < 2) {
        throw new Error('Please enter the code provided by your gym (at least 2 letters/numbers).');
      }

      const membershipId = getGymMembershipDocId(uid, draft.gymId);
      const ref = doc(db, 'gymMemberships', membershipId);
      const customerName = clampText(
        auth.currentUser?.displayName || email.split('@')[0] || 'Member',
        120
      );
      const cleanNote = clampText(draft.memberNote || '', 300) || null;

      try {
        const existingSnap = await getDoc(ref);
        if (existingSnap.exists()) {
          const existingData = existingSnap.data() as Omit<GymMembership, 'id'>;
          if (existingData.status === 'approved') {
            throw new Error(
              `Your ${gym.name} membership is already approved and active on your account.`
            );
          }
          await updateDoc(ref, {
            submittedCode: normalizedCode,
            memberNote: cleanNote,
            customerName,
            customerEmail: clampText(email, 160),
            status: 'pending',
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            userId: uid,
            customerName,
            customerEmail: clampText(email, 160),
            gymId: draft.gymId,
            gymName: gym.name,
            submittedCode: normalizedCode,
            memberNote: cleanNote,
            status: 'pending',
            approvedCode: null,
            discountType: null,
            discountValue: null,
            minSubtotalCents: null,
            adminNotes: null,
            reviewedBy: null,
            reviewedAt: null,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await refreshCustomerData();
        if (isAdmin) refreshAdminData().catch(() => {});
      } catch (error) {
        if (error instanceof Error && error.message.includes('already approved')) {
          throw error;
        }
        handleFirestoreError(error, OperationType.WRITE, `gymMemberships/${membershipId}`);
      }
    },
    [isAdmin, refreshCustomerData, refreshAdminData]
  );

  const removeMyGymMembership = useCallback(
    async (membershipId: string) => {
      try {
        await deleteDoc(doc(db, 'gymMemberships', membershipId));
        await refreshCustomerData();
        if (isAdmin) refreshAdminData().catch(() => {});
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `gymMemberships/${membershipId}`);
      }
    },
    [isAdmin, refreshCustomerData, refreshAdminData]
  );

  const saveAffiliateGymConfig = useCallback(
    async (draft: AffiliateGymConfigDraft) => {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error('Admin sign-in required.');
      if (!isValidGymAffiliateId(draft.gymId)) {
        throw new Error('Invalid partner gym.');
      }
      const gym = getGymAffiliateById(draft.gymId);
      if (!gym) throw new Error('Partner gym not found.');

      const normalizedCode = normalizeGymCode(draft.code);
      if (normalizedCode.length < 2) {
        throw new Error('Private gym code must be at least 2 characters (letters, numbers, -, _).');
      }
      const value =
        draft.discountType === 'percent'
          ? Math.max(1, Math.min(100, Math.round(draft.discountValue)))
          : Math.max(100, Math.min(500000, Math.round(draft.discountValue)));
      const minSub =
        typeof draft.minSubtotalCents === 'number' && draft.minSubtotalCents > 0
          ? Math.min(5000000, Math.round(draft.minSubtotalCents))
          : null;

      const ref = doc(db, 'affiliateGyms', draft.gymId);
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, {
            gymName: gym.name,
            code: normalizedCode,
            discountType: draft.discountType,
            discountValue: value,
            minSubtotalCents: minSub,
            active: Boolean(draft.active),
            appliesToOnline: Boolean(draft.appliesToOnline),
            appliesToPopups: Boolean(draft.appliesToPopups),
            notes: clampText(draft.notes || '', 500) || null,
            updatedBy: uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            gymId: draft.gymId,
            gymName: gym.name,
            code: normalizedCode,
            discountType: draft.discountType,
            discountValue: value,
            minSubtotalCents: minSub,
            active: Boolean(draft.active),
            appliesToOnline: Boolean(draft.appliesToOnline),
            appliesToPopups: Boolean(draft.appliesToPopups),
            notes: clampText(draft.notes || '', 500) || null,
            updatedBy: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await refreshAdminData();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `affiliateGyms/${draft.gymId}`);
      }
    },
    [refreshAdminData]
  );

  const reviewGymMembershipAdmin = useCallback(
    async (membershipId: string, draft: GymMembershipReviewDraft) => {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error('Admin sign-in required.');
      const ref = doc(db, 'gymMemberships', membershipId);
      const cleanAdminNotes = clampText(draft.adminNotes || '', 500) || null;

      try {
        if (draft.decision === 'approved') {
          const normalizedApprovedCode = normalizeGymCode(draft.approvedCode || '');
          if (normalizedApprovedCode.length < 2) {
            throw new Error('Set an approved gym code before approving this membership.');
          }
          const discountType = draft.discountType === 'fixed' ? 'fixed' : 'percent';
          const discountValue =
            discountType === 'percent'
              ? Math.max(1, Math.min(100, Math.round(draft.discountValue ?? 10)))
              : Math.max(100, Math.min(500000, Math.round(draft.discountValue ?? 500)));
          const minSub =
            typeof draft.minSubtotalCents === 'number' && draft.minSubtotalCents > 0
              ? Math.min(5000000, Math.round(draft.minSubtotalCents))
              : null;

          await updateDoc(ref, {
            status: 'approved',
            approvedCode: normalizedApprovedCode,
            discountType,
            discountValue,
            minSubtotalCents: minSub,
            adminNotes: cleanAdminNotes,
            reviewedBy: uid,
            reviewedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(ref, {
            status: 'denied',
            approvedCode: null,
            discountType: null,
            discountValue: null,
            minSubtotalCents: null,
            adminNotes: cleanAdminNotes,
            reviewedBy: uid,
            reviewedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await refreshAdminData();
        if (user?.uid) refreshCustomerData().catch(() => {});
      } catch (error) {
        if (error instanceof Error && error.message.includes('approved gym code')) {
          throw error;
        }
        handleFirestoreError(error, OperationType.UPDATE, `gymMemberships/${membershipId}`);
      }
    },
    [user?.uid, refreshAdminData, refreshCustomerData]
  );

  const deleteGymMembershipAdmin = useCallback(
    async (membershipId: string) => {
      try {
        await deleteDoc(doc(db, 'gymMemberships', membershipId));
        await refreshAdminData();
        if (user?.uid) refreshCustomerData().catch(() => {});
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `gymMemberships/${membershipId}`);
      }
    },
    [user?.uid, refreshAdminData, refreshCustomerData]
  );

  const cycle=useCycle()
  const value = useMemo<AppDataContextValue>(
    () => ({
      siteConfig: isAdmin ? siteConfig : {...siteConfig,orderingEnabled:siteConfig.orderingEnabled && !cycle.upcoming && !cycle.closed},
      menuItems: isAdmin ? effectiveMenuItems : !cycle.ready || cycle.upcoming || cycle.closed ? [] : effectiveMenuItems.map(m=>cycle.data.stock[m.id]===0?{...m,availability:'sold_out' as const}:m),
      events,
      mediaAssets,
      mealPrepPlans,
      announcements,
      promoCodes,
      reviews,
      myOrders,
      mySubscriptions,
      myRewards,
      myGiftCards,
      myReviews,
      myInquiries,
      myEventRsvps,
      myGymMemberships,
      inquiries,
      customers,
      orders,
      subscriptions,
      rewardsAccounts,
      giftCards,
      eventRsvps,
      staffNotesMap,
      rewardAwards,
      affiliateGyms,
      gymMemberships,
      adminHealth,
      legacyAdminNotesCount,
      loadingPublic,
      loadingAdmin,
      loadingMoreOrders,
      loadingMoreGiftCards,
      refreshPublicData,
      refreshCustomerData,
      refreshAdminData,
      loadMoreOrders,
      loadMoreGiftCards,
      getStaffNote,
      saveStaffNote,
      migrateLegacyAdminNotes,
      awardOrderPointsAtomic,
      createMenuItem,
      updateMenuItem,
      deleteMenuItem,
      setMenuStockQuantity,
      setBulkMenuStockQuantities,
      importShopMenu,
      createEvent,
      updateEvent,
      deleteEvent,
      submitCateringInquiry,
      updateInquiry,
      deleteInquiry,
      saveSiteConfig,
      createMediaAsset,
      updateMediaAsset,
      deleteMediaAsset,
      hideBuiltInMedia,
      restoreBuiltInMedia,
      submitOrder,
      cancelMyOrder,
      updateOrderAdmin,
      createMealPrepPlan,
      updateMealPrepPlan,
      deleteMealPrepPlan,
      requestMealPrepSubscription,
      updateMySubscription,
      updateSubscriptionAdmin,
      deleteSubscription,
      adjustRewardsPoints,
      submitGiftCardRequest,
      updateGiftCardAdmin,
      deleteGiftCard,
      createAnnouncement,
      updateAnnouncement,
      deleteAnnouncement,
      createPromoCode,
      updatePromoCode,
      deletePromoCode,
      submitReview,
      moderateReview,
      deleteReview,
      submitEventRsvp,
      deleteEventRsvp,
      submitGymMembership,
      removeMyGymMembership,
      saveAffiliateGymConfig,
      reviewGymMembershipAdmin,
      deleteGymMembershipAdmin,
    }),
    [
      cycle.ready,cycle.data,cycle.upcoming,cycle.closed,isAdmin,siteConfig,
      effectiveMenuItems,
      events,
      mediaAssets,
      mealPrepPlans,
      announcements,
      promoCodes,
      reviews,
      myOrders,
      mySubscriptions,
      myRewards,
      myGiftCards,
      myReviews,
      myInquiries,
      myEventRsvps,
      myGymMemberships,
      inquiries,
      customers,
      orders,
      subscriptions,
      rewardsAccounts,
      giftCards,
      eventRsvps,
      staffNotesMap,
      rewardAwards,
      affiliateGyms,
      gymMemberships,
      adminHealth,
      legacyAdminNotesCount,
      loadingPublic,
      loadingAdmin,
      loadingMoreOrders,
      loadingMoreGiftCards,
      refreshPublicData,
      refreshCustomerData,
      refreshAdminData,
      loadMoreOrders,
      loadMoreGiftCards,
      getStaffNote,
      saveStaffNote,
      migrateLegacyAdminNotes,
      awardOrderPointsAtomic,
      createMenuItem,
      updateMenuItem,
      deleteMenuItem,
      setMenuStockQuantity,
      setBulkMenuStockQuantities,
      importShopMenu,
      createEvent,
      updateEvent,
      deleteEvent,
      submitCateringInquiry,
      updateInquiry,
      deleteInquiry,
      saveSiteConfig,
      createMediaAsset,
      updateMediaAsset,
      deleteMediaAsset,
      hideBuiltInMedia,
      restoreBuiltInMedia,
      submitOrder,
      cancelMyOrder,
      updateOrderAdmin,
      createMealPrepPlan,
      updateMealPrepPlan,
      deleteMealPrepPlan,
      requestMealPrepSubscription,
      updateMySubscription,
      updateSubscriptionAdmin,
      deleteSubscription,
      adjustRewardsPoints,
      submitGiftCardRequest,
      updateGiftCardAdmin,
      deleteGiftCard,
      createAnnouncement,
      updateAnnouncement,
      deleteAnnouncement,
      createPromoCode,
      updatePromoCode,
      deletePromoCode,
      submitReview,
      moderateReview,
      deleteReview,
      submitEventRsvp,
      deleteEventRsvp,
      submitGymMembership,
      removeMyGymMembership,
      saveAffiliateGymConfig,
      reviewGymMembershipAdmin,
      deleteGymMembershipAdmin,
    ]
  );

  return (
    <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
  );
};

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error('useAppData must be used inside AppDataProvider');
  }
  return ctx;
}

export function useResolvedMediaSrc(src?: string | null): string {
  const ctx = useContext(AppDataContext);
  if (!src) return '';
  if (src.startsWith('media:')) {
    const assetId = src.slice('media:'.length);
    const match = ctx?.mediaAssets.find((item) => item.id === assetId);
    return match ? resolveAssetPath(match.url) : '';
  }
  return resolveAssetPath(src);
}
