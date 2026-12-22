import type { Timestamp } from 'firebase/firestore';

export type RoutePath =
  | 'home'
  | 'menu'
  | 'meal-prep'
  | 'events'
  | 'catering'
  | 'about'
  | 'account'
  | 'admin'
  | 'not-found';

export type MenuCategory =
  | 'Meals'
  | 'Bowls & Fruit'
  | 'Wraps'
  | 'Snacks & Treats'
  | 'Drinks'
  | 'Meal Prep Bundles'
  | 'Other';

export type PublishStatus = 'draft' | 'published';

export type MenuAvailability = 'available' | 'sold_out' | 'seasonal';

export interface NutritionInfo {
  calories?: number | null;
  proteinGrams?: number | null;
  carbsGrams?: number | null;
  fatGrams?: number | null;
  fiberGrams?: number | null;
  verified?: boolean;
}

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  description: string;
  priceCents?: number | null;
  priceLabel?: string | null;
  ingredients?: string | null;
  nutrition?: NutritionInfo | null;
  imageUrl?: string | null;
  status: PublishStatus;
  availability: MenuAvailability;
  featured: boolean;
  sortOrder: number;
  isDevelopmentSample: boolean;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type EventType =
  | 'pop_up'
  | 'gym_pop_up'
  | 'farmers_market'
  | 'private_event'
  | 'other';

export interface PopupEvent {
  id: string;
  title: string;
  eventType: EventType;
  date: string;
  startTime?: string | null;
  endTime?: string | null;
  locationName: string;
  locationAddress?: string | null;
  description: string;
  imageUrl?: string | null;
  status: PublishStatus;
  preorderEnabled: boolean;
  isDevelopmentSample: boolean;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type InquiryStatus = 'new' | 'reviewed' | 'contacted' | 'archived';

export interface CateringInquiry {
  id: string;
  customerName: string;
  email: string;
  phone: string;
  eventType: string;
  eventDate: string;
  guestCount: number;
  eventLocation: string;
  additionalRequests?: string | null;
  status: InquiryStatus;
  userId?: string | null;
  adminNotes?: string | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface NotificationPrefs {
  weeklyMenu: boolean;
  popupEvents: boolean;
  mealPrepUpdates: boolean;
  promotions: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string | null;
  preferredContact: 'email' | 'sms' | 'phone';
  dietaryNotes?: string | null;
  notifications: NotificationPrefs;
  memberSince?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SiteConfig {
  businessName: string;
  tagline: string;
  instagramHandle?: string | null;
  instagramUrl?: string | null;
  tiktokUrl?: string | null;
  facebookUrl?: string | null;
  websiteUrl?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  serviceArea?: string | null;
  operatingHours?: string | null;
  aboutStory?: string | null;
  mealPrepIntro?: string | null;
  cateringIntro?: string | null;
  popUpIntro?: string | null;
  policiesNote?: string | null;
  venmoUrl?: string | null;
  heroImageUrl?: string | null;
  logoUrl?: string | null;
  bannerLogoUrl?: string | null;
  menuFlyerUrl?: string | null;
  featuredMealImageUrl?: string | null;
  cateringImageUrl?: string | null;
  popUpImageUrl?: string | null;
  qrCardImageUrl?: string | null;
  botanicalQrImageUrl?: string | null;
  askKateEnabled: boolean;
  orderingEnabled: boolean;
  updatedBy?: string | null;
  updatedAt?: Timestamp | null;
}

export type MediaCategory =
  | 'hero'
  | 'menu'
  | 'catering'
  | 'popup'
  | 'branding'
  | 'qr'
  | 'video';

export interface MediaAsset {
  id: string;
  title: string;
  url: string;
  category: MediaCategory;
  altText: string;
  isVideo: boolean;
  featured: boolean;
  uploadedBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}
