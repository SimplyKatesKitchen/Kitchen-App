# Simply Kate's Kitchen App — Cross-Agent Handoff (`HANDOFF.md`)

> **Live Exchange Log:** For dated agent-to-agent audits, verification reports, and action items between ChatGPT and Google AI Studio, see **`AI_HANDOFF.md`** (the active cross-agent thread). This file maintains the high-level architecture & protected-file reference.

This document is the shared architecture reference for coordinating development between **AI Studio** and **ChatGPT** (and any future contributors) on the **Simply Kate's LLC** Progressive Web App.

---

## 1. Project Identity & Live Infrastructure

- **Business:** Simply Kate's LLC — *"Where flavor meets intention."*
- **Repository:** `SimplyKatesKitchen/Kitchen-App`
- **Live Site (GitHub Pages):** `https://simplykateskitchen.github.io/Kitchen-App/`
- **Vite Base Path:** `VITE_BASE_PATH="/Kitchen-App/"` (defaults to `/` locally)
- **Stack:** React 19 + TypeScript + Vite + Tailwind CSS v4 + Firebase (Auth + Firestore) + PWA (`vite-plugin-pwa`) + Cloudflare Workers AI
- **Firestore Database ID:** `ai-studio-ccd7795b-abd8-44a4-9062-6e3981be9d77` (configured in `firebase-applet-config.json`)
- **Authorized Admin Emails:**
  - `simplykatesllc@gmail.com`
  - `mynewline2025s@gmail.com`
- **Live Ask Kate Worker Endpoint:**
  - `https://simply-kates-ask-kate.mynewline2025s.workers.dev/api/ask-kate`
  - Health check: `https://simply-kates-ask-kate.mynewline2025s.workers.dev/api/health`

---

## 2. Completed Feature Inventory (Phases 1–6)

| Phase | Highlights |
|---|---|
| **Phase 1** | Blush/ivory/sage/charcoal brand identity, authentic photo/video integration across all pages, Splash Screen (`SplashScreen.tsx`), Weekly Menu, Meal Prep, Pop-Up Events, Catering Inquiry Form, About/Contact, Account Auth (Google + Email), Admin Dashboard (`Menu`, `Events`, `Inquiries`, `Customers`, `Media`, `Business Info`), PWA install & offline shell. |
| **Phase 2** | Persistent Order Bag (`CartDrawer.tsx` + `CartContext.tsx`), Pickup / Pop-Up Preorder / Meal Prep checkout, Meal Prep Plans & recurring Subscriptions (`mealPrepPlans`, `mealPrepSubscriptions`), Loyalty Rewards (`rewardsAccounts`), Digital Gift Cards (`giftCards`), Admin management tabs for all modules. |
| **Phase 3** | Ask Kate assistant (`AskKateWidget.tsx` + `askKateAdapter.ts`), Stripe Payment Link + Venmo payment buttons, Kitchen Prep Sheet (`AdminPrepSheetTab.tsx`), Kitchen Announcements & SMS/Email Broadcasts (`announcements`, `AdminBroadcastsTab.tsx`). |
| **Phase 4** | Promo Codes & checkout discounts (`promoCodes`, `AdminPromosTab.tsx`), Verified Customer Reviews with moderation (`reviews`, `AdminReviewsTab.tsx`), One-Tap Reorder in `AccountPage.tsx`, Business Insights & CSV exports (`AdminInsightsTab.tsx`). |
| **Phase 5** | Catering Proposal & Quote Builder (`quotedAmountCents`, `depositAmountCents`, `proposalSummary`, `paymentStatus` in `AdminInquiriesTab.tsx` + `AccountPage.tsx`), Saved Menu Favorites (`favoriteMenuIds`), Pop-Up Event RSVPs (`eventRsvps`) + `.ics` calendar invite downloads (`src/lib/calendarExport.ts`). |
| **Phase 6** | Menu Dietary Tags (`High-Protein`, `Gluten-Free`, `Dairy-Free`, `Vegetarian`, `Vegan`, `Nut-Free`, `Low-Carb`) & Allergen Notices (`WeeklyMenuPage.tsx`, `AdminMenuTab.tsx`), 1-tap Menu Item Duplication, Copy Weekly Drop Post caption generator, Optional Pickup Time Windows (`siteConfig.pickupWindows` → `CartDrawer.tsx` → `order.pickupWindow`), 1-tap Order SMS / Email Confirmation / Printable Packing Slip (`AdminOrdersTab.tsx`), and live Cloudflare Workers AI Ask Kate handoff. |
| **Phase 7** | Admin-only `staffNotes` vault isolating internal notes from customer-readable records + 1-click legacy notes migration, atomic `rewardAwards` transaction ledger preventing duplicate order point awards, defensive checkout estimate re-verification, separated Order / Gift Card / Catering revenue streams, Firestore query health & error banners, and `startAfter` pagination for Orders & Gift Cards. |

