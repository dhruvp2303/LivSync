# LivSync — Deployment Guide

> **Rule:** Never deploy to production, push migrations, or rotate production secrets without explicit stakeholder approval.

---

## 1. Prerequisites & Accounts
- **Frontend Hosting:** Vercel (connect GitHub repo, root directory `frontend`, build command `npm run build`, output directory `dist`).
- **Backend:** Supabase (PostgreSQL, Auth, Storage, Realtime, Edge Functions).
- **STUN/TURN Relay (for Calling):** Managed TURN provider (Metered.ca / Cloudflare Calls) or self-hosted `coturn`.
- **Mobile Wrappers:** Android Studio / Gradle (SDK 34+) and Xcode (iOS 15+) via Capacitor 8.5.

---

## 2. Environment Variables

### Frontend (`frontend/.env` / Vercel Project Settings)
| Variable | Scope | Notes |
|---|---|---|
| `VITE_SUPABASE_URL` | Public client | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Public client | Supabase anon key (safe with RLS) |

> Never put `SUPABASE_SERVICE_ROLE_KEY` or `TURN_SECRET` in `VITE_*` variables.

### Supabase Edge Functions (`supabase secrets set`)
| Secret | Function | Notes |
|---|---|---|
| `TURN_SECRET` | `turn-credentials` | Strong random HMAC-SHA1 secret shared with TURN server |
| `TURN_URLS` | `turn-credentials` | Comma-separated `turn:` / `turns:` URIs |

---

## 3. Staging & Production Deployment Sequence

1. **Apply Database Migrations (Staging first, then Production):**
   ```bash
   supabase link --project-ref <your-project-ref>
   supabase db push
   ```
   Verify all migrations through `20261228060000_phase7_presence_notifications_permissions.sql` are applied cleanly.

2. **Deploy Edge Functions:**
   ```bash
   supabase functions deploy turn-credentials
   ```

3. **Verify Quality Gates Locally:**
   ```bash
   cd frontend
   npm run typecheck
   npm run lint
   npm run test
   npm run build
   ```

4. **Deploy Web App (Vercel):**
   - Trigger Vercel preview deployment on PR / staging branch.
   - Verify smoke tests (auth, city picker, discover, E2EE chat, WebRTC call, legal pages).
   - Promote to production only after sign-off.

5. **Sync Mobile Wrappers (Capacitor):**
   ```bash
   cd frontend
   npm run build
   npx cap sync android
   npx cap sync ios
   ```

---

## 4. Rollback Procedure
- **Frontend (Vercel):** Instant rollback to previous immutable deployment via Vercel Dashboard → *Deployments → Promote to Production*.
- **Database:** Follow additive-only forward-fix migrations or restore from Supabase PITR / daily snapshot (see [`DATABASE_OPERATIONS.md`](file:///c:/Users/Dhruv/OneDrive/Desktop/LivSync/docs/DATABASE_OPERATIONS.md)).
