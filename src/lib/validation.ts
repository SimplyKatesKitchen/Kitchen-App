import type { MenuCategory, EventType } from '../types';

export const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
export const USERNAME_REGEX = /^[a-z0-9._-]{3,30}$/;

export const LIMITS = {
  menuName: 120,
  menuDescription: 1000,
  priceLabel: 40,
  ingredients: 1500,
  url: 500,
  eventTitle: 140,
  timeLabel: 40,
  locationName: 160,
  locationAddress: 240,
  eventDescription: 1500,
  customerName: 120,
  email: 160,
  phone: 40,
  eventType: 100,
  additionalRequests: 2000,
  adminNotes: 2000,
  displayName: 120,
  username: 30,
  dietaryNotes: 500,
  businessName: 120,
  tagline: 180,
  socialHandle: 80,
  socialUrl: 300,
  serviceArea: 200,
  operatingHours: 500,
  aboutStory: 3000,
  sectionIntro: 2000,
  policiesNote: 2000,
  assetTitle: 120,
  altText: 240,
} as const;

export function isSafeUrl(url: string | null | undefined): boolean {
  if (!url || url.trim() === '') return true;
  const trimmed = url.trim();
  return (
    (trimmed.startsWith('/') && !trimmed.startsWith('//')) ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  );
}

export function isSafeSlotRef(url: string | null | undefined): boolean {
  if (!url || url.trim() === '') return true;
  const trimmed = url.trim();
  return isSafeUrl(trimmed) || /^media:[a-zA-Z0-9_-]+$/.test(trimmed);
}

export const MAX_AVATAR_URL_CHARS = 160_000;
const AVATAR_DATA_URL_REGEX = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export function isSafeAvatarUrl(url: string | null | undefined): boolean {
  if (url === null || url === undefined || url === '') return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.length <= 500 && /^https:\/\/[^\s]+$/.test(trimmed)) {
    return true;
  }
  return (
    trimmed.length >= 24 &&
    trimmed.length <= MAX_AVATAR_URL_CHARS &&
    AVATAR_DATA_URL_REGEX.test(trimmed)
  );
}

export function getUserInitials(
  displayName?: string | null,
  email?: string | null
): string {
  const source = (displayName || '').trim();
  if (source) {
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }
  const emailName = (email || '').split('@')[0]?.trim() || '';
  if (emailName) return emailName.slice(0, 2).toUpperCase();
  return 'SK';
}

export function sanitizeId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '');
  return `${cleanPrefix}_${Date.now().toString(36)}_${random}`;
}

export function clampText(value: string | null | undefined, max: number): string {
  return (value ?? '').trim().slice(0, max);
}

export function normalizeUsername(value: string | null | undefined): string {
  return (value ?? '')
    .trim()
    .replace(/^@+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, LIMITS.username);
}

export function validateUsername(value: string | null | undefined): string | null {
  const raw = (value ?? '').trim().replace(/^@+/, '');
  if (!raw) return null;
  const normalized = raw.toLowerCase();
  if (normalized.length < 3) {
    return 'Username must be at least 3 characters (letters, numbers, ., _, or -).';
  }
  if (normalized.length > LIMITS.username) {
    return `Username must be ${LIMITS.username} characters or fewer.`;
  }
  if (!USERNAME_REGEX.test(normalized)) {
    return 'Username can only use letters, numbers, periods, underscores, and hyphens.';
  }
  return null;
}

export function formatPrice(priceCents?: number | null, priceLabel?: string | null): string {
  if (priceLabel && priceLabel.trim()) return priceLabel.trim();
  if (typeof priceCents === 'number' && Number.isFinite(priceCents) && priceCents >= 0) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(priceCents / 100);
  }
  return 'Price TBD';
}

