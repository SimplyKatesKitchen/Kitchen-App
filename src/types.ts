import type { Timestamp } from 'firebase/firestore';

export type RoutePath =
  | 'home'
  | 'menu'
  | 'meal-prep'
  | 'events'
  | 'affiliates'
  | 'catering'
  | 'gallery'
  | 'gift-cards'
  | 'notifications'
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

export type DietaryTag =
  | 'High-Protein'
  | 'Gluten-Free'
  | 'Dairy-Free'
  | 'Vegetarian'
  | 'Vegan'
  | 'Nut-Free'
  | 'Low-Carb';

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  description: string;
  priceCents?: number | null;
  priceLabel?: string | null;
  ingredients?: string | null;
  allergens?: string | null;
  dietaryTags?: DietaryTag[] | null;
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

export type CateringPaymentStatus =
  | 'unpaid'
  | 'deposit_paid'
  | 'paid_square'
  | 'paid_stripe'
  | 'paid_venmo'
  | 'paid_cash';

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
  quotedAmountCents?: number | null;
  depositAmountCents?: number | null;
  proposalSummary?: string | null;
  paymentStatus?: CateringPaymentStatus | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface NotificationPrefs {
  weeklyMenu: boolean;
  popupEvents: boolean;
  mealPrepUpdates: boolean;
  promotions: boolean;
}

export interface SavedAddress {
  street: string;
  unit?: string | null;
  city: string;
  state: string;
  zip: string;
  instructions?: string | null;
}

export type FulfillmentMethod = 'pickup' | 'delivery';
export type DeliveryAddressLabel = 'home' | 'work' | 'custom';

