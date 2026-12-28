# LivSync — Phase 0: Complete Production Readiness Audit

**Date:** 2026-12-28  
**Scope:** Strictly read-only audit of the LivSync repository (`frontend/`, `backend/`, `mobile/`, `vercel.json`)  
**Repository:** `https://github.com/dhruvp2303/LivSync.git`  
**Live Deployment:** `https://livsync-aashvi.vercel.app`

---

## Executive Summary & Go-Live Verdict

**Verdict: NOT PRODUCTION-READY (Blocked by Critical Security, Data Integrity, and Realtime/Scalability Gaps).**

LivSync has an impressive feature surface (42 Supabase tables, 7-factor compatibility engine, privacy-preserving neighborhood maps, living groups, household expense splitting, and Capacitor Android/iOS wrappers). However, several **Critical** authorization flaws in Supabase Row-Level Security (RLS) allow authenticated users to self-upgrade paid subscriptions, self-confirm visit requests to leak exact street addresses, and escalate themselves to household owners. Combined with missing real-time subscriptions, unbounded `SELECT *` queries, public storage access for private attachments, fake client IDs in household mutations, and a no-op GDPR/DPDP deletion handler, the platform requires targeted remediation before public launch.

---

## A. Current Architecture & Data Flow

1. **Frontend SPA & Routing (`frontend/src/App.tsx`)**:
   - React 18.3 + TypeScript 5.5 + Vite 7.3 + Tailwind CSS 3.4.
   - Pure React state-based routing (`mainPage`, `authPage`, `selectedCandidate`, `isDownloadView`, `isDesignSystemView`) synchronized with `window.location.hash` and Capacitor's Android hardware back button (`AppLayout.tsx`).
   - Lazy-loaded routes/modals (`ProfileDetailPage`, `GroupsPage`, `ProfilePage`, `DownloadPage`, `DesignSystemPreview`, `AIAssistantModal`, `OperationsConsoleModal`).
2. **Authentication & Dual Mode (`frontend/src/context/AuthContext.tsx`)**:
   - Supabase Auth (`supabase-js` v2.57.4) with `getSession()` + `onAuthStateChange()`, email confirmation support, password recovery modal, and `deleteCurrentAccount()` calling `supabase.rpc('delete_my_account')`.
   - Dual-mode architecture: **Demo Mode** (`currentUser.isDemo`, persisted in 26 `localStorage` keys) vs **Live Mode** (fetched via `syncLiveWorkspace(uid)` in `App.tsx`).
3. **Backend (`backend/supabase/migrations/*.sql`)**:
   - 10 SQL migration files defining **42 tables**, **5 functions/triggers**, and **1 storage bucket** (`livsync-media`).
   - Legacy Firebase rules (`backend/rules/firestore.rules`, `storage.rules`) remain in the repo but are unused by the active Supabase frontend.
4. **Deployment & Mobile**:
   - Hosted on Vercel (`vercel.json`, `frontend/vercel.json`) with SPA fallback rewrite (`/(.*) -> /index.html`).
   - PWA (`frontend/public/manifest.webmanifest`, `frontend/public/sw.js`) and Capacitor 8.5 (`frontend/capacitor.config.ts`, `frontend/android/`, `frontend/ios/`), plus a separate Flutter module in `mobile/`.

---

## B. Complete List of Bugs and Incomplete Features

### B1. `handleRequestDataDeletion` is a No-Op
- **Problem:** Clicking data/account deletion in the privacy data-request flow only logs a completed row in `data_requests` without deleting any user data or calling `deleteCurrentAccount`.
- **Evidence:** `frontend/src/App.tsx:1879-1889` (`handleRequestDataDeletion` calls `submitDataRequestInDb(uid, 'delete', 'completed', 'Account deleted')`).
- **User Impact:** Users who request data deletion believe their account and personal data were erased when all data remains intact.
- **Root Cause:** UI handler wired to audit-log table instead of `deleteCurrentAccount()`.
- **Recommended Fix:** Invoke `deleteCurrentAccount()` (after re-authentication/confirmation) and purge associated `storage.objects` files before logging or completing deletion.
- **Priority:** **Critical**
- **Tests Needed:** Integration test verifying `profiles`, `preferences`, `listings`, `messages`, `auth.users`, and `storage.objects` are deleted on account deletion.

### B2. Client-Generated IDs Never Reconciled with Database UUIDs
- **Problem:** Several household and feedback creation handlers insert temporary client IDs (`ann-${Date.now()}`, `ch-${Date.now()}`, `gr-${Date.now()}`, `chk-${Date.now()}`, `fb-${Date.now()}`) into React state and never update them with the PostgreSQL-generated UUID returned by Supabase.
- **Evidence:** `frontend/src/App.tsx` (Phase 5 household handlers lines 1443–1790 and `handleSubmitFeedback`).
- **User Impact:** Subsequent toggle/edit/delete actions in the same session send `ch-173...` to Supabase UUID columns, failing silently or throwing Postgres `invalid input syntax for type uuid`.
- **Root Cause:** `liveDataService.ts` insert functions either don't return the created row ID or `App.tsx` ignores it instead of replacing the optimistic ID.
- **Recommended Fix:** Return the inserted row (`.select().single()`) from all `liveDataService.ts` insert functions and reconcile the client state ID immediately (or generate valid `crypto.randomUUID()` client-side and pass it to `.insert()`).
- **Priority:** **High**
- **Tests Needed:** Integration test creating a chore/grocery/checklist item and immediately toggling/deleting it without a page reload.

