import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  calculateGymDiscountCents,
  doesSubmittedCodeMatchGymConfig,
  formatGymDiscountLabel,
  getGymAffiliateById,
  getGymMembershipDocId,
  GYM_AFFILIATE_IDS,
  GYM_AFFILIATES,
  isValidGymAffiliateId,
  normalizeGymCode,
} from '../src/lib/affiliates.ts';

// 1. All 4 required gyms & exact user-provided social/web URLs
assert.deepEqual(
  [...GYM_AFFILIATE_IDS],
  ['club-sweat', 'gfit-cherry-hill', 'laughing-buddha', 'the-firm']
);
assert.equal(GYM_AFFILIATES.length, 4);

const clubSweat = getGymAffiliateById('club-sweat');
const gfit = getGymAffiliateById('gfit-cherry-hill');
const buddha = getGymAffiliateById('laughing-buddha');
const theFirm = getGymAffiliateById('the-firm');

assert.ok(clubSweat && gfit && buddha && theFirm);

const allLinks = GYM_AFFILIATES.flatMap((g) => g.links.map((l) => l.url));
for (const expectedUrl of [
  'https://www.instagram.com/clubsweat.community/',
  'https://www.instagram.com/gfitwomen_cherryhill/',
  'https://www.gfitwomen.com/cherry-hill/',
  'https://www.instagram.com/laughingbuddhahotyoga/',
  'https://www.hotyoga.guru/',
  'https://www.firmfitnessmarlton.com/',
  'https://www.facebook.com/kinetics360atthefirm/',
]) {
  assert.ok(allLinks.includes(expectedUrl), `Missing expected gym link: ${expectedUrl}`);
}

// Laughing Buddha has all 3 NJ locations
assert.equal(buddha.locations.length, 3);
assert.deepEqual(
  buddha.locations.map((l) => l.name),
  ['Mount Laurel', 'West Deptford', 'Washington Township']
);

// The Firm has exact Marlton street address
assert.ok(theFirm.locations[0].address.includes('230 N Maple Ave'));
assert.ok(theFirm.locations[0].address.includes('08053'));

// 2. Pure helper validation
assert.equal(isValidGymAffiliateId('club-sweat'), true);
assert.equal(isValidGymAffiliateId('unknown-gym'), false);
assert.equal(normalizeGymCode('  club-sweat 10! '), 'CLUB-SWEAT10');
assert.equal(getGymMembershipDocId('uid123', 'gfit-cherry-hill'), 'uid123__gfit-cherry-hill');
assert.equal(formatGymDiscountLabel('percent', 15), '15% off');
assert.equal(formatGymDiscountLabel('fixed', 750), '$7.50 off');

// 3. Admin code matching helper
assert.equal(doesSubmittedCodeMatchGymConfig('ABC10', null), 'unconfigured');
assert.equal(
  doesSubmittedCodeMatchGymConfig('  abc-10 ', {
    id: 'club-sweat',
    gymId: 'club-sweat',
    gymName: 'Club Sweat',
    code: 'ABC-10',
    discountType: 'percent',
    discountValue: 10,
    minSubtotalCents: 0,
    active: true,
    appliesToOnline: true,
    appliesToPopups: true,
    updatedBy: 'admin-test',
    updatedAt: null,
  }),
  'matches'
);
assert.equal(
  doesSubmittedCodeMatchGymConfig('WRONG', {
    id: 'club-sweat',
    gymId: 'club-sweat',
    gymName: 'Club Sweat',
    code: 'ABC-10',
    discountType: 'percent',
    discountValue: 10,
    minSubtotalCents: 0,
    active: true,
    appliesToOnline: true,
    appliesToPopups: true,
    updatedBy: 'admin-test',
    updatedAt: null,
  }),
  'mismatch'
);

// 4. Discount calculation mirrors Firestore rules
assert.equal(
  calculateGymDiscountCents(
    {
      status: 'approved',
      approvedCode: 'PRIVATE10',
      discountType: 'percent',
      discountValue: 10,
      minSubtotalCents: 5000,
    },
    6000
  ),
  600
);

