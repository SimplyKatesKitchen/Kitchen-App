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
import { clampText, LIMITS, sanitizeId } from '../lib/validation';
import type {
  CateringInquiry,
  EventType,
  InquiryStatus,
  MediaAsset,
  MediaCategory,
  MenuAvailability,
  MenuCategory,
  MenuItem,
  NutritionInfo,
  PopupEvent,
  PublishStatus,
  SiteConfig,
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

interface AppDataContextValue {
  siteConfig: SiteConfig;
  menuItems: MenuItem[];
  events: PopupEvent[];
  mediaAssets: MediaAsset[];
  inquiries: CateringInquiry[];
  customers: UserProfile[];
  loadingPublic: boolean;
  loadingAdmin: boolean;
  refreshPublicData: () => Promise<void>;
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
    updates: { status: InquiryStatus; adminNotes?: string }
  ) => Promise<void>;
  deleteInquiry: (id: string) => Promise<void>;
  saveSiteConfig: (config: Partial<SiteConfig>) => Promise<void>;
  createMediaAsset: (draft: MediaAssetDraft) => Promise<void>;
  deleteMediaAsset: (id: string) => Promise<void>;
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
  const [inquiries, setInquiries] = useState<CateringInquiry[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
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
    } finally {
      setLoadingPublic(false);
    }
  }, [isAdmin]);

  const refreshAdminData = useCallback(async () => {
    if (!isAdmin) {
      setInquiries([]);
      setCustomers([]);
      return;
    }
    setLoadingAdmin(true);
    try {
      const [inqSnap, userSnap] = await Promise.all([
        getDocs(
          query(
            collection(db, 'cateringInquiries'),
            orderBy('createdAt', 'desc'),
            limit(100)
          )
        ),
        getDocs(query(collection(db, 'users'), limit(100))),
      ]);
      setInquiries(
        inqSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CateringInquiry, 'id'>),
        }))
      );
      setCustomers(
        userSnap.docs.map((d) => d.data() as UserProfile)
      );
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
    [user, isAdmin, refreshAdminData]
  );

  const updateInquiry = useCallback(
    async (id: string, updates: { status: InquiryStatus; adminNotes?: string }) => {
      try {
        await updateDoc(doc(db, 'cateringInquiries', id), {
          status: updates.status,
          adminNotes: clampText(updates.adminNotes, LIMITS.adminNotes),
          updatedAt: serverTimestamp(),
        });
        await refreshAdminData();
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.UPDATE,
          `cateringInquiries/${id}`
        );
      }
    },
    [refreshAdminData]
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
        askKateEnabled: false,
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
          heroImageUrl: clampText(merged.heroImageUrl, LIMITS.url),
          logoUrl: clampText(merged.logoUrl, LIMITS.url),
          bannerLogoUrl: clampText(merged.bannerLogoUrl, LIMITS.url),
          menuFlyerUrl: clampText(merged.menuFlyerUrl, LIMITS.url),
          featuredMealImageUrl: clampText(merged.featuredMealImageUrl, LIMITS.url),
          cateringImageUrl: clampText(merged.cateringImageUrl, LIMITS.url),
          popUpImageUrl: clampText(merged.popUpImageUrl, LIMITS.url),
          qrCardImageUrl: clampText(merged.qrCardImageUrl, LIMITS.url),
          botanicalQrImageUrl: clampText(merged.botanicalQrImageUrl, LIMITS.url),
          askKateEnabled: false,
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

  const value = useMemo<AppDataContextValue>(
    () => ({
      siteConfig,
      menuItems,
      events,
      mediaAssets,
      inquiries,
      customers,
      loadingPublic,
      loadingAdmin,
      refreshPublicData,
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
    }),
    [
      siteConfig,
      menuItems,
      events,
      mediaAssets,
      inquiries,
      customers,
      loadingPublic,
      loadingAdmin,
      refreshPublicData,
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
