# Simply Kate's Operations Guide

Production storefront: `https://simply-kates-kitchen.mynewline2025s.workers.dev/` (root `/`, hosted on Cloudflare Workers via `wrangler.jsonc` from `SimplyKatesKitchen/Kitchen-App` `main`).
Legacy redirect mirror: `https://simplykateskitchen.github.io/Kitchen-App/` (forwards old links, preserves `discover/...`, query strings, and `#/...` hashes, and unregisters old `/Kitchen-App/sw.js` service workers after live Cloudflare checks pass).

The storefront serves customers directly, and signed-in admins manage daily work from the Admin Dashboard. Authorized admin accounts:
- `mynewline2025s@gmail.com` — **Administrator**
- `simplykatesllc@gmail.com` — **Master Chef**

## Daily Routine

1. Open **Admin → Notifications** and **Operations → System health & recovery**. Watch for collection read warnings, high daily volume, or overdue unpaid orders.
2. Open **Orders** and verify Square or Venmo receipts before confirming orders. Payment is due at checkout via manual Square or Venmo links; no cash or payment at pickup. Clicking a payment link never marks an order paid.
3. Open **Prep Sheet** to review paid dish totals, print portion labels, check grocery estimates, and mark orders Ready or Handed Off during pickup windows.
4. Open **Operations → Weekly kitchen plan** to review 4-week paid demand, payment review exceptions, pop-up event sales, supplier stock checks, and waste logs.
5. Check **Catering** for new inquiries, **Promos & Reviews** for pending customer reviews, and **Rewards & Gifts** for gift card activations.

## Weekly Routine

1. In **Operations**, update stock and pickup slot limits for the next drop, adjust open/close cutoff times, and publish the cycle.
2. After publishing major menu changes, rebuild the Cloudflare production deployment (`node checks/edge.mjs`) so static `/discover/` search pages, `sitemap.xml`, and `kitchen-sitemap.xml` refresh cleanly. The live SPA reads current menu items directly from Firestore immediately.
3. Review **Insights → Finance** for period sales, margins, voided expenses, and CSV exports.
4. Review **Visitors** for storefront conversion, search gaps, Ask Kate / Admin AI coverage, campaign links, and Search Console performance.
5. Run a manual encrypted `.skbk` backup in **Operations → System health & recovery** (and verify it locally with the passphrase) until the private nightly `SimplyKatesKitchen/Kitchen-Vault` workflow passes a verified recovery drill.

## Hosting, Domain & Deployment Separation

- **Primary Production (`wrangler.jsonc`)**: Serves static storefront assets from `./dist` at root `/` plus `/api/*` for Ask Kate and Admin Guide AI (`KITCHEN_ORIGIN=https://simply-kates-kitchen.mynewline2025s.workers.dev`).
- **Legacy AI Worker (`cloudflare/ask-kate/wrangler.jsonc`)**: Kept completely independent from root `wrangler.jsonc`.
- **Legacy GitHub Pages (`.github/workflows/deploy.yml`)**: Runs typecheck, business tests, Firestore emulator rules tests, auth check, discovery tests, browser smoke tests, and live Cloudflare uptime verification before publishing the forwarding-only `legacy-site` bundle.
- **Custom Domain (`simplykateskitchen.shop`)**: Leave DNS unchanged until Kate approves cutover. At cutover, attach the domain in Cloudflare, add it to Firebase Authentication Authorized Domains, update `KITCHEN_ORIGIN` / `VITE_KITCHEN_URL`, and verify Search Console + Bing Webmaster properties.

## Payments (Batch 12)

- Current mode: Manual Square Payment Link + Venmo checkout with receipt verification in Admin → Orders.
- Deferred: Official Square Merchant OAuth, dynamic Checkout links, and automated Square webhooks remain deferred until Kate explicitly grants Square merchant authorization.

## Customer Communication & Alerts (Batch 13)

- Active: In-app Notification Center (`#/notifications`), Admin Notification Center, on-device opt-in order alerts while the app is open (`DeviceAlerts`), pickup `.ics` calendar downloads, and pinned kitchen announcements.
- Not active yet: Background push notifications when the app is closed, automated email blasts, and paid SMS gateways. Users can opt out of optional updates or unsubscribe in Account settings while keeping transactional order updates visible.

## Security, MFA, Privacy & Backups (Batch 14)

- **Admin MFA**: Keep Google 2-Step Verification active on both `mynewline2025s@gmail.com` and `simplykatesllc@gmail.com`, and require GitHub 2FA for repository maintainers.
- **Private Data**: Internal admin notes live strictly in `/staffNotes` (never on customer-readable documents). Customer profiles (`/users/{uid}`) and orders are strictly isolated by owner UID or verified admin email.
- **Nightly Vault**: See `maintenance/README.md` for provisioning the read-only `kitchen-backup` service account (`setup-reader.sh`), setting `VAULT_PASSWORD` / `KITCHEN_WIF` / `KITCHEN_READER` in private `SimplyKatesKitchen/Kitchen-Vault`, checking daily run alerts, 7-day artifact retention, and rehearsing restores only against an isolated test database or emulator.
- **Account Deletion & Retention**: Customers can edit or clear optional profile fields anytime in Account and request full account removal directly from Simply Kate's; completed order/payment accounting records are retained as needed for bookkeeping.

## Reliability, Scale & Future Staff / Multi-Location Readiness (Batch 16)

- Admin queries enforce read caps and pagination to stay comfortably inside Firestore's free tier; monitor daily usage in **Operations → System health & recovery**.
- **Staff Roles & Multi-Location Review**: No additional staff accounts or secondary locations are enabled right now. Both current owner-admin accounts remain unchanged. Future multi-staff or multi-location support will introduce explicit `locationId` scoping on `orders`, `operations`, `menuItems`, and role documents in `firestore.rules` before granting any new access.

## Free-Tier Guardrails & Recovery

- Free tiers apply to Firebase, Cloudflare Workers, and GitHub Actions. Defer heavy exports during traffic spikes.
- If a check fails in `.github/workflows/health.yml` or `deploy.yml`, inspect Firestore rules/usage, Cloudflare Worker logs, and recent commits in `SimplyKatesKitchen/Kitchen-App`. Keep `SimplyKatesKitchen/Kitchen-Vault` strictly disconnected from public deployments.