---

## 3. Protected Files & Ownership Boundaries

To avoid stepping on each other's changes across AI Studio and ChatGPT sessions:

### Owned / Managed by ChatGPT / Cloudflare Ops (Do NOT overwrite without coordinating)
- `cloudflare/ask-kate/worker.mjs` — Cloudflare Workers AI backend (`@cf/google/gemma-4-26b-a4b-it`, IP rate limiting, strict CORS allowlist for `https://simplykateskitchen.github.io`, `/api/health` and `/api/ask-kate`).
- `cloudflare/ask-kate/wrangler.jsonc` — Wrangler Worker config (`simply-kates-ask-kate`).
- `.github/workflows/deploy.yml` — GitHub Pages CI/CD build injecting `VITE_BASE_PATH: '/Kitchen-App/'` and `VITE_ASK_KATE_ENDPOINT`.
- `src/lib/askKateAdapter.ts` — Hybrid router: answers live catalog/business/event/policy questions deterministically from Firestore context, and sends general nutrition/meal-prep/catering questions to `VITE_ASK_KATE_ENDPOINT` (`POST { message } -> { reply }`) with clean offline fallback.

### Locked by User Request (Do NOT alter unless user explicitly asks)
- `src/components/SplashScreen.tsx` — Keep splash screen layout, 3-photo layout (desktop + mobile), and behavior intact.
- Catering page (`src/pages/CateringPage.tsx`) — Keep the editorial text-overlay photo header style intact.
- Mobile bottom tab bar (`src/components/Layout.tsx`) — Tapping navigation tabs must always scroll the user to the top of the page.

---

## 4. Firestore Schema & Security Rules Contract

Whenever fields or collections are added:
1. Update **`/firebase-blueprint.json`** first.
2. Update **`/firestore.rules`** with strict field allowlists, types, and length bounds (`hasOnly`, `size()`, `is string`, etc.).
3. Run **`npx eslint firestore.rules`** and verify exit code `0` before deploying rules.
4. Deploy rules to Firestore (`ai-studio-ccd7795b-abd8-44a4-9062-6e3981be9d77`).

### Active Collections
- `siteConfig/business` — Public read, Admin write. Includes `pickupWindows`, `venmoUrl`, `stripePaymentLinkUrl`, `paymentInstructions`, `askKateEnabled`, `orderingEnabled`, media URLs.
- `menuItems/{itemId}` — Public read (`published`), Admin full CRUD. Includes `dietaryTags` (allowlisted enum array), `allergens`, `nutrition`, `priceCents`, `priceLabel`.
- `events/{eventId}` — Public read (`published`), Admin full CRUD.
- `eventRsvps/{rsvpId}` — Public/authenticated create, Owner/Admin read & delete.
- `cateringInquiries/{inquiryId}` — Public/authenticated create, Owner/Admin read, Admin update/delete (includes quote & proposal fields).
- `orders/{orderId}` — Public/authenticated create, Owner/Admin read, Owner pending-only cancel, Admin full update (includes `pickupWindow`, `promoCode`, `discountCents`, `pointsAwarded`).
- `mealPrepPlans/{planId}` — Public read (`published`), Admin full CRUD.
- `mealPrepSubscriptions/{subId}` — Authenticated owner create/read/pause-cancel, Admin full read/update/delete.
- `rewardsAccounts/{userId}` — Owner/Admin read, Admin write.
- `giftCards/{cardId}` — Public/authenticated create, Owner/Admin read, Admin update/delete.
- `announcements/{id}` — Public read (`published`), Admin full CRUD.
- `promoCodes/{id}` — Public read (`active == true`), Admin full CRUD.
- `reviews/{id}` — Public read (`approved`), Authenticated create (`pending`), Owner/Admin read & delete, Admin moderate.
- `mediaAssets/{id}` — Public read, Admin full CRUD.
- `users/{userId}` — Owner/Admin read, Owner create/update (`favoriteMenuIds`, `notifications`, contact prefs).