// Below min subtotal -> 0
assert.equal(
  calculateGymDiscountCents(
    {
      status: 'approved',
      approvedCode: 'PRIVATE10',
      discountType: 'percent',
      discountValue: 10,
      minSubtotalCents: 5000,
    },
    4500
  ),
  0
);

// Fixed discount capped at subtotal
assert.equal(
  calculateGymDiscountCents(
    {
      status: 'approved',
      approvedCode: 'FLAT20',
      discountType: 'fixed',
      discountValue: 2000,
      minSubtotalCents: 0,
    },
    1500
  ),
  1500
);

// Pending or denied memberships NEVER yield a discount
assert.equal(
  calculateGymDiscountCents(
    {
      status: 'pending',
      approvedCode: 'PRIVATE10',
      discountType: 'percent',
      discountValue: 10,
      minSubtotalCents: 0,
    },
    6000
  ),
  0
);
assert.equal(
  calculateGymDiscountCents(
    {
      status: 'denied',
      approvedCode: 'PRIVATE10',
      discountType: 'percent',
      discountValue: 10,
      minSubtotalCents: 0,
    },
    6000
  ),
  0
);

// 5. Privacy assertions: public pages never read admin affiliateGyms or print example codes
const affiliatesPageSrc = readFileSync(new URL('../src/pages/AffiliatesPage.tsx', import.meta.url), 'utf8');
const membershipsSecSrc = readFileSync(
  new URL('../src/components/AccountMembershipsSection.tsx', import.meta.url),
  'utf8'
);
for (const [label, src] of [
  ['AffiliatesPage.tsx', affiliatesPageSrc],
  ['AccountMembershipsSection.tsx', membershipsSecSrc],
]) {
  assert.ok(!src.includes('affiliateGyms'), `${label} must not access admin-only affiliateGyms`);
  assert.ok(
    !src.includes('suggestedCodeExample'),
    `${label} must not display suggestedCodeExample to customers`
  );
  for (const example of ['CLUBSWEAT10', 'GFITCH10', 'BUDDHA10', 'THEFIRM10']) {
    assert.ok(!src.includes(example), `${label} must not leak example code ${example}`);
  }
}

// The Firm matches Laughing Buddha's olive green accent for Kate's Post-Workout Pairing box
assert.equal(theFirm.accentBg, buddha.accentBg);
assert.equal(theFirm.accentText, buddha.accentText);
assert.equal(theFirm.accentBorder, buddha.accentBorder);
assert.equal(theFirm.accentBg, 'bg-[#EEF2E6]');
assert.equal(theFirm.accentText, 'text-[#4E632B]');
assert.equal(theFirm.accentBorder, 'border-[#CBD6B6]');

// Ask Kate AI & Worker prompts know all 4 gyms, The Firm's post-workout pairing, and private membership flow
const askKateSrc = readFileSync(new URL('../src/lib/askKateAdapter.ts', import.meta.url), 'utf8');
const workerSrc = readFileSync(new URL('../cloudflare/ask-kate/worker.mjs', import.meta.url), 'utf8');
assert.ok(askKateSrc.includes('GYM_AFFILIATES'), 'Ask Kate adapter must ground answers in GYM_AFFILIATES');
for (const phrase of [
  'Club Sweat',
  'GFiT Cherry Hill',
  'Laughing Buddha',
  'The Firm',
  'High-protein strength meals',
  'Weekly meal prep bundles',
  'Pop-up recovery fuel',
  'Account -> Memberships',
]) {
  assert.ok(workerSrc.includes(phrase), `Worker AI prompt missing expected gym info: ${phrase}`);
}

// Firestore rules protect affiliateGyms strictly for admins and enforce pending on customer create
const rulesSrc = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');
assert.ok(
  /match \/affiliateGyms\/\{gymId\}[\s\S]*?allow get: if isAdmin\(\)[\s\S]*?allow list: if isAdmin\(\);/.test(
    rulesSrc
  ),
  'affiliateGyms must restrict get & list strictly to isAdmin()'
);
assert.ok(
  /match \/gymMemberships\/\{membershipId\}[\s\S]*?incoming\(\)\.status == 'pending'/.test(
    rulesSrc
  ),
  'gymMemberships customer create must enforce pending status'
);

console.log('affiliates checks ok');
