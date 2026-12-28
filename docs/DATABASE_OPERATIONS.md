# LivSync — Database Operations & Backup Guide

> Complement to [`DATABASE_ARCHITECTURE_AND_HARDENING.md`](file:///c:/Users/Dhruv/OneDrive/Desktop/LivSync/docs/DATABASE_ARCHITECTURE_AND_HARDENING.md).

---

## 1. Migration Inventory (Chronological)
All migrations live in `backend/supabase/migrations/`:
- `20261026091401_create_livsync_schema.sql` — Initial schema
- `20261026100000_seed_and_expand_database.sql` — Seed & schema expansion
- `20261209000000` through `20261209050000` — Core MVP, matching, community, households, AI/admin tables
- `20261225000000_account_deletion_rpc.sql` — Account deletion RPC
- `20261225010000_auth_profile_trigger.sql` — Auth profile creation trigger
- `20261228000000_phase1_security_rls_hardening.sql` — Phase 1 RLS hardening
- `20261228010000_phase3_indexes_and_triggers.sql` — Phase 3 indexes & triggers
- `20261228020000_phase2_db_hardening_constraints_and_rpcs.sql` — Phase 2 constraints & RPCs
- `20261228030000_phase4_rate_limiting_and_audit.sql` — Phase 4 `api_rate_limits` + `check_rate_limit`
- `20261228040000_phase5_realtime_messaging_and_e2ee.sql` — Phase 5 idempotent messaging & `user_device_keys`
- `20261228050000_phase6_webrtc_calling.sql` — Phase 6 `call_sessions` & `call_signals`
- `20261228060000_phase7_presence_notifications_permissions.sql` — Phase 7 `user_presence`, `push_subscriptions`, notification dedupe

> **Current Status:** Migrations `20261228000000` through `20261228060000` exist locally and are **pending `supabase db push`**.

---

## 2. Automated Backups & Restoration Drill Procedure

1. **Automated Backups (Supabase):**
   - Enable Daily Backups (Pro plan) and Point-in-Time Recovery (PITR) for production workloads.
   - Verify backup schedule in Supabase Dashboard → *Database → Backups*.
2. **Pre-Launch Restoration Drill (Required Before Public Launch):**
   - Restore the latest snapshot to an isolated **staging** Supabase project.
   - Verify row counts on `profiles`, `listings`, `conversations`, `messages`, `households`, and `user_device_keys`.
   - Confirm RLS policies and `auth.users` foreign keys remain intact.
   - Record RTO (Recovery Time Objective) and RPO (Recovery Point Objective) in ops log.
3. **Maintenance & Retention:**
   - Periodically purge expired `api_rate_limits` windows and expired `user_presence` rows (`expires_at < now() - interval '1 day'`).
   - Enforce `conversations.retention_days` policy via scheduled `pg_cron` job once enabled in production.
