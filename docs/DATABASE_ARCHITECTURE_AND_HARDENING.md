# LivSync — Database Architecture & Backend Hardening Documentation

**Database Engine:** PostgreSQL (Supabase Managed)  
**Migrations Directory:** `backend/supabase/migrations/`  
**Total Tables:** 42 public tables + 2 Supabase Storage buckets (`livsync-media`, `livsync-private`)

---

## 1. Architecture Overview & Scalability Assessment

LivSync uses Supabase PostgreSQL with Row-Level Security (RLS) enforced at the database layer across all 42 tables, paired with `SECURITY DEFINER` RPCs for privileged atomic workflows (`delete_my_account`, `approve_verification_request`, `cancel_my_subscription`, `handle_new_user`, `register_household_creator`) and `SECURITY INVOKER` SQL aggregation (`get_my_listing_performance`).

### Scalability & Partitioning Decision
- **Prepared for Growth:** Composite indexes (`listings(status, city, created_at DESC, id DESC)`, `profiles(is_visible, city, updated_at DESC, id DESC)`, `messages(conversation_id, created_at DESC, id DESC)`, `notifications(user_id, is_read, created_at DESC)`), `.limit()` bounds on all client feeds, deterministic tie-breaker sorting (`id DESC`), and server-side analytics aggregation (`get_my_listing_performance`) prevent full-table scans and unbounded payloads.
- **Partitioning Evaluation:** Declarative table partitioning (e.g., range partitioning `messages` or `listing_analytics_events` by `created_at`) is **intentionally deferred** because current row volumes do not justify partition-management overhead, and composite B-tree indexes already satisfy conversation/owner queries. Re-evaluate only when `messages` or `listing_analytics_events` exceed ~10M+ rows.
- **Connection Efficiency:** Production deployments should route client traffic through Supabase's **Supavisor** transaction pooler and keep direct connections reserved for migrations.

---