### B3. Optimistic UI Without Rollback on DB Failure
- **Problem:** Most mutating handlers in `App.tsx` update local React state optimistically and only set `syncBannerError` if the Supabase call fails, leaving phantom/stale state in the UI.
- **Evidence:** `frontend/src/App.tsx` — `handleBlockUser`, `handleUnblockUser`, `handleSubmitReport`, `handleScheduleVisit`, `handleUpdateVisitStatus`, `handleResetSkippedSwipes`, `handleDismissDailySuggestion`, `handleTogglePostLike`, `handleTogglePostSave`, `handleAddPostComment`, `handleVotePoll`, `handleToggleEventReminder`, `handleUpdateNotificationPrefs`, Phase 5 household handlers (1443–1790), `handleUpdateModerationReport`, `handleSubmitFeedback`, `handleUpdateFeedbackStatus`, `handleUpdateSubscription`.
- **User Impact:** Users see actions as saved (e.g., blocked user, paid subscription, settled expense) that were actually rejected by the backend.
- **Root Cause:** Missing `try/catch` state-snapshot rollback pattern (only `handleToggleSave`, `handleToggleRsvp`, `handleToggleJoinGroup`, `handleUndoSwipe`, and `handleSubmitVerification` roll back).
- **Recommended Fix:** Wrap all mutations in a shared optimistic-mutation helper that snapshots prior state and rolls back + surfaces an actionable toast on failure.
- **Priority:** **High**
- **Tests Needed:** Unit/integration tests simulating Supabase 403/500 errors and asserting state reverts cleanly.