export interface UserProfile {
  uid: string;
  displayName: string;
  username?: string | null;
  photoUrl?: string | null;
  email: string;
  phone?: string | null;
  preferredContact: 'email' | 'sms' | 'phone';
  dietaryNotes?: string | null;
  homeAddress?: SavedAddress | null;
  workAddress?: SavedAddress | null;
  notifications: NotificationPrefs;
  favoriteMenuIds?: string[] | null;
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
  pickupWindows?: string | null;
  aboutStory?: string | null;
  mealPrepIntro?: string | null;
  cateringIntro?: string | null;
  popUpIntro?: string | null;
  policiesNote?: string | null;
  venmoUrl?: string | null;
  stripePaymentLinkUrl?: string | null;
  paymentInstructions?: string | null;
  heroImageUrl?: string | null;
  logoUrl?: string | null;
  bannerLogoUrl?: string | null;
  menuFlyerUrl?: string | null;
  featuredMealImageUrl?: string | null;
  cateringImageUrl?: string | null;
  popUpImageUrl?: string | null;
  qrCardImageUrl?: string | null;
  botanicalQrImageUrl?: string | null;
  hiddenMediaKeys?: string[] | null;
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
  caption?: string | null;
  isVideo: boolean;
  featured: boolean;
  showInGallery?: boolean | null;
  uploadedBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type OrderType = 'menu_pickup' | 'popup_preorder' | 'meal_prep';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'completed'
  | 'cancelled';

export type PaymentStatus =
  | 'unpaid'
  | 'paid_venmo'
  | 'paid_square'
  | 'paid_stripe'
  | 'paid_cash'
  | 'paid_other'
  | 'refunded';

export interface OrderLineItem {
  menuItemId: string;
  name: string;
  quantity: number;
  unitPriceCents: number | null;
  priceLabel?: string | null;
}

export interface CustomerOrder {
  id: string;
  orderNumber: string;
  orderType: OrderType;
  fulfillmentMethod?: FulfillmentMethod;
  deliveryFeeCents?: number | null;
  deliveryAddressLabel?: DeliveryAddressLabel | null;
  deliveryAddress?: SavedAddress | null;
  deliveryDistanceMiles?: number | null;
  deliveryOutsideRadius?: boolean | null;
  deliveryRadiusVerifiedFromProfile?: boolean | null;
  eventId?: string | null;
  eventTitle?: string | null;
  customerName: string;
  email: string;
  phone: string;
  preferredDate?: string | null;
  pickupWindow?: string | null;
  notes?: string | null;
  items: OrderLineItem[];
  subtotalCents: number;
  promoId?: string | null;
  gymMembershipId?: string | null;
  promoCode?: string | null;
  discountCents?: number | null;
  hasUnpricedItems: boolean;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  userId?: string | null;
  adminNotes?: string | null;
  pointsAwarded?: number | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type PrepCadence = 'weekly' | 'biweekly';

export interface MealPrepPlan {
  id: string;
  name: string;
  description: string;
  mealsPerWeek: number;
  priceCents?: number | null;
  priceLabel?: string | null;
  cadence: PrepCadence;
  highlights?: string | null;
  status: PublishStatus;
  sortOrder: number;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type SubscriptionStatus = 'requested' | 'active' | 'paused' | 'cancelled';

export interface MealPrepSubscription {
  id: string;
  userId: string;
  customerName: string;
  email: string;
  phone: string;
  planId: string;
  planName: string;
  cadence: PrepCadence;
  mealsPerWeek: number;
  startDate?: string | null;
  dietaryNotes?: string | null;
  status: SubscriptionStatus;
  adminNotes?: string | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface RewardsAccount {
  userId: string;
  customerName: string;
  email: string;
  pointsBalance: number;
  lifetimePoints: number;
  lastNote?: string | null;
  updatedBy?: string | null;
  updatedAt?: Timestamp | null;
}

export type GiftCardStatus = 'requested' | 'active' | 'redeemed' | 'cancelled';

export type GiftCardPaymentStatus =
  | 'unpaid'
  | 'paid_venmo'
  | 'paid_square'
  | 'paid_stripe'
  | 'paid_cash'
  | 'paid_other';

export interface GiftCard {
  id: string;
  requestedByUid?: string | null;
  senderName: string;
  senderEmail: string;
  recipientName: string;
  recipientEmail: string;
  amountCents: number;
  balanceCents: number;
  message?: string | null;
  code?: string | null;
  status: GiftCardStatus;
  paymentStatus: GiftCardPaymentStatus;
  adminNotes?: string | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type AnnouncementCategory =
  | 'weekly_menu'
  | 'popup_event'
  | 'meal_prep'
  | 'promotion';

export type AnnouncementActionRoute =
  | 'none'
  | 'menu'
  | 'events'
  | 'meal-prep'
  | 'catering'
  | 'gift-cards'
  | 'gallery';

export interface Announcement {
  id: string;
  title: string;
  message: string;
  category: AnnouncementCategory;
  actionRoute: AnnouncementActionRoute;
  pinned: boolean;
  status: PublishStatus;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type PromoDiscountType = 'percent' | 'fixed';

export interface PromoCode {
  id: string;
  code: string;
  description?: string | null;
  discountType: PromoDiscountType;
  discountValue: number;
  minSubtotalCents?: number | null;
  expiresAt?: string | null;
  active: boolean;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type ReviewCategory =
  | 'Weekly Menu'
  | 'Meal Prep'
  | 'Pop-Up Event'
  | 'Catering'
  | 'Overall';

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export interface CustomerReview {
  id: string;
  userId: string;
  customerName: string;
  rating: number;
  category: ReviewCategory;
  comment: string;
  status: ReviewStatus;
  featured: boolean;
  adminReply?: string | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface EventRsvp {
  id: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  customerName: string;
  email: string;
  partySize: number;
  userId?: string | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type StaffNoteTarget =
  | 'orders'
  | 'cateringInquiries'
  | 'giftCards'
  | 'mealPrepSubscriptions';

export interface StaffNote {
  id: string;
  targetCollection: StaffNoteTarget;
  targetId: string;
  note: string;
  updatedBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface RewardAward {
  id: string;
  orderId: string;
  orderNumber: string;
  userId: string;
  points: number;
  awardedBy: string;
  createdAt?: Timestamp | null;
}

export type AdminCollectionKey =
  | 'orders'
  | 'inquiries'
  | 'customers'
  | 'subscriptions'
  | 'rewardsAccounts'
  | 'giftCards'
  | 'eventRsvps'
  | 'staffNotes'
  | 'rewardAwards'
  | 'affiliateGyms'
  | 'gymMemberships';

export interface AdminCollectionHealth {
  loaded: number;
  limit: number;
  truncated: boolean;
  error: string | null;
}

export type DmThreadKind = 'admin_team' | 'customer_support';
export type DmSenderRole = 'admin' | 'customer';
export type DmReactionEmoji = '❤️' | '👍' | '😂' | '😋' | '🔥' | '🙏';

export interface DmThread {
  id: string;
  kind: DmThreadKind;
  title: string;
  customerUid?: string | null;
  customerName?: string | null;
  customerEmail?: string | null;
  customerPhotoUrl?: string | null;
  participantIds?: string[] | null;
  createdBy: string;
  lastMessageText: string;
  lastMessageSenderUid: string;
  lastMessageSenderName: string;
  lastMessageSenderRole: DmSenderRole;
  lastMessageAt?: Timestamp | null;
  unreadByAdmin: boolean;
  unreadByCustomer: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface DmMessage {
  id: string;
  threadId: string;
  senderUid: string;
  senderName: string;
  senderRole: DmSenderRole;
  senderPhotoUrl?: string | null;
  text: string;
  reactions: Record<string, DmReactionEmoji>;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type PushTopicKey = 'orders' | 'messages' | 'announcements';

export interface PushTopics {
  orders: boolean;
  messages: boolean;
  announcements: boolean;
}

export interface PushSubscriptionRecord {
  id: string;
  userId: string;
  userRole: 'admin' | 'customer';
  endpoint: string;
  p256dh: string;
  auth: string;
  topics: PushTopics;
  deviceLabel?: string | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type GymAffiliateId =
  | 'club-sweat'
  | 'gfit-cherry-hill'
  | 'laughing-buddha'
  | 'the-firm';

export type GymMembershipStatus = 'pending' | 'approved' | 'denied';

export interface AffiliateGymConfig {
  id: GymAffiliateId;
  gymId: GymAffiliateId;
  gymName: string;
  code: string;
  discountType: PromoDiscountType;
  discountValue: number;
  minSubtotalCents?: number | null;
  active: boolean;
  appliesToOnline: boolean;
  appliesToPopups: boolean;
  notes?: string | null;
  updatedBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface GymMembership {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  gymId: GymAffiliateId;
  gymName: string;
  submittedCode: string;
  memberNote?: string | null;
  status: GymMembershipStatus;
  approvedCode?: string | null;
  discountType?: PromoDiscountType | null;
  discountValue?: number | null;
  minSubtotalCents?: number | null;
  adminNotes?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: Timestamp | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}
