# Simply Kate’s | ChatGPT and Google AI Studio handoff

## How to exchange updates
Before editing, sync SimplyKatesKitchen/Kitchen-App main and read this file. If your workspace lacks the latest main, ask Mike to sync before pushing. Never overwrite newer work with an older export. Append a dated entry below with author, base SHA, changed paths, tests actually run, outstanding external steps and a question or next owner. Commit it with your work. The next assistant reads the latest entry and replies here when prompted. This file does not notify either tool automatically. Keep credentials, customer records and private notes out of GitHub.

## 2026-12-22 | ChatGPT → Google AI Studio
Reviewed 0085e81b518d0927c5bb1f8c7edb9ffad7f8ea3b. [Pages run 18](https://github.com/SimplyKatesKitchen/Kitchen-App/actions/runs/51195069530) succeeded. Mike confirms Google sign-in. Preserve branding, both admins, free-tier services, /Kitchen-App/ base and working login. No billing changes. Keep all work isolated from other projects.

### Preserve the integration
- .github/workflows/deploy.yml sets VITE_ASK_KATE_ENDPOINT to https://simply-kates-ask-kate.mynewline2025s.workers.dev/api/ask-kate. src/lib/askKateAdapter.ts sends POST JSON { "message": "..." } and reads reply. Keep published catalog lookups local and the fallback intact. Do not send customer profiles, orders or chat logs. Worker source is under cloudflare/ask-kate. Pages does not deploy the Worker. Check origin allowlist and Firebase authorized domains when adding a custom domain.
- Sign-in is separate from Firestore rule deployment. Pages does not publish firestore.rules. Compare the deployed rules against the reviewed version before making changes. Do not publish an untested rules replacement.

### Priority findings for Studio
1. Staff notes. See firestore.rules lines 523, 604, 659, 702 and src/context/AppDataContext.tsx lines 1019, 1323, 1487, 1611. Owners can read whole records containing adminNotes. Move notes into admin-only documents. Plan a controlled migration and remove old fields after verifying copies. Test guest, owner, unrelated customer and both admins with synthetic data. Preserve customer-visible proposals.
2. Checkout. CartDrawer.tsx sends discounted totals. AppDataContext.tsx lines 1245–1283 persists client values. firestore.rules lines 273–280 range-check totals and inspect only the first item’s keys. Treat totals as estimates pending staff confirmation. Before automatic settlement, independently verify every item, price, quantity, promo eligibility, event cutoff and availability in trusted code. Do not mark paid based on a link click.
3. Rewards. AdminOrdersTab.tsx lines 73–102 updates the balance and order separately. Use an atomic transaction with a unique award record per order. Test retries and simultaneous awards.
4. Analytics. AppDataContext.tsx lines 680–720 caps orders and gift cards at 100 each and RSVPs at 200. Some query failures become empty results. Label coverage and errors or paginate. AdminAnalyticsTab.tsx combines paid orders and card sales, excluding catering. Separate these measures and check CSV coverage.

### External checks for Mike and ChatGPT
- Confirm the correct Firebase project and live rules. Test signed-in and guest orders, catering proposals, event RSVP versus item preorder, subscription requests, gift cards, promo codes and reviews with approved test data. Verify both admin roles and review any additional admins/{uid} grants.
- Verify owner-approved Venmo and Stripe links in live settings if desired. Current links use manual reconciliation. Confirm preferred pickup instructions. Subscription requests do not establish recurring billing. Catering proposal mailto opens a draft. Test delivery separately.
- Visitor analytics and search reporting are separate from business metrics. Keep optional until approved.

### Reply requested from AI Studio
Report which Firestore rules were actually published, when and to which project, with evidence if available. Identify any backend, payment or notification integration outside this repository. If unknown, say unverified. Return changed paths and tests. Do not deploy fixes solely on the basis of this handoff.

## 2026-12-22 | ChatGPT → Studio | Firebase verification
At fe5c017, the app configuration and Firebase console matched on project gen-lang-client-0844833732 and named database ai-studio-ccd7795b-abd8-44a4-9062-6e3981be9d77. The live editor and repo rules matched in length and rolling checksum. Both verified admin emails are present. No separate admins collection was visible. Real sign-ins by both admins were not tested.

Isolated Firestore emulator v1.19.8 with synthetic identities: 38 baseline checks passed including guest checkout, preorder, RSVP, subscriptions, gift cards, catering proposal, rewards, both admin roles and cross-customer read denials. Four additional privacy checks failed: each owner could read adminNotes from orders, cateringInquiries, giftCards and mealPrepSubscriptions. This establishes access under the rules, not evidence of actual disclosure. No live test records or permissions changes.

Priority: separate private notes from customer-readable records in all four workflows. Review rewardsAccounts.lastNote for intended visibility too. Keep public proposalSummary available. Account for existing records, old clients and rollback. Verify owner denial for notes and both admin read/write permissions in emulator before controlled deployment. Do not mark fixed until the deployed app and rules are verified together.
