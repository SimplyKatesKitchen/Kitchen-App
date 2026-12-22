# Simply Kate's LLC — Security Specification (Phase 1)

## 1. Data Invariants

1. **Administrator Privilege Integrity**: Only verified Firebase Auth accounts matching `simplykatesllc@gmail.com` or `mynewline2025s@gmail.com` (with `email_verified == true`), or UIDs explicitly stored in `/admins/{uid}`, hold administrative permissions.
2. **Menu & Event Visibility Separation**: Public visitors may only read `/menuItems` and `/events` documents where `status == 'published'`. Drafts and unpublished items are strictly limited to administrators.
3. **PII Isolation**: Customer profiles (`/users/{userId}`) and catering inquiries (`/cateringInquiries/{inquiryId}`) contain PII (email, phone, location) and may never be read or listed by other customers.
4. **No Self-Escalation**: Customer profile writes forbid setting or modifying privileged fields (`role`, `isAdmin`, `rewardsPoints`).
5. **Input Validation & Bounds**: Every string field enforces explicit maximum length; document IDs match `^[a-zA-Z0-9_-]+$`; shadow fields are rejected via `hasOnly()`.
6. **Temporal Integrity**: Creation and update timestamps require server time (`request.time`), and `createdAt` / `createdBy` / `uid` remain immutable after creation.
7. **Zero Client-Side Secrets**: Only public Firebase web config is used in client code; Cloudflare Workers AI endpoints and private credentials are excluded from Phase 1 client bundles.

## 2. The "Dirty Dozen" Adversarial Test Payloads

1. **Unverified Admin Email Spoof**: `{ auth: { email: 'simplykatesllc@gmail.com', email_verified: false } }` reading `/cateringInquiries` -> `PERMISSION_DENIED`.
2. **Cross-Customer Profile Read**: User A requesting `GET /users/userB` -> `PERMISSION_DENIED`.
3. **Customer List Scraping**: Regular user issuing `LIST /users` -> `PERMISSION_DENIED`.
4. **Profile Privilege Escalation**: User A updating `/users/userA` with `{ role: 'admin', isAdmin: true }` -> `PERMISSION_DENIED`.
5. **Menu Item Creation by Customer**: Regular user writing `CREATE /menuItems/item1` -> `PERMISSION_DENIED`.
6. **Draft Menu Leak**: Unauthenticated user reading `GET /menuItems/draft1` where `status == 'draft'` -> `PERMISSION_DENIED`.
7. **Shadow Field Injection on Catering Inquiry**: Guest creating `/cateringInquiries/inq1` with extra key `{ adminNotes: 'approved' }` -> `PERMISSION_DENIED`.
8. **Status Shortcutting on Catering Inquiry**: Guest creating `/cateringInquiries/inq1` with `{ status: 'contacted' }` instead of `'new'` -> `PERMISSION_DENIED`.
9. **Oversized String DoS**: Guest submitting `additionalRequests` with 5000 characters (> 2000 limit) -> `PERMISSION_DENIED`.
10. **Invalid Document ID Poisoning**: Creating `/menuItems/bad$id!with*chars` -> `PERMISSION_DENIED`.
11. **Timestamp Forgery**: Creating `/cateringInquiries/inq1` with client-supplied past `createdAt` -> `PERMISSION_DENIED`.
12. **Customer Reading Another Inquiry**: User A issuing `LIST /cateringInquiries` -> `PERMISSION_DENIED`.

## 3. Red Team Audit Checklist

- Global default-deny catch-all rule (`match /{document=**}`) present.
- `isValidId()` applied on all single-document operations (`get`, `create`, `update`, `delete`), not on `list`.
- Validation helpers (`isValidMenuItem`, `isValidEvent`, `isValidCateringInquiry`, `isValidUserProfile`, `isValidSiteConfig`, `isValidMediaAsset`) invoked on both `create` and `update`.
- `request.resource` never accessed inside `read` or `delete`.
- All `allow list` rules explicitly constrain `resource.data` or `isAdmin()`.
- `email_verified == true` enforced before trusting email-based admin checks.