export function formatEventDate(dateStr: string): string {
  if (!DATE_REGEX.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function validateMenuInput(input: {
  name: string;
  category: MenuCategory;
  description: string;
  priceCents?: number | null;
  priceLabel?: string;
  imageUrl?: string;
}): string | null {
  if (!input.name.trim()) return 'Item name is required.';
  if (input.name.trim().length > LIMITS.menuName) {
    return `Item name must be ${LIMITS.menuName} characters or fewer.`;
  }
  if (input.description.trim().length > LIMITS.menuDescription) {
    return `Description must be ${LIMITS.menuDescription} characters or fewer.`;
  }
  if (
    input.priceCents !== null &&
    input.priceCents !== undefined &&
    (Number.isNaN(input.priceCents) || input.priceCents < 0 || input.priceCents > 1000000)
  ) {
    return 'Please enter a valid price.';
  }
  if (!isSafeSlotRef(input.imageUrl)) {
    return 'Image URL must start with https://, http://, /, or be an uploaded kitchen photo.';
  }
  return null;
}

export function validateEventInput(input: {
  title: string;
  eventType: EventType;
  date: string;
  locationName: string;
  imageUrl?: string;
}): string | null {
  if (!input.title.trim()) return 'Event name is required.';
  if (!DATE_REGEX.test(input.date)) return 'Please choose a valid event date (YYYY-MM-DD).';
  if (!input.locationName.trim()) return 'Location name is required.';
  if (!isSafeUrl(input.imageUrl)) {
    return 'Event image URL must start with https://, http://, or /.';
  }
  return null;
}

export function validateCateringInput(input: {
  customerName: string;
  email: string;
  phone: string;
  eventType: string;
  eventDate: string;
  guestCount: number;
  eventLocation: string;
  additionalRequests?: string;
}): string | null {
  if (!input.customerName.trim()) return 'Please enter your name.';
  if (!EMAIL_REGEX.test(input.email.trim())) return 'Please enter a valid email address.';
  if (input.phone.trim().length < 7) return 'Please enter a valid contact phone number.';
  if (!input.eventType.trim()) return 'Please select or enter an event type.';
  if (!DATE_REGEX.test(input.eventDate)) return 'Please choose a requested event date.';
  if (!Number.isFinite(input.guestCount) || input.guestCount < 1 || input.guestCount > 2000) {
    return 'Estimated guest count must be between 1 and 2,000.';
  }
  if (!input.eventLocation.trim()) return 'Please share the event location or area.';
  if ((input.additionalRequests ?? '').length > LIMITS.additionalRequests) {
    return `Additional requests must be ${LIMITS.additionalRequests} characters or fewer.`;
  }
  return null;
}

export function formatCurrencyCents(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format((cents || 0) / 100);
}

export function generateOrderNumber(): string {
  const short = Date.now().toString(36).toUpperCase().slice(-5);
  const rand = Math.random().toString(36).toUpperCase().slice(2, 5);
  return `SK-${short}${rand}`;
}

export function generateGiftCardCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let part1 = '';
  let part2 = '';
  for (let i = 0; i < 4; i++) {
    part1 += chars[Math.floor(Math.random() * chars.length)];
    part2 += chars[Math.floor(Math.random() * chars.length)];
  }
  return `SK-${part1}-${part2}`;
}

export function validateOrderInput(input: {
  customerName: string;
  email: string;
  phone: string;
  orderType: string;
  eventId?: string;
  preferredDate?: string;
  notes?: string;
  itemCount: number;
}): string | null {
  if (input.itemCount < 1) return 'Add at least one item to your bag first.';
  if (input.itemCount > 30) return 'Maximum 30 unique items per order request.';
  if (!input.customerName.trim()) return 'Please enter your name.';
  if (!EMAIL_REGEX.test(input.email.trim())) return 'Please enter a valid email address.';
  if (input.phone.trim().length < 7) return 'Please enter a valid contact phone number.';
  if (input.orderType === 'popup_preorder' && !input.eventId) {
    return 'Please select a pop-up event for your preorder.';
  }
  if (input.preferredDate && input.preferredDate.trim() !== '' && !DATE_REGEX.test(input.preferredDate)) {
    return 'Please choose a valid pickup date.';
  }
  if ((input.notes ?? '').length > 1000) {
    return 'Order notes must be 1,000 characters or fewer.';
  }
  return null;
}

export function validateGiftCardInput(input: {
  senderName: string;
  senderEmail: string;
  recipientName: string;
  recipientEmail: string;
  amountCents: number;
  message?: string;
}): string | null {
  if (!input.senderName.trim()) return 'Please enter your name.';
  if (!EMAIL_REGEX.test(input.senderEmail.trim())) return 'Please enter a valid sender email.';
  if (!input.recipientName.trim()) return "Please enter the recipient's name.";
  if (!EMAIL_REGEX.test(input.recipientEmail.trim())) return "Please enter a valid recipient email.";
  if (!Number.isFinite(input.amountCents) || input.amountCents < 500 || input.amountCents > 100000) {
    return 'Gift card amount must be between $5 and $1,000.';
  }
  if ((input.message ?? '').length > 500) {
    return 'Gift message must be 500 characters or fewer.';
  }
  return null;
}

export function getRewardsTier(lifetimePoints: number): string {
  if (lifetimePoints >= 1000) return 'Gold Kitchen VIP';
  if (lifetimePoints >= 500) return 'Rose Regular';
  if (lifetimePoints >= 150) return 'Fresh Friend';
  return 'Member';
}
