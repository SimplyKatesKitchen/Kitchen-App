# Kitchen recovery and hosting handoff

The storefront builds on Cloudflare from SimplyKatesKitchen/Kitchen-App main. GitHub Pages publishes forwarding files only after the live Cloudflare checks pass. The daily Pages job does not refresh Cloudflare meal search pages. Rebuild the Cloudflare production branch after menu changes for fresh static discovery pages. The app loads current menus from Firestore. Keep Square and Venmo manual. Never put private data or credentials in this public repository.

## Nightly backups

The private SimplyKatesKitchen/Kitchen-Vault workflow runs at 08:23 UTC and skips until both variables exist. Preserve manual encrypted exports until a production snapshot passes a recovery drill.

1. Review setup-reader.sh in the Kitchen account. It creates a dedicated trust pool, provider and service account with read access to the named database, including private records. The export includes only the recovery module's selected documents. No access to Firebase Auth users or image binaries is included. Run once from the Kitchen project in Cloud Shell. If partially provisioned, inspect existing grants before continuing. Do not broaden scope if authorization fails.
2. In Kitchen-Vault only, under Settings → Secrets and variables → Actions, set VAULT_PASSWORD as a repository secret using a unique randomly generated password of at least 32 characters. Keep a separate copy in a password manager. Never paste it into chat. Set KITCHEN_WIF and KITCHEN_READER as repository variables using the script output. Treat anyone able to change the private workflow as a database reader. Require two-factor authentication for maintainers.
3. Run Private Kitchen recovery on main. Confirm a successful seal job and download its .skbk artifact to a trusted device. Check decryption with the recovery screen without applying writes. Rehearse actual restoration only against an isolated test database or emulator. Keep an independent encrypted copy before password changes. A skipped run is not a backup.
4. Artifacts expire after seven days. Check failures daily, including Actions storage and minute limits. Snapshot guards stop oversized jobs and do not guarantee the project's overall quota. Review pinned code before upgrading. Disable the job and remove its viewer grant if retiring it.

The GitHub-connected Cloudflare app should only access Kitchen-App. Never connect the vault to the public deployment.