### B4. Demo State Leakage into Live Authenticated Sessions
- **Problem:** `App.tsx` initializes state with `DEMO_USER`, `INITIAL_LISTINGS`, `buildInitialDemoRequests()`, `buildInitialDemoThreads()`, `SEED_COMMUNITY_POSTS`, `SEED_DEMO_HOUSEHOLDS`, and `DEMO_INCOMING_INTERESTED_IDS` before auth restores, and unconditionally merges `SEED_CANDIDATES` with `liveCandidates` in several handlers.
- **Evidence:** `frontend/src/App.tsx:262-355` (eager demo `useState`), `App.tsx:799` (`handleToggleSave`), `App.tsx:980` (`handleSendMessage`), `App.tsx:2350` (`blockedUsers` mapping), `App.tsx:2478` (`CompareRoommatesModal`), and `App.tsx:380-419` (session restore doesn't reset `customEvents`, `readNotificationIds`, `compareIds`, `listingMetrics`).
- **User Impact:** Live users can briefly see demo data on startup or interact with mock `SEED_CANDIDATES` IDs that fail when persisted to Supabase.
- **Root Cause:** Shared state initialization and missing `isDemo` guards in secondary lookup paths.
- **Recommended Fix:** Initialize all state slices empty (`[]`/`null`), hydrate demo fixtures only when `isDemo` is explicitly activated, and guard all candidate lookups against `SEED_CANDIDATES` when `!currentUser.isDemo`.
- **Priority:** **High**
- **Tests Needed:** E2E test logging into a real Supabase account with 0 records and verifying zero demo profiles/threads/listings appear.

### B5. Incomplete Backend Workflows & Seed Migration
- **Problem:**
  1. `verification_requests` approval does not update `profiles.verification_status` or `listings.verification_status` via any DB trigger or RPC (relies on client-side updates that fail once `profiles`/`listings` verification columns are locked down).
  2. `20261026100000_seed_and_expand_database.sql` claims to populate 20+ realistic profiles/preferences in its header comment, but contains zero `INSERT` statements.
  3. `user_roles` has no bootstrap admin assignment mechanism outside manual SQL Editor intervention.
- **Evidence:** `backend/supabase/migrations/20261209010000_phase2_mvp_trust_discovery.sql`, `backend/supabase/migrations/20261026100000_seed_and_expand_database.sql`, `backend/supabase/migrations/20261209050000_phase6_ai_admin_and_platform.sql`.
- **User Impact:** Admin verification approvals cannot securely propagate to public badges without a `SECURITY DEFINER` RPC or trigger.
- **Recommended Fix:** Add a `SECURITY DEFINER` RPC `approve_verification_request(request_id, decision, level)` gated by `has_platform_role(ARRAY['admin', 'moderator'])` that atomically updates `verification_requests`, `profiles`/`listings`, and `admin_audit_logs`.
- **Priority:** **High**
- **Tests Needed:** SQL/pgTAP or integration test verifying moderators can approve via RPC while regular users cannot.

### B6. Client-Side Nominatim Geocoding Without Rate Limiting or Timeouts
- **Problem:** `geocodeLocalityNominatim()` calls `https://nominatim.openstreetmap.org/search` directly from the browser without a custom `User-Agent`, rate limiting, or `AbortController` timeout.
- **Evidence:** `frontend/src/utils/geocode.ts:77-96`.
- **User Impact:** Subject to OpenStreetMap Nominatim 429/IP blocks in production and hanging requests on poor mobile networks.
- **Recommended Fix:** Move geocoding behind a Supabase Edge Function with caching (Redis/DB) and a 5s `AbortController` timeout.
- **Priority:** **Medium**
- **Tests Needed:** Unit test for timeout handling and Edge Function caching test.

### B7. Stale PWA Manifest Colors & Missing `npm audit` Visibility
- **Problem:** `frontend/public/manifest.webmanifest` still uses legacy `#FAFAFB` (`background_color`) and `#FAA75B` (`theme_color`) instead of `#F8FAFC` / `#FF385C`. Additionally, `npm audit` returned `403 Forbidden` inside the sandboxed environment and could not verify dependency CVEs.
- **Evidence:** `frontend/public/manifest.webmanifest:8-9`; `npm audit --omit=dev` output.
- **User Impact:** Installed PWA splash/theme color mismatches brand identity; unverified transitive CVEs in `node_modules`.
- **Recommended Fix:** Update `manifest.webmanifest` colors and run `npm audit` in CI/CD (GitHub Actions) on every PR.
- **Priority:** **Low**
- **Tests Needed:** CI workflow check (`npm audit --audit-level=high`).

---

## C. Security Vulnerabilities (Ranked)

### Critical

#### C1. Self-Upgrade of Paid Subscriptions (`subscriptions`)
- **Problem:** Any authenticated user can insert or update their own `subscriptions` row to grant themselves an active paid plan (`household_pro`) with arbitrary renewal dates.
- **Evidence:** `backend/supabase/migrations/20261209050000_phase6_ai_admin_and_platform.sql:199-208` — `manage_own_subscription_meta` (`FOR INSERT WITH CHECK (user_id = auth.uid())`) and `update_own_subscription_cancel` (`FOR UPDATE USING (user_id = auth.uid() OR has_platform_role(ARRAY['admin']))`, **missing `WITH CHECK`** and column restrictions).
- **User Impact:** Complete bypass of monetization/billing controls.
- **Root Cause:** Client-writable `subscriptions` table without payment-provider webhook verification or column-level/RLS restrictions.
- **Recommended Fix:** Revoke `INSERT`/`UPDATE` on `subscriptions` from `authenticated` (allow `SELECT` only for `user_id = auth.uid()`). Perform all subscription writes exclusively via a server-side webhook (Stripe/Razorpay Edge Function using `service_role`) and expose a narrow RPC for user-initiated cancellation (`status = 'cancelled'`).
- **Priority:** **Critical**
- **Tests Needed:** RLS test confirming an authenticated user receives `42501` (permission denied) when attempting to `INSERT` or `UPDATE` `plan_id`/`status` on `subscriptions`.

#### C2. Exact Property Address Leak via `visit_requests` Self-Confirmation
- **Problem:** A visit requester can `UPDATE` their own `visit_requests` row to `status = 'confirmed'`, unlocking `listing_private_details.exact_address` and `landmark_notes` without host approval.
- **Evidence:** `backend/supabase/migrations/20261209010000_phase2_mvp_trust_discovery.sql:186-203` — `update_visit_participant` (`FOR UPDATE USING (auth.uid() = requester_id OR auth.uid() = owner_id)`) has **no `WITH CHECK`** and does not restrict `status = 'confirmed'` to `owner_id`. `read_private_address_authorized` (L192-203) grants `SELECT` on `listing_private_details` whenever `visit_requests.status = 'confirmed'`.
- **User Impact:** **Severe physical safety & privacy breach** — any user can request a visit to any listing, self-confirm it, and immediately read the host's private street/flat address.
- **Root Cause:** Shared `UPDATE` policy for both `requester_id` and `owner_id` without role-specific state transition rules.
- **Recommended Fix:** Split `update_visit_participant` into two strict policies (or RPCs):
  - `requester_id` may only transition `status` to `'cancelled'`.
  - Only `owner_id` may transition `status` to `'confirmed'` or `'declined'`, with `WITH CHECK (auth.uid() = owner_id)` and immutable `listing_id`/`requester_id`/`owner_id`.
- **Priority:** **Critical**
- **Tests Needed:** RLS test proving `requester_id` updating `status = 'confirmed'` fails with RLS error, while `owner_id` succeeds.

#### C3. Household Privilege Escalation (`household_members`)
- **Problem:** An `'invited'` user can `UPDATE` their own `household_members` row to `status = 'active'` and `role = 'owner'`, or even change `household_id` to hijack another household. Any active `'member'` can also promote themselves to `'owner'` or delete the real owner.
- **Evidence:** `backend/supabase/migrations/20261209040000_phase5_living_together_ecosystem.sql:95-113` — `update_household_members` (L105-108) has **no `WITH CHECK`** and permits `user_id = auth.uid()` or `is_household_member(household_id)`; `delete_household_members` (L110-113) lets any member delete any other member including the owner.
- **User Impact:** Unauthorized access to private household expenses, announcements, checklists, and roommate agreements; takeover of other users' households.
- **Root Cause:** Overly permissive `UPDATE`/`DELETE` policies lacking `WITH CHECK` and owner-role checks.
- **Recommended Fix:** Restrict `DELETE` and `role`/`status` management to household `'owner'` (except a user accepting their own `'invited'` row into `'active'` with `role = 'member'` and immutable `household_id`, or removing themselves).
- **Priority:** **Critical**
- **Tests Needed:** RLS tests for invite acceptance, preventing self-promotion to `'owner'`, preventing cross-household `household_id` mutation, and preventing non-owners from deleting the owner.

---

### High

#### C4. Self-Verification Bypass on `profiles` and `listings`
- **Problem:** Authenticated users can directly `UPDATE` `profiles.verified`, `profiles.verification_status`, `profiles.verification_level`, and `listings.verification_status`/`verification_level` to `'approved'` without admin review.
- **Evidence:** `backend/supabase/migrations/20261026091401:87-89` (`update_own_profile`), `20261026100000:27`, `20261209010000:8-10, 39-41`, and `20261209000000:84-87` (`update_own_listings`).
- **User Impact:** Bad actors can display "Verified" trust badges on unverified profiles and listings, undermining platform trust.
- **Root Cause:** No `BEFORE UPDATE` trigger or column-level privilege restriction preventing non-admins from modifying verification columns.
- **Recommended Fix:** Add a `BEFORE UPDATE` trigger (or column-level `REVOKE UPDATE`) on `profiles` and `listings` that rejects changes to `verified`, `verification_status`, and `verification_level` unless `has_platform_role(ARRAY['admin', 'moderator'])` or executed via `service_role`.
- **Priority:** **High**
- **Tests Needed:** RLS/trigger test verifying regular user `UPDATE` on `verification_status = 'approved'` fails.

#### C5. Arbitrary Notification Injection (`notifications`)
- **Problem:** Any authenticated user can insert notifications into any other user's inbox with arbitrary `title`, `body`, and `link_page`.
- **Evidence:** `backend/supabase/migrations/20261209000000_phase1_full_schema_and_rls.sql:357-361` (`insert_notifications_authenticated` uses `WITH CHECK (true)`).
- **User Impact:** Spam, phishing/social-engineering notifications, and notification spoofing.
- **Root Cause:** Direct client-side `INSERT` permitted for all users instead of server-side triggers/RPCs.
- **Recommended Fix:** Remove `WITH CHECK (true)` client inserts; generate notifications via PostgreSQL triggers on `messages`, `roommate_requests`, `visit_requests`, and `verification_requests`, or a validated `SECURITY DEFINER` RPC.
- **Priority:** **High**
- **Tests Needed:** RLS test confirming direct `INSERT` into `notifications` for another `user_id` is denied.

#### C6. Public Storage Bucket Exposing Private Media (`livsync-media`)
- **Problem:** `livsync-media` is configured as `public = true` with a `public_read_livsync_media` policy allowing unauthenticated reads on the entire bucket, while `storageService.ts` uses `getPublicUrl()` for all folders—including `'chat'` attachments, verification evidence, and expense receipts.
- **Evidence:** `backend/supabase/migrations/20261209000000_phase1_full_schema_and_rls.sql:366-381`; `frontend/src/services/storageService.ts:69`.
- **User Impact:** Private chat photos, ID/verification documents, and household receipts are accessible to anyone on the internet who guesses or obtains the URL.
- **Root Cause:** Single public bucket used for both public avatars/listings and private chat/trust media.
- **Recommended Fix:** Split into a public bucket (`livsync-public` for avatars/listings/events) and a private bucket (`livsync-private` with `public = false`, strict participant RLS, and short-lived `createSignedUrl()`).
- **Priority:** **High**
- **Tests Needed:** Integration test verifying unauthenticated `GET` on a chat/verification media URL returns 400/403.

#### C7. Missing `WITH CHECK` on `UPDATE` Policies (ID/Ownership Tampering)
- **Problem:** Multiple `UPDATE` policies define `USING` without `WITH CHECK`, allowing authorized users to mutate participant or ownership columns.
- **Evidence:**
  - `conversations` (`update_own_conversations`, `20261209000000:129-132`)
  - `community_events` (`update_own_community_events`, `20261209000000:282-285`)
  - `community_posts` (`update_own_community_post`, `20261209030000:46-49`)
  - `feedback_submissions` (`update_feedback_admin`, `20261209050000:147-149`)
  - `storage.objects` (`authenticated_update_own_media`, `20261209000000:389-395`)
- **User Impact:** Participants can overwrite the other participant's UUID in a conversation or move storage objects outside their user folder.
- **Recommended Fix:** Add explicit `WITH CHECK` clauses matching `USING` and immutable-column checks via triggers.
- **Priority:** **High**
- **Tests Needed:** RLS tests attempting to change `participant_one`/`participant_two` or `author_id` on `UPDATE`.

#### C8. Missing HTTP Security Headers on Vercel
- **Problem:** Neither `vercel.json` nor `frontend/vercel.json` configures `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, or `Permissions-Policy`.
- **Evidence:** `vercel.json:1-12`; `frontend/vercel.json:1-9`.
- **User Impact:** Increased exposure to clickjacking, MIME-sniffing, and XSS escalation.
- **Recommended Fix:** Add a `headers` block in `vercel.json` with strict CSP, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: strict-origin-when-cross-origin`.
- **Priority:** **High**
- **Tests Needed:** `curl -I https://livsync-aashvi.vercel.app` header verification in CI.

---

### Medium

#### C9. Client-Side MIME Validation Only on File Uploads
- **Problem:** `validateImageFile()` only checks browser-reported `file.type` (`image/jpeg`, `image/png`, `image/webp`) and max 5MB; it does not inspect magic bytes or reject 0-byte files.
- **Evidence:** `frontend/src/services/storageService.ts:6-14`.
- **User Impact:** Malicious or non-image files (e.g., HTML/SVG renamed with `.jpg` MIME) can be uploaded.
- **Recommended Fix:** Validate magic bytes (`FF D8 FF`, `89 50 4E 47`, `52 49 46 46`) client-side and enforce MIME/size limits in Supabase Storage bucket config (`allowed_mime_types`, `file_size_limit`) + Edge Function scan.
- **Priority:** **Medium**
- **Tests Needed:** Unit test passing spoofed `.jpg` text blob and 0-byte file to `validateImageFile`.

#### C10. Block-List Bypasses in Conversations & Community Comments
- **Problem:** `conversations` (`insert_own_conversations`, `20261209000000:123-127`) does not check `user_blocks`, and `community_comments` (`read_community_comments`, `20261209030000:109`) uses `USING (true)` without filtering blocked users.
- **User Impact:** Blocked users can still initiate conversations at the DB level or have their comments exposed.
- **Recommended Fix:** Add `NOT EXISTS (SELECT 1 FROM user_blocks ...)` checks to both policies.
- **Priority:** **Medium**

#### C11. Analytics Spoofing (`listing_analytics_events`) & Broad Household `FOR ALL` Policies
- **Problem:** `insert_listing_analytics_event` (`20261209050000:116-119`) uses `WITH CHECK (true)` without verifying `actor_id = auth.uid()`. Household sub-table `FOR ALL` policies (`20261209040000:165-261`) allow any member to overwrite another member's expenses, chores, or agreement acknowledgments.
- **Recommended Fix:** Enforce `actor_id = auth.uid()` on analytics inserts and split household sub-table policies by action (`INSERT` checks `created_by = auth.uid()`).
- **Priority:** **Medium**

#### C12. Android `android:allowBackup="true"`
- **Problem:** `frontend/android/app/src/main/AndroidManifest.xml:5` enables `android:allowBackup="true"`, allowing ADB/cloud backup extraction of app WebView `localStorage`/session tokens.
- **Recommended Fix:** Set `android:allowBackup="false"` (and configure `fullBackupContent` if needed).
- **Priority:** **Medium**

---

### Low

#### C13. Leftover `anon` `GRANT SELECT` & Missing `REVOKE` on Helper Functions
- **Problem:** `20261026091401:77,114` granted `SELECT` on `profiles` and `preferences` to `anon` (blocked today by `TO authenticated` policies, so 0 rows leak, but `REVOKE` was never issued). `is_household_member` and `has_platform_role` lack explicit `REVOKE ALL ... FROM PUBLIC`.
- **Recommended Fix:** Issue `REVOKE SELECT ON profiles, preferences FROM anon;` and `REVOKE ALL ON FUNCTION ... FROM PUBLIC;` in a hardening migration.
- **Priority:** **Low**

#### C14. Stale Legacy Firebase Rules (`backend/rules/firestore.rules`, `storage.rules`)
- **Problem:** Legacy rules allow `preferences/{userId}` reads even when `is_visible == false` and allow `image/.*` (including `image/svg+xml`).
- **Recommended Fix:** Remove unused Firebase rules or restrict them if legacy Firebase is still active.
- **Priority:** **Low**

---

## D. Database Weaknesses and Recommended Improvements

1. **Missing Indexes on ~35 Foreign Keys & RLS Filter Columns**:
   - High-impact missing indexes include `user_blocks(blocked_id)` (queried inside RLS), `visit_requests(listing_id, requester_id, owner_id)` (queried inside `listing_private_details` RLS), `conversations(participant_two)`, `messages(sender_id)`, `living_groups(creator_id, city)`, `living_group_members(user_id)`, `community_events(organizer_id, city)`, `household_expenses(household_id, paid_by_user_id, created_by)`, `household_expense_splits(household_id, member_user_id)`, `household_chores(household_id, assigned_to_id)`, `verification_requests(user_id, listing_id, status)`, `reports(reporter_id, status)`, and `admin_audit_logs(actor_id, created_at)`.
2. **Duplicate & Overlapping Schema Columns**:
   - `profiles.verified` (`boolean DEFAULT true`) conflicts with `profiles.verification_status` (`text DEFAULT 'unverified'`).
   - `preferences` has legacy + new pairs: `sleep_time`/`wake_time` vs `sleep_schedule`, `routine` vs `work_style`, `guests` vs `guest_policy`, `noise_level` vs `noise_preference`.
   - `listings` has `available_from` (`text`) vs `available_from_date` (`date`) and `minimum_stay` (`text`) vs `min_stay_months` (`integer`).
3. **Duplicate Index**: `idx_preferences_user_id` duplicates `idx_preferences_user_id_unique`.
4. **Missing `updated_at` Triggers**: 12 tables define `updated_at` without a `BEFORE UPDATE` trigger.
5. **Missing FK**: `listing_analytics_events.listing_id` is `text` with no foreign key to `listings(id)` (`uuid`).

---

## E. Performance Bottlenecks

1. **Unbounded `.select('*')` Queries (Missing Pagination)**:
   - Only `fetchNotificationsFromDb` (`.limit(20)`) and `fetchAuditLogsFromDb` (`.limit(50)`) bound results.
   - `fetchLiveCandidatesFromDb`, `fetchLiveListingsFromDb`, `fetchRequestsFromDb`, `fetchChatThreadsFromDb`, `fetchLivingGroupsFromDb`, `fetchEventsFromDb`, `fetchCommunityPostsFromDb`, `fetchHouseholdsFromDb`, and `fetchListingPerformanceFromDb` fetch entire tables or unbounded user histories.
2. **Client-Side Joins & Filtering Instead of SQL/RPC**:
   - `fetchLivingGroupsFromDb`, `fetchEventsFromDb`, and `fetchCommunityPostsFromDb` fetch **every row globally** across all users and join/filter in JavaScript.
   - `fetchListingPerformanceFromDb` fetches raw `listing_analytics_events` rows to count views/saves/inquiries in JS instead of a SQL `GROUP BY` view/RPC.
   - `DiscoverPage.tsx` performs all 15+ filters and sorting client-side.
3. **20+ Query Waterfall on Single Mutations**:
   - `App.tsx` triggers `syncLiveWorkspace(sbUser.id)` after individual listing, request, swipe, post, event, and household mutations (`App.tsx:846, 900, 927, 947, 1051, 1207, 1340, 1416, 1480, 1545`).
4. **Missing `AbortController` / Timeouts & Race Conditions**:
   - Zero `AbortController` or `.abortSignal()` calls in `liveDataService.ts`.
   - Overlapping `syncLiveWorkspace` calls have no sequence guard or in-flight deduplication.
   - Search inputs in `DiscoverPage.tsx` have no debounce (`setSearch` recomputes `filteredCandidates` on every keystroke).

---

## F. Chat and Calling Readiness Assessment

1. **Real-Time Messaging**: **Missing.**
   - Neither `App.tsx` nor `ConnectionsPage.tsx` subscribes to `supabase.channel(...).on('postgres_changes', ...)` for `messages`, `notifications`, or `roommate_requests`.
   - Messages only appear after manual refresh or sending a message.
   - `handleSendMessage` (`App.tsx:971-1028`) has no double-submit lock, and client-side `msg-${Date.now()}` IDs are not reconciled with DB UUIDs.
2. **Voice & Video Calling**: **Not Implemented (Stubbed Text Invites Only).**
   - In `ConnectionsPage.tsx:152-215`, the `Phone` and `Video` buttons open a banner that sends a plain-text chat message (*"Hey! Are you free for a quick 5-min voice call now?"* / *"Would you like to do a quick video tour..."*).
   - There is no WebRTC peer connection, signaling server, TURN/STUN config, or calling SDK (e.g., LiveKit, Daily, Agora, Twilio).
   - `AndroidManifest.xml` lacks `CAMERA`, `RECORD_AUDIO`, and `MODIFY_AUDIO_SETTINGS` permissions required for native Capacitor calling.

---

## G. Missing Privacy and Compliance Requirements

1. **Private Media Exposure**: `livsync-media` is public (`public = true`), exposing chat images, verification evidence, and expense receipts without authentication.
2. **Incomplete Account/Data Deletion**: `handleRequestDataDeletion` (`App.tsx:1879-1889`) is a no-op; `delete_my_account()` (`20261225000000`) does not purge `storage.objects` files or text/array references (`reports.target_id`, `admin_audit_logs.target_id`, `listing_analytics_events.listing_id`, `household_agreements.acknowledged_user_ids`).
3. **Consent & Policy Versioning**: No persisted consent timestamp/version table for Terms of Service, Privacy Policy, or DPDP/GDPR marketing/notification opt-ins.
4. **Nominatim Third-Party Leak**: Client-side browser requests to `nominatim.openstreetmap.org` expose user IP addresses and searched localities directly to a third-party endpoint without a backend proxy.

---

## H. 32-Item Production Checklist with Evidence

| Category | # | Requirement | Status | Evidence |
| :--- | :---: | :--- | :--- | :--- |
| **FAST** | 1 | Redis caching | **Missing** | No Redis client, Upstash config, or caching layer in `frontend/` or `backend/`. |
| | 2 | Search debounce | **Missing** | `DiscoverPage.tsx` (`search` state) filters immediately on every keystroke; 0 `debounce` helpers. |
| | 3 | Lazy-loaded images | **Partially implemented** | `loading="lazy"` is set on `ListingCard.tsx` and `HomeCuratedSections.tsx`, but missing on `ProfileDetailPage.tsx`, `SavedPage.tsx`, `ConnectionsPage.tsx`, and `GroupsPage.tsx`. |
| | 4 | WebP | **Partially implemented** | `storageService.ts:7` accepts `image/webp` uploads, but no automatic image-to-WebP compression/conversion or `Accept: image/webp` CDN transform is configured. |
| | 5 | API pagination | **Missing** | Only `fetchNotificationsFromDb` (`.limit(20)`) and `fetchAuditLogsFromDb` (`.limit(50)`) limit rows; all core feeds use unbounded `.select('*')`. |
| | 6 | N+1 query prevention | **Partially implemented** | `fetchLiveCandidatesFromDb` batches `preferences` via `.in('user_id', ids)`, but `syncLiveWorkspace` fires 20+ queries per mutation and several `fetch*` calls fetch entire tables to join in JS. |
| | 7 | Brotli compression | **Requires external infrastructure or provider configuration** | Vite outputs `.js`/`.css`; Brotli (`br`) serving depends on Vercel Edge/CDN configuration (not explicitly verified in `vercel.json`). |
| **LOOKS GOOD** | 8 | Skeleton loaders | **Partially implemented** | `CardSkeleton` (`Skeleton.tsx`) is used in `DiscoverPage.tsx` for initial live load, but missing in `SavedPage`, `ConnectionsPage`, `GroupsPage`, `ProfilePage`, and `ProfileDetailPage`. |
| | 9 | Optimistic UI | **Partially implemented** | Only 5 handlers in `App.tsx` roll back on error (`handleToggleSave`, `handleToggleRsvp`, `handleToggleJoinGroup`, `handleUndoSwipe`, `handleSubmitVerification`); remaining mutations leave stale UI on failure. |
| | 10 | Layout shift prevention | **Partially implemented** | Cards use `aspect-[4/3]` (`ListingCard.tsx`), but `ProfileDetailPage` thumbnails/avatars and lazy images lack explicit width/height attributes in several views. |
| | 11 | Responsive layouts | **Already implemented and verified** | Mobile-first grids, desktop split map, safe-area `pt-safe`/`pb-safe`, mobile bottom nav, and `vite build` verified. |
| | 12 | Empty states | **Already implemented and verified** | `EmptyState.tsx` used across `DiscoverPage`, `SavedPage`, `ConnectionsPage`, `GroupsPage`, and `NotificationCenterModal`. |
| | 13 | Page transitions | **Partially implemented** | `.animate-fade-in` with `prefers-reduced-motion` in `index.css`; no route-level transition orchestrator. |
| **SECURE** | 14 | Argon2id password strategy | **Requires external infrastructure or provider configuration** | Password hashing is managed by Supabase Auth (GoTrue); Argon2id/bcrypt configuration lives in Supabase Project Auth settings, not in repo migrations. |
| | 15 | Server-side API secrets | **Partially implemented** | `frontend/.env.example` only uses `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY`, which is correct for public client keys, but no server-side Edge Functions exist yet for privileged operations (subscriptions, geocoding, verification). |
| | 16 | RBAC | **Partially implemented** | `user_roles` + `has_platform_role()` exist (`20261209050000`), but critical privilege gaps exist on `subscriptions`, `visit_requests`, `household_members`, `profiles`, and `listings`. |
| | 17 | SQL injection prevention | **Already implemented and verified** | All client queries use parameterized PostgREST (`supabase-js`), and all `SECURITY DEFINER` SQL functions (`delete_my_account`, `handle_new_user`, `is_household_member`, `has_platform_role`) use bound parameters with `SET search_path`. |
| | 18 | Rate limiting | **Missing** | No rate limiting on API calls, auth retries, message sends, or Nominatim geocoding (`geocode.ts`). |
| | 19 | Secure cookies | **Missing** | `supabase-js` defaults to `localStorage` session persistence; no `HttpOnly; Secure; SameSite` cookie auth or Vercel security headers (`vercel.json`) configured. |
| **SCALABLE** | 20 | Horizontal scaling | **Requires external infrastructure or provider configuration** | Frontend is static on Vercel Edge and DB is Supabase Managed Postgres; horizontal scaling requires Supabase connection pooling (Supavisor) and read replicas configured externally. |
| | 21 | Job queues | **Missing** | No background job queue (e.g., `pgmq`, BullMQ, Inngest) for email digests, push notifications, or image processing. |
| | 22 | Stateless application services | **Partially implemented** | Frontend is stateless, but business workflows (notifications, analytics aggregation, verification) are coupled to client state instead of stateless Edge Functions. |
| | 23 | Load balancing | **Requires external infrastructure or provider configuration** | Handled externally by Vercel Edge Network and Supabase infrastructure, not configured in repo. |
| | 24 | Circuit breakers | **Missing** | No circuit breaker or retry-with-backoff pattern on Supabase or Nominatim (`geocode.ts`) calls. |
| | 25 | Idempotency keys | **Missing** | No idempotency keys on `sendMessageInDb`, `sendRequestInDb`, `createHouseholdExpenseInDb`, or `updateSubscriptionInDb` (risk of duplicate records on double-click/retry). |
| **RELIABLE** | 26 | Automated backups | **Requires external infrastructure or provider configuration** | Managed at Supabase platform level (PITR/daily backups); no backup/restore verification scripts in repo. |
| | 27 | Structured logs | **Missing** | Only `console.warn`/`console.error` in `AuthContext.tsx`, `AppLayout.tsx`, `ErrorBoundary.tsx`; no structured JSON logging or log drain. |
| | 28 | OpenTelemetry | **Missing** | No `@opentelemetry/*` packages, tracing spans, or correlation IDs in frontend or backend. |
| | 29 | API timeouts | **Missing** | Zero `AbortController` or request timeout guards in `liveDataService.ts` or `geocode.ts`. |
| | 30 | Integration tests | **Missing** | Zero frontend unit/integration/E2E tests (`vitest`/`playwright` not installed; only 1 Dart unit test in `mobile/test/`). |
| | 31 | Automatic rollback strategy | **Missing** | No CI/CD automated health check + Vercel/DB migration rollback workflow in `.github/workflows/`. |
| | 32 | p95 monitoring | **Missing** | No APM, Sentry, or Web Vitals / p95 latency monitoring configured. |

---

## I. Exact Files & Database Objects Affected by Each Issue

- **Database Migrations (`backend/supabase/migrations/`)**:
  - `20261026091401_create_livsync_schema.sql`: `profiles`, `preferences`, `anon` GRANTs, `idx_preferences_user_id`.
  - `20261026100000_seed_and_expand_database.sql`: `profiles.verified`, empty seed script.
  - `20261209000000_phase1_full_schema_and_rls.sql`: `listings`, `conversations`, `messages`, `notifications` (`insert_notifications_authenticated`), `livsync-media` bucket & `storage.objects` policies.
  - `20261209010000_phase2_mvp_trust_discovery.sql`: `visit_requests` (`update_visit_participant`), `listing_private_details` (`read_private_address_authorized`), `profiles`/`listings` verification columns.
  - `20261209030000_phase4_community_and_engagement.sql`: `community_posts`, `community_comments` (`read_community_comments`).
  - `20261209040000_phase5_living_together_ecosystem.sql`: `household_members` (`update_household_members`, `delete_household_members`), `household_expenses`, `household_expense_splits`, `household_chores`, `household_groceries`, `household_checklists`, `household_agreements`.
  - `20261209050000_phase6_ai_admin_and_platform.sql`: `subscriptions` (`manage_own_subscription_meta`, `update_own_subscription_cancel`), `listing_analytics_events` (`insert_listing_analytics_event`, `listing_id` type).
  - `20261225000000_account_deletion_rpc.sql`: `delete_my_account()` (missing storage/text/array cleanup).
- **Frontend & Config**:
  - `frontend/src/App.tsx`: `syncLiveWorkspace`, demo initialization, un-rolled-back optimistic mutations, fake client IDs, `handleRequestDataDeletion`, missing Realtime subscriptions.
  - `frontend/src/services/liveDataService.ts`: unbounded `.select('*')`, swallowed errors, missing `AbortController`, client-side filtering.
  - `frontend/src/services/storageService.ts`: `validateImageFile`, `getPublicUrl` on private folders.
  - `frontend/src/pages/DiscoverPage.tsx`: client-side search/filter without debounce.
  - `frontend/src/pages/ConnectionsPage.tsx`: stubbed voice/video calling UI, no live message subscription.
  - `frontend/src/utils/geocode.ts`: direct client Nominatim fetch without timeout/rate-limit.
  - `vercel.json`, `frontend/vercel.json`: missing security headers.
  - `frontend/public/manifest.webmanifest`: legacy `#FAA75B` / `#FAFAFB` colors.
  - `frontend/android/app/src/main/AndroidManifest.xml`: `android:allowBackup="true"`, missing media/location permissions if native calling/GPS is enabled.

---

## J. Dependencies & External Services Required

1. **Supabase Edge Functions + `service_role` Secrets**: For subscription webhooks, verification approval, geocoding proxy, and notification dispatch.
2. **Payment Gateway (Razorpay / Stripe)**: Required to back `subscriptions` with verified webhook events.
3. **Real-Time Calling SDK (LiveKit / Daily / Agora)**: Required to turn stubbed voice/video tour invites into actual audio/video calls.
4. **Transactional Email & Push Provider (Resend / Postmark + FCM/APNs)**: Required for `emailEnabled` and `pushEnabled` notification preferences.
5. **Caching & Rate Limiting (Upstash Redis)**: Required for API/geocoding caching and rate limiting.
6. **Observability & Error Tracking (Sentry + OpenTelemetry / Vercel Analytics)**: Required for structured error tracking, p95 latency monitoring, and Web Vitals.
7. **Testing Tooling (`vitest`, `@testing-library/react`, `playwright`)**: Required for unit, RLS, and E2E regression tests.

---

## K. Recommended Implementation Order

1. **Phase 1 — Critical Security & RLS Hardening (Immediate)**:
   - Fix `subscriptions`, `visit_requests` + `listing_private_details`, `household_members`, `profiles`/`listings` verification triggers, `notifications` inserts, `storage.objects` private bucket split, and missing `WITH CHECK` clauses in a new SQL migration.
   - Add Vercel security headers (`vercel.json`) and set `android:allowBackup="false"`.
2. **Phase 2 — Data Integrity, Deletion & Demo Isolation**:
   - Wire `handleRequestDataDeletion` to `deleteCurrentAccount()` + storage cleanup.
   - Reconcile DB UUIDs on all inserts (`liveDataService.ts` + `App.tsx`) and add optimistic rollback + error surfacing.
   - Eliminate demo state leakage in live sessions.
3. **Phase 3 — Database Indexing, Pagination & Query Optimization**:
   - Add the ~35 missing FK/RLS indexes and `updated_at` triggers.
   - Add `.range()` pagination, server-side filters, SQL analytics RPC, search debounce, and `AbortController` timeouts.
4. **Phase 4 — Realtime Chat, Notifications & Calling**:
   - Add Supabase Realtime subscriptions (`postgres_changes`) for `messages`, `notifications`, and `roommate_requests`.
   - Integrate WebRTC/calling SDK (or clearly remove/gate calling buttons behind feature flag until SDK is live).
5. **Phase 5 — Observability, CI/CD & Automated Testing**:
   - Add `vitest` + `playwright` tests (including RLS boundary tests), Sentry/OpenTelemetry, GitHub Actions CI (`typecheck`, `lint`, `npm audit`, `test`, `build`), and rollback playbooks.

---

## L. Risk Assessment for Proposed Major Changes

| Proposed Change | Risk | Mitigation |
| :--- | :--- | :--- |
| **Tightening RLS on `subscriptions`, `visit_requests`, `household_members`, `profiles`** | Existing frontend flows (e.g., client-side verification update or subscription update) will immediately fail with `42501` until moved to RPCs/Edge Functions. | Deploy the new `SECURITY DEFINER` RPCs and updated frontend handlers in lockstep with the RLS migration; verify against staging Supabase first. |
| **Splitting `livsync-media` into public + private buckets** | Existing stored `messages.image_url` and `verification_requests.evidence_url` URLs pointing to `livsync-media` will break if the bucket is turned private overnight. | Keep existing `livsync-media` paths readable via signed URL migration script or create a new `livsync-private` bucket for new uploads while migrating legacy rows. |
| **Server-side pagination & filtering in `DiscoverPage`** | `vibeEngine.ts` currently scores all candidates in JS; paginating at SQL level without SQL-side scoring could alter match ranking order. | Fetch compact candidate profiles/preferences with city/budget SQL filters first (or move core scoring to a Postgres RPC) before paginating. |
| **Removing eager demo state initialization in `App.tsx`** | Demo mode entry from `WelcomePage` or `LoginPage` must still hydrate cleanly without blank flashes. | Hydrate demo fixtures inside an explicit `enterDemoMode()` initializer triggered only when `!sbUser` and demo mode is selected. |

---

## Production Launch Blockers (Approval Required Before Any Code Changes)

1. **Critical — Visit Self-Confirmation Address Leak:** `visit_requests` lets a requester set `status = 'confirmed'` and read `listing_private_details.exact_address`.
2. **Critical — Subscription Self-Upgrade:** `subscriptions` lets any authenticated user grant themselves an active paid plan.
3. **Critical — Household Privilege Escalation:** `household_members` lets invited or regular members promote themselves to `'owner'` or hijack/delete households.
4. **Critical — No-Op Data Deletion:** `handleRequestDataDeletion` logs deletion without deleting user data; `delete_my_account()` leaves Storage files behind.
5. **High — Self-Verification & Notification Spoofing:** Users can self-approve `verification_status` on `profiles`/`listings` and inject arbitrary `notifications` to other users.
6. **High — Public Bucket Exposure:** Private chat images, verification evidence, and expense receipts are stored in a `public = true` bucket with `getPublicUrl()`.
7. **High — Unbounded Queries, Missing Realtime & Unreconciled IDs:** Core tables load globally without pagination, chat/notifications have no Realtime subscriptions, and client-generated household/feedback IDs break subsequent mutations.

**Awaiting your approval before beginning Phase 1 implementation.**
