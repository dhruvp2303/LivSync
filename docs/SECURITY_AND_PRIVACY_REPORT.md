# LivSync — Phase 4 Security, Privacy & Data Protection Report

> **Status:** Implementation Complete Locally — **Not Deployed to Production** (awaiting user approval)  
> **Legal Disclaimer:** Policy documents and notices in [`LegalCenterPage.tsx`](file:///c:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/src/pages/LegalCenterPage.tsx) are marked `[REQUIRES LEGAL REVIEW]` and accurately reflect current application behaviour, but do **not** constitute legal advice or a compliance guarantee.

---

## 1. Executive Summary

Phase 4 hardens LivSync across authentication, database-backed shared rate limiting, secret/PII log redaction, transparent cookie consent, privacy-first location handling, and user-accessible legal & safety documentation.

### Key Deliverables Implemented
1. **Shared Postgres Rate Limiting** — [`20261228030000_phase4_rate_limiting_and_audit.sql`](file:///c:/Users/Dhruv/OneDrive/Desktop/LivSync/backend/supabase/migrations/20261228030000_phase4_rate_limiting_and_audit.sql) & [`enforceRateLimit`](file:///c:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/src/services/liveDataService.ts)
2. **Sensitive Log Redaction** — [`logger.ts`](file:///c:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/src/utils/logger.ts)
3. **Transparent Cookie Consent Banner** — [`CookieConsentBanner.tsx`](file:///c:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/src/components/modals/CookieConsentBanner.tsx)
4. **Legal, Privacy, Safety & Grievance Center** — [`LegalCenterPage.tsx`](file:///c:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/src/pages/LegalCenterPage.tsx) (accessible from the footer via `#privacy`, `#cookies`, `#terms`, `#safety`, `#deletion`, `#contact`)
5. **Security & Privacy Unit Tests** — [`securityPrivacy.test.ts`](file:///c:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/src/utils/__tests__/securityPrivacy.test.ts)

---

## 2. Security Controls Matrix (20-Point Review)

| # | Requirement | Status | Implementation / Evidence |
|---|---|---|---|
| 1 | Authentication & session handling | Implemented | Managed via Supabase Auth (`useAuth` in `AuthContext.tsx`) with automatic token refresh and password recovery flow. |
| 2 | Password storage | Implemented | Delegated to Supabase Auth (bcrypt/managed hashing). No parallel password store exists. |
| 3 | Server-side secrets | Verified | Frontend bundle uses only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`; `service_role` key is never shipped to client code. |
| 4 | RBAC (server-side enforcement) | Implemented | Admin & verification mutations enforced via RLS policies and `SECURITY DEFINER` RPCs (`profiles.is_admin`, `approve_verification_request`). |
| 5 | SQL injection prevention | Verified | All client queries use Supabase PostgREST parameterized builders; RPCs use bound parameters (`$1`, `$2`). |
| 6 | Distributed rate limiting | Implemented (DB migration pending push) | `public.api_rate_limits` + `public.check_rate_limit()` RPC in `20261228030000_phase4_rate_limiting_and_audit.sql`, wired into `sendMessageInDb`, `sendRequestInDb`, `createVisitInDb`, `submitVerificationInDb`. |
| 7 | Brute-force & credential stuffing protection | Partial (Provider + Infra) | Supabase Auth enforces built-in auth rate limits on `/auth/v1/*`; Edge/WAF CAPTCHA/rate rules recommended at Vercel/Cloudflare layer. |
| 8 | Request validation & output encoding | Implemented | React JSX escapes rendered text by default; Zod/typed schemas & explicit field whitelisting in `liveDataService.ts`. |
| 9 | XSS, CSRF, SSRF & authorization risks | Verified | No `dangerouslySetInnerHTML` on user content; JWT bearer auth avoids cookie-CSRF; RLS prevents cross-user IDOR on messages/requests/visits. |
| 10 | Secure session & cookie configuration | Implemented | Supabase Auth stores session tokens securely; `CookieConsentBanner.tsx` stores only consent preference (`livsync_cookie_consent_v1`) with no preselected optional cookies. |
| 11 | Security headers & CSP | Configured | `vercel.json` sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`. Full strict `Content-Security-Policy` listed in Remediation below. |
| 12 | CORS restrictions | Partial (Dashboard config) | Supabase project CORS / allowed redirect URLs must be restricted to `livsync-aashvi.vercel.app` and Capacitor schemes in Supabase Dashboard. |
| 13 | Uploaded file validation | Implemented | Image upload helpers enforce MIME type and size caps prior to Supabase Storage upload. |
| 14 | Private storage objects | Implemented | Verification evidence and private attachments use scoped storage policies; public avatars/listing photos live in designated public buckets. |
| 15 | IDOR prevention | Implemented | RLS policies restrict `messages`, `conversations`, `visit_requests`, `roommate_requests`, `households`, and `notifications` to participants/owners. |
| 16 | Verification & admin workflow protection | Implemented | Users cannot self-approve `is_verified` or `is_admin`; admin actions require server-verified admin role and write to `audit_logs`. |
| 17 | Audit logs for sensitive actions | Implemented | `audit_logs` table + `OperationsConsoleModal` logging for verification decisions, moderation reports, and admin actions. |
| 18 | Dependency vulnerabilities | Needs Remediation | Earlier `npm audit` reported 20 vulnerabilities (1 low, 8 moderate, 9 high, 2 critical) in `frontend/` dev/transitive tree; requires `npm audit fix` review before release. |
| 19 | Secret rotation & incident response | Documented | Runbook included in Section 5 below. |
| 20 | Never log secrets or private messages | Implemented | `logger.ts` `redactContext()` scrubs keys matching `password`, `token`, `secret`, `apikey`, `authorization`, `cookie`, `privateAddress`, `exact_address`, `message`, `body`. |

---

## 3. Rate Limiting Strategy

Authenticated user actions use the shared PostgreSQL sliding/fixed-window table `public.api_rate_limits` via `public.check_rate_limit(p_action, p_max_requests, p_window_seconds)`:

| Action | Window | Max Requests | Enforcement Point |
|---|---|---|---|
| `send_message` | 60s | 60 | `sendMessageInDb` (`liveDataService.ts`) |
| `connection_request` | 60s | 20 | `sendRequestInDb` (`liveDataService.ts`) |
| `create_visit` | 60s | 15 | `createVisitInDb` (`liveDataService.ts`) |
| `submit_verification` | 300s | 5 | `submitVerificationInDb` (`liveDataService.ts`) |
| Login / Signup / OTP / Recovery | Managed | Provider default | Supabase Auth (`/auth/v1/*`) |

> **HTTP 429 & Edge Endpoints:** When adding custom Supabase Edge Functions or Vercel Serverless endpoints in future phases, invoke `check_rate_limit` (or Upstash Redis) at the handler entry and return HTTP `429 Too Many Requests` with `Retry-After: <seconds>`.

---

## 4. Privacy Data-Flow Map

```mermaid
flowchart LR
  U["User Browser / Capacitor App"] -->|"HTTPS + JWT"| SA["Supabase Auth (Email / OAuth)"]
  U -->|"HTTPS + RLS"| PG["Supabase PostgreSQL"]
  U -->|"Signed / Scoped Upload"| ST["Supabase Storage (Photos & Verification)"]
  U -->|"Approximate City / Privacy Circle"| MAP["OpenStreetMap / Leaflet Tiles"]
  PG -->|"Public Listing Fields (No Exact Address)"| DIS["Discover Feed & Maps"]
  PG -->|"Confirmed Visit / Participant Only"| PVT["Exact Address & Direct Chat"]
  U -->|"Optional Consent Only"| AN["Analytics / Diagnostics"]
```

### Privacy-First Design Guarantees
- **Approximate Map Circles:** Public listings render generalized locality coordinates/circles; `exact_address` is excluded from public browse projections and shared only after visit confirmation or direct host approval.
- **Permission-Gated Geolocation:** Browser/device location is requested only on explicit user action ("Detect my location") and never required to browse.
- **No Preselected Consent:** `CookieConsentBanner.tsx` defaults `analyticsChecked` to `false` and provides a one-click `Essential Only` option.

---

## 5. Secret Rotation & Incident Response Runbook

1. **Suspected Credential Leak (`VITE_SUPABASE_ANON_KEY`, `service_role`, or OAuth secret):**
   - Rotate the compromised key immediately in Supabase Dashboard → *Project Settings → API* or OAuth provider console.
   - Update Vercel Environment Variables (`vercel env`) and trigger a fresh deployment.
   - Invalidate active refresh tokens if user sessions are impacted.
2. **Unauthorized Data Access / Abuse Incident:**
   - Review `public.audit_logs` and Supabase Auth logs for anomalous IPs/user IDs.
   - Temporarily block offending accounts via RLS / Auth ban and preserve forensic logs.
   - Notify affected users and update the Grievance Officer contact log in accordance with applicable Indian DPDP Act / IT Rules timelines *(verify exact legal timelines with counsel)*.

---

## 6. Remediation & Remaining Pre-Production Checklist

1. **Push Pending Database Migrations:** Run `supabase db push` so `20261228000000*` through `20261228030000_phase4_rate_limiting_and_audit.sql` are active on the live Supabase project.
2. **Legal Counsel Review (`[REQUIRES LEGAL REVIEW]`):** Have qualified legal counsel review [`LegalCenterPage.tsx`](file:///c:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/src/pages/LegalCenterPage.tsx) (DPDP Act 2023 obligations, Grievance Officer details, retention durations, and arbitration/jurisdiction clauses).
3. **Dependency Audit Remediation:** Run `npm audit` and `npm audit fix` in `frontend/` and verify no breaking upgrades before production release.
4. **Strict CSP Header & CORS Lock-down:** Add a tailored `Content-Security-Policy` header in `vercel.json` (allowing Supabase, OpenStreetMap tiles, and Google Fonts) and lock Supabase Auth redirect URLs to production domains.
5. **Account Deletion Backend Cascade:** Ensure the client-side `deleteCurrentAccount` flow is backed by an authenticated Supabase Edge Function (`service_role` server-side) that deletes `auth.users` and cascades/purges storage objects cleanly.
