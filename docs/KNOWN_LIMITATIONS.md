# LivSync — Known Limitations

1. **E2EE Scope (Non-Signal):** Client-side E2EE uses ECDH P-256 + HKDF-SHA256 + AES-256-GCM per conversation. It does **not** implement the Signal Double Ratchet (per-message forward secrecy) and has not undergone an independent cryptographic audit.
2. **Killed-App Call Ringing & Push:** In-app Supabase Realtime delivers incoming call rings when the app/browser tab is open. Waking a terminated mobile app requires native APNs VoIP (CallKit) and FCM high-priority push integration.
3. **TURN Server Dependency for Symmetric NAT:** Calls across strict mobile carrier CGNAT or corporate firewalls require configuring `TURN_SECRET` & `TURN_URLS` on the `turn-credentials` Edge Function; without it, only STUN P2P is attempted.
4. **Redis & External Observability Not Provisioned:** Shared rate limiting and caching currently run on PostgreSQL (`api_rate_limits`) rather than Redis, and OpenTelemetry / Sentry error monitoring are not yet wired to external collectors.
5. **Legal Documents Marked `[REQUIRES LEGAL REVIEW]`:** Policy documents in `LegalCenterPage.tsx` accurately reflect app behaviour but require review by qualified legal counsel before public launch.
6. **Account Deletion Auth Cascade:** Client-side account deletion triggers the database RPC; full server-side `auth.users` purge + Storage bucket object cleanup should be wired via an authenticated Edge Function using `service_role`.
