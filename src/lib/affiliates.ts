import type {
  AffiliateGymConfig,
  GymAffiliateId,
  GymMembership,
  PromoDiscountType,
} from '../types';

export interface GymAffiliateLink {
  label: string;
  url: string;
  platform: 'instagram' | 'website' | 'facebook';
}

export interface GymAffiliateProfile {
  id: GymAffiliateId;
  name: string;
  shortName: string;
  eyebrow: string;
  headline: string;
  tagline: string;
  bio: string;
  established?: string;
  cityRegion: string;
  locations: Array<{
    name: string;
    address: string;
  }>;
  highlights: string[];
  vibeTags: string[];
  recommendedPairings: string[];
  links: GymAffiliateLink[];
  suggestedCodeExample: string;
  accentBg: string;
  accentText: string;
  accentBorder: string;
}

export const GYM_AFFILIATE_IDS: readonly GymAffiliateId[] = [
  'club-sweat',
  'gfit-cherry-hill',
  'laughing-buddha',
  'the-firm',
] as const;

export const GYM_AFFILIATES: readonly GymAffiliateProfile[] = [
  {
    id: 'club-sweat',
    name: 'Club Sweat',
    shortName: 'Club Sweat',
    eyebrow: 'West Deptford, NJ · Boutique Studio',
    headline: 'Healing-centered movement, strong community.',
    tagline: 'Community-focused, healing-centered fitness studio',
    bio: 'A welcoming, non-intimidating West Deptford studio built around strength, confidence, and genuine connection. From their music-driven signature Club Sweat Method to mat Pilates, sculpt, HIIT, and 1-on-1 training, every class leaves you feeling restored and energized.',
    cityRegion: 'West Deptford, NJ',
    locations: [
      {
        name: 'West Deptford Studio',
        address: '1595 Imperial Way, Suite 104, West Deptford, NJ 08066',
      },
    ],
    highlights: [
      'Signature Club Sweat Method (functional movement, Pilates & core)',
      'Sculpt, HIIT, strength & conditioning, yoga-infused flow',
      '1-on-1 personal training & supportive community sessions',
    ],
    vibeTags: ['Healing-Centered', 'Mat Pilates & Sculpt', 'Community First'],
    recommendedPairings: [
      'Post-sculpt high-protein bowls',
      'Fresh seasonal fruit cups',
      'Monday meal prep boxes',
    ],
    links: [
      {
        label: '@clubsweat.community',
        url: 'https://www.instagram.com/clubsweat.community/',
        platform: 'instagram',
      },
    ],
    suggestedCodeExample: 'CLUBSWEAT10',
    accentBg: 'bg-[#FDF3F5]',
    accentText: 'text-[#C91852]',
    accentBorder: 'border-[#EBC8D3]',
  },
  {
    id: 'gfit-cherry-hill',
    name: 'GFiT Cherry Hill',
    shortName: 'GFiT Cherry Hill',
    eyebrow: 'South Jersey · Est. 2018 · Women Owned',
    headline: 'Train stronger. Feel unstoppable.',
    tagline: 'Women Owned HIIT Gym · Helping women train stronger · Feel unstoppable',
    bio: 'South Jersey’s women-owned HIIT and total-body conditioning powerhouse since 2018. GFiT Cherry Hill brings unstoppable energy, coached strength circuits, and an uplifting sisterhood where every woman pushes past limits together.',
    established: 'Est. 2018',
    cityRegion: 'Cherry Hill, NJ',
    locations: [
      {
        name: 'Cherry Hill Gym',
        address: '16 Rockhill Road, Unit C, Cherry Hill, NJ 08003',
      },
    ],
    highlights: [
      'Women-owned & women-focused HIIT and total-body conditioning',
      'High-energy strength training & athletic turf circuits',
      'Supportive South Jersey community since 2018',
    ],
    vibeTags: ['Women-Owned HIIT', 'Strength & Conditioning', 'Est. 2018'],
    recommendedPairings: [
      'High-protein post-HIIT meals',
      'Loaded protein waffle bowls',
      'Weekly macro-friendly prep',
    ],
    links: [
      {
        label: '@gfitwomen_cherryhill',
        url: 'https://www.instagram.com/gfitwomen_cherryhill/',
        platform: 'instagram',
      },
      {
        label: 'gfitwomen.com/cherry-hill',
        url: 'https://www.gfitwomen.com/cherry-hill/',
        platform: 'website',
      },
    ],
    suggestedCodeExample: 'GFITCH10',
    accentBg: 'bg-[#FAF0F3]',
    accentText: 'text-[#A51141]',
    accentBorder: 'border-[#E5B8C7]',
  },
  {
    id: 'laughing-buddha',
    name: 'Laughing Buddha',
    shortName: 'Laughing Buddha',
    eyebrow: '3 South Jersey Studios · All Levels Welcome',
    headline: 'Your hot yoga & fitness oasis.',
    tagline: 'Your hot yoga & fitness oasis · All levels welcome',
    bio: 'A tech-free heated sanctuary across Mount Laurel, West Deptford, and Washington Township. Step away from screens and into heated vinyasa, slow flow, yoga sculpt, hot mat Pilates, barre, and heated strength classes designed for every body and every level.',
    cityRegion: 'Mount Laurel · West Deptford · Washington Twp, NJ',
    locations: [
      {
        name: 'Mount Laurel',
        address: '3163 Marne Highway, Unit 423, Mount Laurel, NJ 08054',
      },
      {
        name: 'West Deptford',
        address: '943 Kings Highway, West Deptford, NJ 08066',
      },
      {
        name: 'Washington Township',
        address: '279 Egg Harbor Road, Sewell, NJ 08080',
      },
    ],
    highlights: [
      'Hot Vinyasa, Slow Flow, Beginner & Yin Yoga in heated rooms',
      'Yoga Sculpt, Hot Mat Pilates, Barre & heated strength fusion',
      'Tech-free studio sanctuary across 3 South Jersey locations',
    ],
    vibeTags: ['Hot Yoga Oasis', 'Yoga Sculpt & Pilates', '3 NJ Locations'],
    recommendedPairings: [
      'Hydrating fresh fruit cups',
      'Clean greens & lean protein wraps',
      'Refuel bowls after heated flow',
    ],
    links: [
      {
        label: '@laughingbuddhahotyoga',
        url: 'https://www.instagram.com/laughingbuddhahotyoga/',
        platform: 'instagram',
      },
      {
        label: 'hotyoga.guru',
        url: 'https://www.hotyoga.guru/',
        platform: 'website',
      },
    ],
    suggestedCodeExample: 'BUDDHA10',
    accentBg: 'bg-[#EEF2E6]',
    accentText: 'text-[#4E632B]',
    accentBorder: 'border-[#CBD6B6]',
  },
  {
    id: 'the-firm',
    name: 'The Firm',
    shortName: 'The Firm',
    eyebrow: 'Marlton, NJ · Private Gym & Training',
    headline: 'Private training built for serious results.',
    tagline: 'Private gym and training · Crispin Square, Marlton, NJ',
    bio: 'A staple of Marlton’s Crispin Square since 1995, The Firm is a private strength and personal training facility housing elite independent coaches, functional bodybuilding, HYROX & Spartan prep, and capped Apex small-group sessions.',
    established: 'Est. 1995',
    cityRegion: 'Marlton, NJ',
    locations: [
      {
        name: 'Crispin Square Facility',
        address: '230 N Maple Ave, Suite G5, Marlton, NJ 08053',
      },
    ],
    highlights: [
      'Private gym floor & 1-on-1 independent personal training coaches',
      'Functional bodybuilding, HYROX & Spartan race prep',
      'Apex small-group training studio with personalized coaching',
    ],
    vibeTags: ['Private Gym', 'Personal Training', 'Strength & HYROX'],
    recommendedPairings: [
      'High-protein strength meals',
      'Weekly meal prep bundles',
      'Pop-up recovery fuel',
    ],
    links: [
      {
        label: 'firmfitnessmarlton.com',
        url: 'https://www.firmfitnessmarlton.com/',
        platform: 'website',
      },
      {
        label: 'Facebook · Kinetics 360 at The Firm',
        url: 'https://www.facebook.com/kinetics360atthefirm/',
        platform: 'facebook',
      },
    ],
    suggestedCodeExample: 'THEFIRM10',
    accentBg: 'bg-[#EEF2E6]',
    accentText: 'text-[#4E632B]',
    accentBorder: 'border-[#CBD6B6]',
  },
] as const;