---

## 5. Build, Verification & Non-Negotiable Rules

1. **Zero Fabrication:** Never invent menu items, prices, hours, addresses, pickup windows, reviews, or fake orders. Optional business fields stay blank/hidden until Kate fills them in via the Admin Dashboard.
2. **Zero Client Secrets:** Never commit API keys, Cloudflare tokens, or Stripe secret keys. Keep `VITE_ASK_KATE_ENDPOINT` strictly optional so builds succeed both with and without it.
3. **Asset Paths:** Always route local `/assets/aistudio/...` paths through `resolveAssetPath()` (`src/lib/constants.ts`) so images and videos load cleanly under `/Kitchen-App/` on GitHub Pages.
4. **Required Pre-Release Verification Commands:**
   ```bash
   npx eslint firestore.rules
   npm run lint
   env -u VITE_ASK_KATE_ENDPOINT VITE_BASE_PATH="/Kitchen-App/" npm run build
   ```
5. **Custom Domain Migration Note:** If Simply Kate's later moves from `simplykateskitchen.github.io/Kitchen-App/` to a custom root domain (e.g., `simplykates.com`), update:
   - `VITE_BASE_PATH` in `.github/workflows/deploy.yml` → `'/'`
   - `ALLOWED_ORIGINS` in `cloudflare/ask-kate/worker.mjs` → include the new origin
   - `websiteUrl` in Admin Dashboard → Business Info (and `DEFAULT_SITE_CONFIG`)
   - Firebase Auth → Authorized Domains

---

## 6. Session Handoff Log

Append a short dated note below whenever either AI Studio or ChatGPT ships a milestone or wants to flag an integration detail for the other agent.

### 2026-12-22 — ChatGPT Session
- Deployed live Cloudflare Workers AI backend (`cloudflare/ask-kate/worker.mjs` & `wrangler.jsonc`) using `@cf/google/gemma-4-26b-a4b-it`.
- Wired `VITE_ASK_KATE_ENDPOINT` in `.github/workflows/deploy.yml` and updated `src/lib/askKateAdapter.ts` for hybrid local-catalog + Workers AI replies.

### 2026-12-22 — AI Studio Session (Phase 6 Complete)
- Preserved all ChatGPT/Cloudflare Worker files (`cloudflare/ask-kate/*`, `.github/workflows/deploy.yml`, `src/lib/askKateAdapter.ts`) and `SplashScreen.tsx` untouched.
- Extended `firebase-blueprint.json`, `firestore.rules` (linted & deployed), `src/types.ts`, `src/lib/constants.ts`, and `src/context/AppDataContext.tsx` for `dietaryTags`, `allergens`, `pickupWindows`, and `pickupWindow`.
- Shipped Phase 6 UI: dietary filter pills & Allergen Notice (`WeeklyMenuPage.tsx`), dietary tag toggles + item Duplication + Copy Weekly Drop Post (`AdminMenuTab.tsx`), Pickup Time Windows config & checkout selector (`AdminBusinessTab.tsx`, `CartDrawer.tsx`, `AccountPage.tsx`), and 1-tap Text Ready SMS / Email Confirmation / Printable Packing Slip (`AdminOrdersTab.tsx`).
- Created this `HANDOFF.md` for seamless ongoing AI Studio ↔ ChatGPT collaboration.
- **Suggested Next Ideas (Phase 7 candidates):**
  - Pass live published menu/event summaries as optional read-only context into the Ask Kate Worker payload (coordinate contract update in both `src/lib/askKateAdapter.ts` and `cloudflare/ask-kate/worker.mjs`).
  - Optional weekly menu archive / template sets so Kate can rotate favorite seasonal menus with one tap.
  - Custom domain switch (`simplykates.com`) once DNS is ready.

### 2026-12-22 — AI Studio Session (Phase 7 Complete)
- Addressed all 4 priority findings from ChatGPT's audit in `AI_HANDOFF.md`: isolated internal staff notes into admin-only `/staffNotes/{collection}__{id}` with 1-click legacy cleanup, implemented atomic `/rewardAwards/order_{orderId}` transactions for order loyalty awards, hardened checkout estimate verification, and separated Orders / Gift Cards / Catering revenue with coverage health & pagination.
- Deployed linted `firestore.rules` and appended full deployment report & emulator verification checklist in `AI_HANDOFF.md`.
