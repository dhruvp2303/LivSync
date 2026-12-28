# LivSync — Phase 6 Voice & Video Calling Architecture & Test Matrix

> **Status:** Implemented Locally — Database migration [`20261228050000_phase6_webrtc_calling.sql`](file:///c:/Users/Dhruv/OneDrive/Desktop/LivSync/backend/supabase/migrations/20261228050000_phase6_webrtc_calling.sql) and Edge Function [`turn-credentials/index.ts`](file:///c:/Users/Dhruv/OneDrive/Desktop/LivSync/backend/supabase/functions/turn-credentials/index.ts) pending deployment.

---

## 1. Architecture Overview

LivSync uses **1-to-1 Peer-to-Peer WebRTC** for real-time audio and video media, coordinated by **PostgreSQL + Supabase Realtime** for signaling and **short-lived HMAC TURN credentials** via a Supabase Edge Function.

- **Media Transport (`RTCPeerConnection`):** Direct P2P DTLS-SRTP media between caller and callee. For 1-to-1 roommate/flat-tour calls, P2P avoids SFU hosting costs and provides direct endpoint-to-endpoint DTLS-SRTP confidentiality.
  - *Note on SFU scaling:* If future group calls (>2 participants) introduce an SFU (e.g. LiveKit / Cloudflare Calls), standard DTLS-SRTP terminates at the SFU; true E2EE across an SFU would require WebRTC Encoded Transform / SFrame key exchange on top.
- **Signaling & Call State Machine:**
  - `public.call_sessions`: Authoritative state (`initiating -> ringing -> accepted -> connecting -> connected -> ended | declined | busy | unanswered | failed | cancelled`).
  - `public.call_signals`: Stores SDP `offer`, `answer`, and `ice-candidate` payloads protected by RLS (`caller_id` or `callee_id` only).
  - `initiate_call_session` RPC: Authorizes conversation participants, enforces `blocked_users` in both directions, expires stale ringing calls (>45s), detects `busy` state, and logs missed call notifications.
- **STUN / TURN Traversal:**
  - Frontend calls [`turn-credentials`](file:///c:/Users/Dhruv/OneDrive/Desktop/LivSync/backend/supabase/functions/turn-credentials/index.ts) with the user's Supabase JWT to receive 1-hour HMAC-SHA1 TURN credentials (`TURN_SECRET` never enters frontend source code).

---

## 2. Infrastructure Dependencies & Estimated Costs

| Component | Role | Recommended Provider / Setup | Est. Cost |
|---|---|---|---|
| **Signaling & Call Metadata** | `call_sessions`, `call_signals`, Realtime | Existing Supabase project | Included in Supabase plan |
| **STUN** | Public NAT discovery | `stun.l.google.com:19302` / coturn | Free |
| **TURN Relay** | Symmetric NAT / carrier firewall traversal | Metered.ca / Cloudflare Calls TURN / self-hosted `coturn` | ~\$0–\$15/mo starter (usage-based GB relay) |
| **Mobile Native Permissions** | Mic & Camera access | [`AndroidManifest.xml`](file:///c:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/android/app/src/main/AndroidManifest.xml) & [`Info.plist`](file:///c:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/ios/App/App/Info.plist) | \$0 |

### Setup Instructions (Deployment)
1. Push database migration: `supabase db push`
2. Configure TURN secrets on Supabase:
   ```bash
   supabase secrets set TURN_SECRET="your-strong-hmac-secret" TURN_URLS="turn:turn.yourdomain.com:3478,turns:turn.yourdomain.com:5349"
   supabase functions deploy turn-credentials
   ```
3. Rebuild native wrappers when testing Android/iOS: `cd frontend && npm run build && npx cap sync`

---

## 3. Verification & Test Matrix

| Scenario | Automated / Manual Status | Notes |
|---|---|---|
| State machine transitions & terminal locks | **Automated (Vitest)** | Verified in [`callingPhase6.test.ts`](file:///c:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/src/utils/__tests__/callingPhase6.test.ts) |
| Busy collision & missed-call recording | **Automated (Vitest)** + SQL RPC | `initiate_call_session` & `transition_call_session` verified |
| Permission denied / missing mic/cam | **Automated (Vitest)** | `NotAllowedError` / `NotFoundError` mapped to user guidance |
| Short-lived TURN Edge Function & STUN fallback | **Automated (Vitest)** | Verified HMAC fetch & graceful STUN fallback |
| Two live browser sessions (Desktop + Mobile) | **Requires live Supabase + TURN push** | Pending `supabase db push` & `turn-credentials` deploy |
| Android & iOS Capacitor builds | **Manifests updated** | Run `npx cap sync` and test on physical devices (emulators lack real dual-mic/cam routing) |

---

## 4. Known Limitations

1. **Killed-App / Background Push Ringing:** In-app Supabase Realtime delivers incoming call rings while the app/tab is open or recently backgrounded. Waking a fully terminated iOS/Android app requires native APNs VoIP (CallKit) and FCM high-priority push notifications, which are not yet wired.
2. **TURN Required for Symmetric NAT / Mobile Carrier CGNAT:** Without `TURN_SECRET` & `TURN_URLS` configured on the `turn-credentials` Edge Function, calls across strict corporate firewalls or symmetric mobile CGNAT may fail ICE negotiation and report a clear error.
3. **Speaker Output Selection (`setSinkId`):** Supported on Chromium desktop/Android WebViews; iOS Safari/WKWebView controls audio output routing at the OS level.