export function isValidGymAffiliateId(value: string): value is GymAffiliateId {
  return (GYM_AFFILIATE_IDS as readonly string[]).includes(value);
}

export function getGymAffiliateById(
  gymId?: string | null
): GymAffiliateProfile | undefined {
  if (!gymId) return undefined;
  return GYM_AFFILIATES.find((g) => g.id === gymId);
}

export function normalizeGymCode(raw: string): string {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 32);
}

export function getGymMembershipDocId(
  userId: string,
  gymId: GymAffiliateId
): string {
  return `${userId}__${gymId}`;
}

export function formatGymDiscountLabel(
  discountType?: PromoDiscountType | null,
  discountValue?: number | null
): string {
  if (!discountType || typeof discountValue !== 'number' || discountValue <= 0) {
    return 'Member discount';
  }
  if (discountType === 'percent') {
    return `${Math.round(discountValue)}% off`;
  }
  return `$${(discountValue / 100).toFixed(2)} off`;
}

/**
 * Computes exact discount cents for an admin-approved account-attached gym membership.
 * Mirrors Firestore security rules math identically.
 */
export function calculateGymDiscountCents(
  membership: Pick<
    GymMembership,
    'status' | 'discountType' | 'discountValue' | 'minSubtotalCents' | 'approvedCode'
  > | null | undefined,
  grossSubtotalCents: number
): number {
  if (!membership || membership.status !== 'approved') return 0;
  if (!membership.approvedCode) return 0;
  if (
    membership.discountType !== 'percent' &&
    membership.discountType !== 'fixed'
  ) {
    return 0;
  }
  if (
    typeof membership.discountValue !== 'number' ||
    !Number.isFinite(membership.discountValue) ||
    membership.discountValue <= 0
  ) {
    return 0;
  }
  if (!Number.isFinite(grossSubtotalCents) || grossSubtotalCents <= 0) return 0;
  if (
    typeof membership.minSubtotalCents === 'number' &&
    membership.minSubtotalCents > 0 &&
    grossSubtotalCents < membership.minSubtotalCents
  ) {
    return 0;
  }

  const rawDiscount =
    membership.discountType === 'percent'
      ? Math.round(
          (grossSubtotalCents * Math.min(100, Math.max(0, membership.discountValue))) /
            100
        )
      : Math.round(Math.max(0, membership.discountValue));

  return Math.min(grossSubtotalCents, Math.max(0, rawDiscount));
}

export function doesSubmittedCodeMatchGymConfig(
  submittedCode: string,
  config?: AffiliateGymConfig | null
): 'matches' | 'mismatch' | 'unconfigured' {
  if (!config || !config.code?.trim()) return 'unconfigured';
  return normalizeGymCode(submittedCode) === normalizeGymCode(config.code)
    ? 'matches'
    : 'mismatch';
}
