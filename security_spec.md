# Venueora Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Identity Integrity**: A `UserProfile` document at `/users/{userId}` can only be created when `userId == request.auth.uid`, `uid == request.auth.uid`, and `email_verified == true`. Users may switch between `'customer'` and `'company'` roles, while self-elevation to `role == 'admin'` is strictly forbidden.
2. **Company Storefront Uniqueness & Non-PII Isolation**: A `CompanyProfile` document at `/companies/{slug}` contains strictly public, non-PII company metadata (`slug`, `ownerId`, `companyName`, `description`, `isSample`, timestamps) and never stores user emails or private data. Any verified user can claim an unused `slug` (`^[a-z0-9]+(?:-[a-z0-9]+)*$`) with `incoming().ownerId == request.auth.uid`, and only that owner (or an admin) may edit or delete `/companies/{slug}`.
3. **Venue Ownership Integrity**: Any verified user may upload a `Venue` listing only when `incoming().ownerId == request.auth.uid`. A venue company can only read its own inactive listings or edit/delete venues where `existing().ownerId == request.auth.uid` (or `isAdmin()`).
4. **Booking Referential & Owner Denormalization Integrity**: A `Booking` cannot be created unless `/venues/{venueId}` exists, has `status == 'active'`, and `incoming().venueOwnerId == get(/venues/{venueId}).data.ownerId`.
5. **Owner & Host Access Isolation**: A `Booking` contains customer PII (`customerName`, `customerEmail`, `notes`) and may only be read (`get` or `list`) by `resource.data.userId == request.auth.uid`, `resource.data.venueOwnerId == request.auth.uid`, or a verified admin.
6. **Public Availability without PII**: Public venue detail and booking pages query `/confirmedSlots` filtered by `status == 'confirmed'` (containing no customer PII) so confirmed schedules never leak customer identities.
7. **State Transition Locking**: Customers can only transition their own `pending` booking to `cancelled`. Only the owning venue company (`existing().venueOwnerId == request.auth.uid`) or an admin can transition `pending` -> `confirmed` (atomically creating `/confirmedSlots/{bookingId}`) or `rejected`, or cancel `pending`/`confirmed` bookings.
8. **Temporal & Schema Rigor**: Every write enforces strict key allowlists (`hasAll`/`hasOnly` on create, `affectedKeys().hasOnly` on update), bounded strings/lists, regex-validated IDs/slugs, and server-side `request.time` timestamps.

## 2. The "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)
1. **Self-Admin Escalation on Create/Update**: User creates or updates `/users/{uid}` setting `role: "admin"`.
2. **Company Slug Hijack**: Company A updates or deletes Company B's `/companies/{slug}`, or creates `/companies/{slug}` with `ownerId: "companyB_uid"`.
3. **Invalid Company Slug Poisoning**: User creates `/companies/BAD SLUG!!` or passes an oversized >80 char slug.
4. **Cross-Company Venue Hijack / Edit / Delete**: Company A creates `/venues/{id}` with `ownerId: "companyB_uid"` or edits/deletes Company B's venue.
5. **Ghost Field Injection (Shadow Update)**: User includes extra field `isVerified: true` or `email: "leak@example.com"` in `/companies/{slug}`, `/users/{uid}`, `/venues/{id}`, or `/bookings/{id}`.
6. **Email Spoofing Attack**: User with `token.email == "immasund@gmail.com"` and `token.email_verified == false` tries to perform an admin action.
7. **Booking Ownership Spoofing**: Customer A creates `/bookings/{id}` with `userId: "customerB_uid"`.
8. **Venue Owner Spoofing on Booking**: Customer creates `/bookings/{id}` setting `venueOwnerId` to themselves instead of the real venue owner.
9. **Cross-Company Booking Confirmation**: Company A attempts to confirm/reject a booking belonging to Company B's venue.
10. **Customer Confirming Own Booking**: Customer updates `/bookings/{id}` setting `status: "confirmed"`.
11. **Blanket Booking List Scraping**: User queries `/bookings` without filtering `userId == auth.uid` or `venueOwnerId == auth.uid`.
12. **Timestamp Spoofing / Oversized Payload**: Client sets `createdAt` or `updatedAt` to a backdated client timestamp instead of `request.time`, or exceeds image/string limits.

## 3. Verification Matrix
All 12 adversarial payloads are explicitly rejected by `DRAFT_firestore.rules` / `firestore.rules` and validated via `@firebase/eslint-plugin-security-rules`.
