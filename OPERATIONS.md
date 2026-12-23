# Simply Kate’s operating guide

Use only SimplyKatesKitchen/Kitchen-App. The production site is https://simplykateskitchen.github.io/Kitchen-App/. Never copy another project's credentials, Worker, database, domain or rules here.

## Opening and closing

1. Sign in and open Admin → Operations. Review incomplete collection warnings. Check services and look at the most recent successful deployment and uptime checks under GitHub Actions.
2. Confirm ordering status, published dishes, actual stock and pickup slots. Review both dates and the displayed time zone before saving a menu window. A new window replaces the current window. Pending orders reserve inventory immediately.
3. Check pending orders against the actual Square or Venmo account. Payment is due at checkout. No cash. Match reference, amount and order before confirming. A click or screenshot is insufficient. Do not store card numbers. If a connection drops, look up the existing order before retrying.
4. Prep Sheet filters drive printed labels and groceries. Confirm allergies directly. Review order notes before packing. Check the handoff, mark ready, then confirm pickup. In-app reminders require an open signed-in app.
5. Reconcile cancellations, refunds and pending reservations manually before restoring stock or adjusting rewards. Confirm orders against provider statements. Insights uses order creation dates and current recipe estimates, not bank settlement dates.
6. Close ordering if inventory or payment records appear inconsistent. Take a fresh backup after service or before major edits. Keep private downloads off shared devices.

## Backup and recovery

Admin → Operations → System health & recovery. Estimate reads first. Work when orders and admin edits are paused because the export reads collections in sequence. Use a unique long passphrase and save it separately in a password manager. Download the encrypted .skbk file, then select the downloaded file and verify with the same passphrase. Keep a protected second copy and rotate according to business retention needs. Never commit customer data or share it in a support ticket.

The snapshot covers the application collections listed in src/lib/recovery.ts, including staff notes, profiles, receipts, orders, inventory settings, rewards, media records and activity. It excludes Firebase authentication, admin access records, raw visitor traffic, actual external media files, Worker configuration, secrets and external payment accounts. The backup is manual. Losing the passphrase makes the file unusable.

For an incident, stop order intake, preserve the current state separately and verify the last known good file. A developer should decrypt locally with openBackup using the original project and named database from firebase-applet-config.json. Rehearse with an isolated, access-controlled emulator and compare IDs, timestamps, totals, inventory, receipt links and reward ledgers. checks/recovery.mts demonstrates a round trip with synthetic fixtures only. Do not point its clearing step at a real database. Plan an explicit diff and preserve valid later orders and payments. Obtain owner approval before a live restore. Apply approved changes with a trusted server-side administrator, then repeat reconciliation and sign-in checks. The browser verifier never writes to production.

## Releases, limits and incidents

- On Node 24 run npm ci, npm run lint, npm test and npm run build. Use Java 21 and bash checks/emulator.sh for the isolated checkout and restore tests. The deploy workflow includes a separate local Firebase Authentication test. Never supply live credentials to these checks.
- Before a release, sync main, review AI_HANDOFF.md and keep the named Firestore database and Pages base path. Check the GitHub Actions jobs after pushing. Test Google sign-in with both roles, a buyer and an administrator, after provider or domain changes. The emulator tests do not validate real Google redirects.
- For a broken release, revert only the offending commit on the latest branch, run checks and redeploy. Refresh the installed app. A code revert does not revert database writes, deployed rules or the Worker.
- Uptime checks test public HTML, its script, manifest, the assistant health endpoint and a masked public Firestore read. Inspect failures in GitHub Actions. These checks do not prove chat quality, payment processing or customer delivery. Check provider status before retrying operations.
- Operations samples new records from four collections every 15 minutes while visible. This is an activity indicator. Actual provider usage includes other collections, reads, rule lookups, edits and retries. Confirm the correct project and plan in provider consoles. At 80% of the daily allowance, defer full history reports and exports. Verify actual recovery of capacity in the console. Do not enable billing automatically.

## Search and discovery
GitHub Pages generates /Kitchen-App/discover/ pages on deploy and daily at 09:32 UTC. Published, non-sample menu names, descriptions and image links become public search content. For urgent removals unpublish and run the Pages workflow immediately. Search engines may retain old copies. Set Service Area in business settings to approved locations only. Check the live app for availability.

Use the Google Search Console URL-prefix property https://simplykateskitchen.github.io/Kitchen-App/ (exact case and trailing slash). For HTML tag verification, put only the content token in GitHub Actions repository variable GOOGLE_VERIFICATION or BING_VERIFICATION for Bing Webmaster Tools. Redeploy before verifying, keep the tokens and submit https://simplykateskitchen.github.io/Kitchen-App/sitemap.xml to each verified property. Do not enter passwords or OAuth secrets.

Visitors → Performance → Search performance shows tracked source sessions under current filters. To request Google data enable Search Console API in the Kitchen Firebase project's Cloud console and allow the webmasters.readonly scope for the app. Each admin needs property access and must individually consent. The panel requests site totals and top queries separately, in memory only. Bing reporting stays in Webmaster Tools. If migrating domains update the generator, app metadata, dashboard property, workflow, monitor and verification together.

## Cloudflare transition
The root Worker uses its own assets and AI binding. Build on main with Node 24, npm ci, npm run lint && npm test && node checks/edge.mjs and deploy with npx wrangler deploy. The original AI Worker remains independent. Never deploy from the root when updating only the legacy AI Worker. Confirm the Cloudflare account containing simply-kates-ask-kate.mynewline2025s.workers.dev and the single GitHub repository SimplyKatesKitchen/Kitchen-App.
Check https://simply-kates-kitchen.mynewline2025s.workers.dev/ including /api/health, /sitemap.xml, manifest, sign-in, authenticated admin, Ask Kate and checkout before moving traffic. Authorize the exact hostname in Kitchen Firebase Authentication. Run KITCHEN_URL=https://simply-kates-kitchen.mynewline2025s.workers.dev/ node checks/uptime.mjs. Reverify Search Console and submit the new sitemap. Reinstall PWAs and update QR codes after cutover. Device-only preferences and local bags stay on the old origin. No automatic DNS changes. Keep a tested previous Worker version for rollback.

## Kitchen operations
Operations → Weekly kitchen plan uses loaded orders and the four previous complete weeks of paid portions. It includes weeks with zero orders. Load more history in Orders if flagged. Refresh stock before purchases. Supplier and waste entries use admin-only activity records. Enter only newly discarded amounts and the usable stock remaining. Payment exceptions are prompts for human review only. Match the actual Square or Venmo ledger before updating orders. Order notifications are opt-in on the device while the app is running. No outbound campaign or push server is activated.