## 2. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "1:1 (on_auth_user_created)"
  AUTH_USERS ||--|| PREFERENCES : "1:1"
  AUTH_USERS ||--o{ LISTINGS : "owns"
  LISTINGS ||--o| LISTING_PRIVATE_DETAILS : "1:0..1 private address"
  AUTH_USERS ||--o{ VISIT_REQUESTS : "requests / owns"
  LISTINGS ||--o{ VISIT_REQUESTS : "for"
  AUTH_USERS ||--o{ ROOMMATE_REQUESTS : "sends / receives"
  AUTH_USERS ||--o{ SAVED_PROFILES : "bookmarks"
  AUTH_USERS ||--o{ MATCH_SWIPES : "swipes"
  AUTH_USERS ||--o{ CONVERSATIONS : "participates"
  CONVERSATIONS ||--o{ MESSAGES : "contains"
  AUTH_USERS ||--o{ LIVING_GROUPS : "creates"
  LIVING_GROUPS ||--o{ LIVING_GROUP_MEMBERS : "has"
  AUTH_USERS ||--o{ COMMUNITY_EVENTS : "organizes"
  COMMUNITY_EVENTS ||--o{ EVENT_RSVPS : "has"
  AUTH_USERS ||--o{ COMMUNITY_POSTS : "authors"
  COMMUNITY_POSTS ||--o{ COMMUNITY_COMMENTS : "has"
  COMMUNITY_POSTS ||--o| COMMUNITY_POLLS : "has"
  COMMUNITY_POLLS ||--o{ COMMUNITY_POLL_VOTES : "receives"
  AUTH_USERS ||--o{ HOUSEHOLDS : "creates"
  HOUSEHOLDS ||--o{ HOUSEHOLD_MEMBERS : "has"
  HOUSEHOLDS ||--o{ HOUSEHOLD_EXPENSES : "tracks"
  HOUSEHOLD_EXPENSES ||--o{ HOUSEHOLD_EXPENSE_SPLITS : "splits"
  HOUSEHOLDS ||--o{ HOUSEHOLD_CHORES : "schedules"
  HOUSEHOLDS ||--o{ HOUSEHOLD_GROCERIES : "lists"
  HOUSEHOLDS ||--o{ HOUSEHOLD_CHECKLISTS : "tracks"
  HOUSEHOLDS ||--o| HOUSEHOLD_AGREEMENTS : "has"
  AUTH_USERS ||--o{ VERIFICATION_REQUESTS : "submits"
  AUTH_USERS ||--o{ REPORTS : "files"
  AUTH_USERS ||--o{ USER_BLOCKS : "blocks"
  AUTH_USERS ||--o{ NOTIFICATIONS : "receives"
  AUTH_USERS ||--o| SUBSCRIPTIONS : "holds"
  AUTH_USERS ||--o{ USER_ROLES : "assigned"
  AUTH_USERS ||--o{ ADMIN_AUDIT_LOGS : "records"
```

---

## 3. Index & Query Optimization Report

| Optimization | Target | Purpose |
| :--- | :--- | :--- |
| **Composite Discovery Indexes** | `listings(status, city, created_at DESC, id DESC)`, `profiles(is_visible, city, updated_at DESC, id DESC)` | Accelerates city-filtered discovery with deterministic tie-breaker sorting. |
| **Chat & Notification Indexes** | `messages(conversation_id, created_at DESC, id DESC)`, `notifications(user_id, is_read, created_at DESC)` | Eliminates sequential scans on thread history and unread badge counts. |
| **38 FK & RLS Lookup Indexes** | `user_blocks(blocked_id)`, `visit_requests(listing_id, requester_id, owner_id)`, `household_*`, `verification_requests`, `reports`, `admin_audit_logs` | Eliminates slow nested-loop scans inside RLS subqueries and FK cascades. |
| **Duplicate Index Removal** | Dropped `idx_preferences_user_id` | Redundant with `idx_preferences_user_id_unique`. |
| **Server-Side Analytics RPC** | `get_my_listing_performance()` | Replaces fetching up to 1,000 raw event rows into JS with SQL `COUNT(*) FILTER`. |
| **Automatic `updated_at` Triggers** | `set_updated_at()` on 14 tables | Ensures accurate `updated_at` ordering for incremental sync and sorting. |

---

## 4. Row-Level Security (RLS) Policy Matrix

| Domain / Tables | SELECT | INSERT | UPDATE | DELETE | Hardening Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `profiles`, `preferences` | Authenticated (`is_visible` or self) | Self (`auth.uid()`) | Self (non-verification cols) | Self / Cascade | `anon` `SELECT` revoked; `guard_verification_columns` blocks self-verification. |
| `listings` | Authenticated (`active` or owner) | Owner (`user_id = auth.uid()`) | Owner (non-verification cols) | Owner | `guard_verification_columns` blocks self-verification. |
| `listing_private_details` | Owner OR confirmed `visit_requests` | Owner | Owner | Owner | Protected by `visit_requests` split `UPDATE` policies + immutable trigger. |
| `visit_requests` | `requester_id` or `owner_id` | `requester_id = auth.uid()` | Requester: `'cancelled'` only; Owner: `'confirmed'`/`'declined'` | Participant | `trg_guard_visit_request_immutable` prevents ID tampering. |
| `conversations`, `messages` | Participants (not blocked) | Participants (block-list checked) | Participants (`WITH CHECK`) | Participant | `user_blocks` enforced on `conversations` `INSERT`. |
| `notifications` | `user_id = auth.uid()` | `user_id = auth.uid()` | `user_id = auth.uid()` | `user_id = auth.uid()` | Cross-user `WITH CHECK (true)` injection removed. |
| `households`, `household_members` | Active member (`is_household_member`) | Creator / Owner | Invite acceptance (`status='active', role='member'`) or Owner | Self (non-owner) or Owner | `trg_guard_household_member_immutable` prevents `household_id`/`user_id` tampering. |
| `household_expenses`, `chores`, `groceries` | `is_household_member(household_id)` | Member + `created_by`/`added_by = auth.uid()` | `is_household_member` (`WITH CHECK`) | Creator or Household Owner | Replaced broad `FOR ALL` with granular per-action policies. |
| `subscriptions` | `user_id = auth.uid()` or Admin | Admin / `service_role` only | Admin / `cancel_my_subscription()` RPC | Admin only | Client self-upgrade blocked. |
| `verification_requests` | `user_id = auth.uid()` or Mod/Admin | `user_id = auth.uid()` (`pending`) | `approve_verification_request()` RPC | — | Atomic status sync + `admin_audit_logs` entry. |
| `user_roles`, `admin_audit_logs` | Self / Admin | Admin / Mod | Admin only | Admin only | `has_platform_role()` locked to `authenticated`. |
| `storage.objects` (`livsync-media`) | Public | Owner folder | Owner folder (`WITH CHECK`) | Owner folder | Public avatars/listings/events only. |
| `storage.objects` (`livsync-private`) | Owner folder or Mod/Admin | Owner folder | — | Owner folder | `public = false`; 5MB JPEG/PNG/WebP; accessed via signed URLs. |

---

## 5. Migration History (`backend/supabase/migrations/`)

1. `20261026091401_create_livsync_schema.sql` — Baseline `profiles`, `preferences`, `saved_profiles`, `roommate_requests`.
2. `20261026100000_seed_and_expand_database.sql` — Legacy profile/preference column expansions.
3. `20261209000000_phase1_full_schema_and_rls.sql` — Listings, chat, groups, events, notifications, `livsync-media` bucket.
4. `20261209010000_phase2_mvp_trust_discovery.sql` — `listing_private_details`, `user_blocks`, `reports`, `verification_requests`, `visit_requests`.
5. `20261209020000_phase3_matching_and_comparisons.sql` — `match_swipes`, `daily_suggestion_state`.
6. `20261209030000_phase4_community_and_engagement.sql` — Community posts, likes, saves, comments, polls, reminders, notification preferences.
7. `20261209040000_phase5_living_together_ecosystem.sql` — Households, members, announcements, expenses/splits, chores, groceries, checklists, agreements.
8. `20261209050000_phase6_ai_admin_and_platform.sql` — `user_roles`, `admin_audit_logs`, `listing_analytics_events`, `feedback_submissions`, `data_requests`, `subscriptions`.
9. `20261225000000_account_deletion_rpc.sql` — Atomic `delete_my_account()` RPC.
10. `20261225010000_auth_profile_trigger.sql` — `on_auth_user_created` profile seed trigger.
11. `20261228000000_phase1_security_rls_hardening.sql` — Critical RLS fixes, `approve_verification_request()`, `cancel_my_subscription()`, `livsync-private` bucket, storage cleanup in `delete_my_account()`.
12. `20261228010000_phase3_indexes_and_triggers.sql` — 38 FK/RLS indexes, duplicate index cleanup, `set_updated_at()` triggers.
13. `20261228020000_phase2_db_hardening_constraints_and_rpcs.sql` — Composite pagination indexes, `get_my_listing_performance()` RPC, granular household sub-table RLS.

---

## 6. Backup & Recovery Plan

1. **Automated Daily Backups & PITR (Supabase Managed)**:
   - Enable Supabase **Daily Backups** (minimum) and **Point-in-Time Recovery (PITR)** on Pro+ for production so recovery to any second within the retention window is supported.
2. **Scheduled Logical Exports (`pg_dump`)**:
   - Weekly schema + data snapshot via CI/cron using `pg_dump --format=custom --no-owner` against the direct DB connection into encrypted object storage (never storing credentials in git).
3. **Monthly Restoration Drill**:
   - Restore the latest snapshot into an isolated staging Supabase/Postgres instance (`pg_restore`), run row-count checks on `profiles`, `listings`, `messages`, `households`, and `subscriptions`, and verify RLS + `auth.users` FK integrity.
4. **Migration Rollback Procedure**:
   - Every new migration (`20261228*`) is additive/non-destructive and includes explicit rollback SQL comments (`DROP INDEX`, `DROP FUNCTION`, `DROP POLICY`). Never run destructive `DROP TABLE` / `DROP COLUMN` statements in production without a prior backup and staging rehearsal.

---

## 7. Database Performance & Verification Status

- **Verified Locally**:
  - Frontend TypeScript, ESLint, Vitest (10/10 tests), and Vite production build all pass with `get_my_listing_performance()` RPC integration and deterministic `.order('id', { ascending: false })` sorting.
- **Pending Live Staging Execution**:
  - No live PostgreSQL/Supabase instance is connected inside the local sandbox, so `EXPLAIN (ANALYZE, BUFFERS)` query plans and `supabase db push` must be executed against staging/production Supabase once credentials are supplied.
