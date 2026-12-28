# LivSync — Incident Response & Recovery Guide

---

## 1. Severity Levels
- **SEV-1 (Critical):** Auth outage, data leak / RLS bypass, database corruption, leaked `service_role` key. Target response: < 15 minutes.
- **SEV-2 (High):** Messaging/Realtime outage, calling failure across all networks, broken listing creation/search. Target response: < 1 hour.
- **SEV-3 (Medium/Low):** Non-blocking UI bug, single-device permission quirk, stale cache.

---

## 2. Immediate Triage Playbook

### A. Frontend Regression / Broken Release
1. Open Vercel Dashboard → *Deployments*.
2. Promote the last known good deployment to **Production** (instant rollback).
3. Inspect client console/error logs (`logger.ts` emits structured JSON with `correlationId`).

### B. Database / Migration Issue
1. Pause non-essential traffic or enable maintenance banner if data integrity is at risk.
2. Inspect Postgres logs & slow queries in Supabase Dashboard.
3. Roll forward with a corrective migration, or restore from Supabase PITR / latest verified backup.

### C. Suspected Secret Leak or Account Compromise
1. **Rotate compromised keys immediately:**
   - Supabase keys (`Project Settings → API`)
   - `TURN_SECRET` (`supabase secrets set TURN_SECRET=...` + redeploy `turn-credentials`)
   - OAuth client secrets
2. Update Vercel environment variables and redeploy.
3. Review `public.audit_logs` and Supabase Auth audit trail for unauthorized actions.
4. Ban/disable compromised accounts and notify affected users per legal counsel guidance.

### D. Abuse / Harassment / Safety Escalation
1. Review flagged reports in `OperationsConsoleModal` / `safety_reports`.
2. Suspend abusive accounts and preserve relevant `audit_logs` entries.
