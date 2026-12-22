import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { DEFAULT_SITE_CONFIG } from '../lib/constants';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
} from '../lib/firebase';
import { clampText, generateOrderNumber, LIMITS, sanitizeId } from '../lib/validation';
import type {
  Announcement,
  AnnouncementActionRoute,
  AnnouncementCategory,
  CateringInquiry,
  CateringPaymentStatus,
  CustomerOrder,
  CustomerReview,
  EventRsvp,
  EventType,
  GiftCard,
  GiftCardPaymentStatus,
  GiftCardStatus,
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
  RewardsAccount,
  SiteConfig,
  SubscriptionStatus,
  UserProfile,
} from '../types';
import { useAuth } from './AuthContext';

export interface MenuItemDraft {
  name: string;
  category: MenuCategory;
  description: string;
  priceCents?: number | null;
  priceLabel?: string;
  ingredients?: string;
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
  isVideo: boolean;
  featured: boolean;
}

export interface OrderDraft {
  orderType: OrderType;
  eventId?: string;
  eventTitle?: string;
  customerName: string;
  email: string;
  phone: string;
  preferredDate?: string;
  notes?: string;
  items: OrderLineItem[];
  subtotalCents: number;
  promoCode?: string;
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
  inquiries: CateringInquiry[];
  customers: UserProfile[];
  orders: CustomerOrder[];
  subscriptions: MealPrepSubscription[];
  rewardsAccounts: RewardsAccount[];
  giftCards: GiftCard[];
  eventRsvps: EventRsvp[];
  loadingPublic: boolean;
  loadingAdmin: boolean;
  refreshPublicData: () => Promise<void>;
  refreshCustomerData: () => Promise<void>;
  refreshAdminData: () => Promise<void>;
  createMenuItem: (draft: MenuItemDraft) => Promise<void>;
  updateMenuItem: (id: string, draft: Partial<MenuItemDraft>) => Promise<void>;
  deleteMenuItem: (id: string) => Promise<void>;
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
  createMediaAsset: (draft: MediaAssetDraft) => Promise<void>;
  deleteMediaAsset: (id: string) => Promise<void>;
  submitOrder: (draft: OrderDraft) => Promise<string>;
  cancelMyOrder: (id: string) => Promise<void>;
  updateOrderAdmin: (
    id: string,
    updates: {
      status: OrderStatus;
      paymentStatus: PaymentStatus;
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
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export const AppDataProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user, authReady, isAdmin } = useAuth();

  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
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
  const [myGiftCards, setMyGiftCards] = useState<GiftCard[]>([]);
  const [myReviews, setMyReviews] = useState<CustomerReview[]>([]);
  const [myInquiries, setMyInquiries] = useState<CateringInquiry[]>([]);
  const [myEventRsvps, setMyEventRsvps] = useState<EventRsvp[]>([]);
  const [inquiries, setInquiries] = useState<CateringInquiry[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [subscriptions, setSubscriptions] = useState<MealPrepSubscription[]>([]);
  const [rewardsAccounts, setRewardsAccounts] = useState<RewardsAccount[]>([]);
  const [giftCards, setGiftCards] = useState<GiftCard[]>([]);
  const [eventRsvps, setEventRsvps] = useState<EventRsvp[]>([]);
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [loadingAdmin, setLoadingAdmin] = useState(false);

  const refreshPublicData = useCallback(async () => {
    setLoadingPublic(true);
    try {
      // Business config
      try {
        const configSnap = await getDoc(doc(db, 'siteConfig', 'business'));
        if (configSnap.exists()) {
          setSiteConfig({
            ...DEFAULT_SITE_CONFIG,
            ...(configSnap.data() as Partial<SiteConfig>),
          });
        }
      } catch (err) {
        console.warn('Site config read notice:', err);
      }

      // Published menu items (or all if admin)
      try {
        const menuQuery = isAdmin
          ? query(collection(db, 'menuItems'), limit(100))
          : query(
              collection(db, 'menuItems'),
              where('status', '==', 'published'),
              limit(100)
            );
        const menuSnap = await getDocs(menuQuery);
        const loaded = menuSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<MenuItem, 'id'>) }))
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
        setMenuItems(loaded);
      } catch (err) {
        console.warn('Menu read notice:', err);
      }

      // Published events (or all if admin)
      try {
        const eventsQuery = isAdmin
          ? query(collection(db, 'events'), limit(100))
          : query(
              collection(db, 'events'),
              where('status', '==', 'published'),
              limit(100)
            );
        const eventSnap = await getDocs(eventsQuery);
        const loadedEvents = eventSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<PopupEvent, 'id'>) }))
          .sort((a, b) => a.date.localeCompare(b.date));
        setEvents(loadedEvents);
      } catch (err) {
        console.warn('Events read notice:', err);
      }

      // Media assets
      try {
        const mediaSnap = await getDocs(
          query(collection(db, 'mediaAssets'), limit(100))
        );
        setMediaAssets(
          mediaSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<MediaAsset, 'id'>),
          }))
        );
      } catch (err) {
        console.warn('Media assets read notice:', err);
      }

      // Meal Prep Plans
      try {
        const plansQuery = isAdmin
          ? query(collection(db, 'mealPrepPlans'), limit(50))
          : query(
              collection(db, 'mealPrepPlans'),
              where('status', '==', 'published'),
              limit(50)
            );
        const plansSnap = await getDocs(plansQuery);
        setMealPrepPlans(
          plansSnap.docs
            .map((d) => ({
              id: d.id,
              ...(d.data() as Omit<MealPrepPlan, 'id'>),
            }))
            .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        );
      } catch (err) {
        console.warn('Meal prep plans read notice:', err);
      }

      // Kitchen Announcements
      try {
        const annQuery = isAdmin
          ? query(collection(db, 'announcements'), limit(50))
          : query(
              collection(db, 'announcements'),
              where('status', '==', 'published'),
              limit(25)
            );
        const annSnap = await getDocs(annQuery);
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
      } catch (err) {
        console.warn('Announcements read notice:', err);
      }

      // Promo Codes (active for checkout, or all for admin)
      try {
        const promoQuery = isAdmin
          ? query(collection(db, 'promoCodes'), limit(50))
          : query(
              collection(db, 'promoCodes'),
              where('active', '==', true),
              limit(30)
            );
        const promoSnap = await getDocs(promoQuery);
        setPromoCodes(
          promoSnap.docs
            .map((d) => ({
              id: d.id,
              ...(d.data() as Omit<PromoCode, 'id'>),
            }))
            .sort((a, b) => a.code.localeCompare(b.code))
        );
      } catch (err) {
        console.warn('Promo codes read notice:', err);
      }

      // Customer Reviews (approved publicly, or all for admin)
      try {
        const reviewsQuery = isAdmin
          ? query(collection(db, 'reviews'), limit(100))
          : query(
              collection(db, 'reviews'),
              where('status', '==', 'approved'),
              limit(40)
            );
        const revSnap = await getDocs(reviewsQuery);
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
      } catch (err) {
        console.warn('Reviews read notice:', err);
      }
    } finally {
      setLoadingPublic(false);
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
      return;
    }

    try {
      const [ordSnap, subSnap, rewSnap, gcSnap, revSnap, inqSnap, rsvpSnap] =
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
          getDoc(doc(db, 'rewardsAccounts', uid)).catch(() => null),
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
      if (rewSnap && rewSnap.exists()) {
        setMyRewards(rewSnap.data() as RewardsAccount);
      } else {
        setMyRewards(null);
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
      return;
    }
    setLoadingAdmin(true);
    try {
      const [inqSnap, userSnap, ordSnap, subSnap, rewSnap, gcSnap, rsvpSnap] =
        await Promise.all([
          getDocs(
            query(
              collection(db, 'cateringInquiries'),
              orderBy('createdAt', 'desc'),
              limit(100)
            )
          ),
          getDocs(query(collection(db, 'users'), limit(100))),
          getDocs(
            query(
              collection(db, 'orders'),
              orderBy('createdAt', 'desc'),
              limit(100)
            )
          ).catch(() => null),
          getDocs(
            query(
              collection(db, 'mealPrepSubscriptions'),
              orderBy('createdAt', 'desc'),
              limit(100)
            )
          ).catch(() => null),
          getDocs(query(collection(db, 'rewardsAccounts'), limit(100))).catch(
            () => null
          ),
          getDocs(
            query(
              collection(db, 'giftCards'),
              orderBy('createdAt', 'desc'),
              limit(100)
            )
          ).catch(() => null),
          getDocs(
            query(
              collection(db, 'eventRsvps'),
              orderBy('createdAt', 'desc'),
              limit(200)
            )
          ).catch(() => null),
        ]);
      setInquiries(
        inqSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CateringInquiry, 'id'>),
        }))
      );
      setCustomers(userSnap.docs.map((d) => d.data() as UserProfile));
      if (ordSnap) {
        setOrders(
          ordSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<CustomerOrder, 'id'>),
          }))
        );
      }
      if (subSnap) {
        setSubscriptions(
          subSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<MealPrepSubscription, 'id'>),
          }))
        );
      }
      if (rewSnap) {
        setRewardsAccounts(
          rewSnap.docs.map((d) => d.data() as RewardsAccount)
        );
      }
      if (gcSnap) {
        setGiftCards(
          gcSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<GiftCard, 'id'>),
          }))
        );
      }
      if (rsvpSnap) {
        setEventRsvps(
          rsvpSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<EventRsvp, 'id'>),
          }))
        );
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'admin-collections');
    } finally {
      setLoadingAdmin(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!authReady) return;
    refreshPublicData().catch(() => {});
  }, [authReady, isAdmin, refreshPublicData]);

  useEffect(() => {
    if (!authReady) return;
    refreshCustomerData().catch(() => {});
  }, [authReady, user?.uid, refreshCustomerData]);

  useEffect(() => {
    if (!authReady || !isAdmin) return;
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
        await setDoc(doc(db, 'menuItems', id), payload);
        await refreshPublicData();
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `menuItems/${id}`);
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
        await updateDoc(doc(db, 'menuItems', id), updates);
        await refreshPublicData();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `menuItems/${id}`);
      }
    },
    [refreshPublicData]
  );

  const deleteMenuItem = useCallback(
    async (id: string) => {
      try {
        await deleteDoc(doc(db, 'menuItems', id));
        await refreshPublicData();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `menuItems/${id}`);
      }
    },
    [refreshPublicData]
  );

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
        await setDoc(doc(db, 'events', id), payload);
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
        await updateDoc(doc(db, 'events', id), updates);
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
        await deleteDoc(doc(db, 'events', id));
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
        adminNotes: clampText(updates.adminNotes, LIMITS.adminNotes),
        updatedAt: serverTimestamp(),
      };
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
        await updateDoc(doc(db, 'cateringInquiries', id), payload);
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
    [user, refreshAdminData, refreshCustomerData]
  );

  const deleteInquiry = useCallback(
    async (id: string) => {
      try {
        await deleteDoc(doc(db, 'cateringInquiries', id));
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
        await setDoc(doc(db, 'siteConfig', 'business'), {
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
    async (draft: MediaAssetDraft) => {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error('Admin sign-in required.');
      const id = sanitizeId('media');
      try {
        await setDoc(doc(db, 'mediaAssets', id), {
          title: clampText(draft.title, LIMITS.assetTitle),
          url: clampText(draft.url, LIMITS.url),
          category: draft.category,
          altText: clampText(draft.altText, LIMITS.altText),
          isVideo: Boolean(draft.isVideo),
          featured: Boolean(draft.featured),
          uploadedBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await refreshPublicData();
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `mediaAssets/${id}`);
      }
    },
    [refreshPublicData]
  );

  const deleteMediaAsset = useCallback(
    async (id: string) => {
      try {
        await deleteDoc(doc(db, 'mediaAssets', id));
        await refreshPublicData();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `mediaAssets/${id}`);
      }
    },
    [refreshPublicData]
  );

  // Phase 2: Orders & Pop-Up Preorders
  const submitOrder = useCallback(
    async (draft: OrderDraft): Promise<string> => {
      const id = sanitizeId('ord');
      const orderNumber = generateOrderNumber();
      const payload = {
        orderNumber,
        orderType: draft.orderType,
        eventId: clampText(draft.eventId, 128),
        eventTitle: clampText(draft.eventTitle, 140),
        customerName: clampText(draft.customerName, LIMITS.customerName),
        email: clampText(draft.email, LIMITS.email),
        phone: clampText(draft.phone, LIMITS.phone),
        preferredDate: clampText(draft.preferredDate, 10),
        notes: clampText(draft.notes, 1000),
        items: draft.items.slice(0, 30).map((item) => ({
          menuItemId: item.menuItemId,
          name: clampText(item.name, 120),
          quantity: Math.max(1, Math.min(50, Math.round(item.quantity))),
          unitPriceCents:
            typeof item.unitPriceCents === 'number'
              ? Math.round(item.unitPriceCents)
              : null,
          priceLabel: item.priceLabel ? clampText(item.priceLabel, 40) : null,
        })),
        subtotalCents: Math.max(0, Math.round(draft.subtotalCents)),
        promoCode: draft.promoCode ? clampText(draft.promoCode.toUpperCase(), 40) : null,
        discountCents:
          typeof draft.discountCents === 'number' && draft.discountCents > 0
            ? Math.max(0, Math.round(draft.discountCents))
            : null,
        hasUnpricedItems: Boolean(draft.hasUnpricedItems),
        status: 'pending' as const,
        paymentStatus: 'unpaid' as const,
        userId: user?.uid ?? null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'orders', id), payload);
        if (user?.uid) refreshCustomerData().catch(() => {});
        if (isAdmin) refreshAdminData().catch(() => {});
        return orderNumber;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `orders/${id}`);
      }
    },
    [user, isAdmin, refreshCustomerData, refreshAdminData]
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
        adminNotes?: string;
        pointsAwarded?: number | null;
      }
    ) => {
      const payload: Record<string, unknown> = {
        status: updates.status,
        paymentStatus: updates.paymentStatus,
        adminNotes: clampText(updates.adminNotes, LIMITS.adminNotes),
        updatedAt: serverTimestamp(),
      };
      if (updates.pointsAwarded !== undefined && updates.pointsAwarded !== null) {
        payload.pointsAwarded = Math.max(0, Math.round(updates.pointsAwarded));
      }
      try {
        await updateDoc(doc(db, 'orders', id), payload);
        await refreshAdminData();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `orders/${id}`);
      }
    },
    [refreshAdminData]
  );

  // Phase 2: Meal Prep Plans & Subscriptions
  const createMealPrepPlan = useCallback(
    async (draft: MealPrepPlanDraft) => {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error('Admin sign-in required.');
      const id = sanitizeId('plan');
      try {
        await setDoc(doc(db, 'mealPrepPlans', id), {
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
        await updateDoc(doc(db, 'mealPrepPlans', id), updates);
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
        await deleteDoc(doc(db, 'mealPrepPlans', id));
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
        await updateDoc(doc(db, 'mealPrepSubscriptions', id), {
          status: updates.status,
          adminNotes: clampText(updates.adminNotes, 1000),
          startDate: clampText(updates.startDate, 10),
          updatedAt: serverTimestamp(),
        });
        await refreshAdminData();
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.UPDATE,
          `mealPrepSubscriptions/${id}`
        );
      }
    },
    [refreshAdminData]
  );

  const deleteSubscription = useCallback(
    async (id: string) => {
      try {
        await deleteDoc(doc(db, 'mealPrepSubscriptions', id));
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
        const snap = await getDoc(ref);
        const existing = snap.exists() ? (snap.data() as RewardsAccount) : null;
        const delta = Math.round(params.deltaPoints);
        const nextBalance = Math.max(0, (existing?.pointsBalance ?? 0) + delta);
        const nextLifetime = Math.max(
          0,
          (existing?.lifetimePoints ?? 0) + (delta > 0 ? delta : 0)
        );
        await setDoc(ref, {
          userId: params.userId,
          customerName: clampText(params.customerName || existing?.customerName, 120),
          email: clampText(params.email || existing?.email, 160),
          pointsBalance: nextBalance,
          lifetimePoints: nextLifetime,
          lastNote: clampText(params.note, 400),
          updatedBy: adminUid,
          updatedAt: serverTimestamp(),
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
        await updateDoc(doc(db, 'giftCards', id), {
          status: updates.status,
          paymentStatus: updates.paymentStatus,
          balanceCents: Math.max(0, Math.round(updates.balanceCents)),
          code: clampText(updates.code, 40),
          adminNotes: clampText(updates.adminNotes, 1000),
          updatedAt: serverTimestamp(),
        });
        await refreshAdminData();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `giftCards/${id}`);
      }
    },
    [refreshAdminData]
  );

  const deleteGiftCard = useCallback(
    async (id: string) => {
      try {
        await deleteDoc(doc(db, 'giftCards', id));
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
        await setDoc(doc(db, 'announcements', id), {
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
        await updateDoc(doc(db, 'announcements', id), payload);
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
        await deleteDoc(doc(db, 'announcements', id));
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
        await setDoc(doc(db, 'promoCodes', id), {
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
        await updateDoc(doc(db, 'promoCodes', id), payload);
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
        await deleteDoc(doc(db, 'promoCodes', id));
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
        await updateDoc(doc(db, 'reviews', id), {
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
        await deleteDoc(doc(db, 'reviews', id));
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
        if (user?.uid) refreshCustomerData().catch(() => {});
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

  const value = useMemo<AppDataContextValue>(
    () => ({
      siteConfig,
      menuItems,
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
      inquiries,
      customers,
      orders,
      subscriptions,
      rewardsAccounts,
      giftCards,
      eventRsvps,
      loadingPublic,
      loadingAdmin,
      refreshPublicData,
      refreshCustomerData,
      refreshAdminData,
      createMenuItem,
      updateMenuItem,
      deleteMenuItem,
      createEvent,
      updateEvent,
      deleteEvent,
      submitCateringInquiry,
      updateInquiry,
      deleteInquiry,
      saveSiteConfig,
      createMediaAsset,
      deleteMediaAsset,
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
    }),
    [
      siteConfig,
      menuItems,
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
      inquiries,
      customers,
      orders,
      subscriptions,
      rewardsAccounts,
      giftCards,
      eventRsvps,
      loadingPublic,
      loadingAdmin,
      refreshPublicData,
      refreshCustomerData,
      refreshAdminData,
      createMenuItem,
      updateMenuItem,
      deleteMenuItem,
      createEvent,
      updateEvent,
      deleteEvent,
      submitCateringInquiry,
      updateInquiry,
      deleteInquiry,
      saveSiteConfig,
      createMediaAsset,
      deleteMediaAsset,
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
