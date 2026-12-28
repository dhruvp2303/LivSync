# LivSync — Phase 7 Notifications, Presence & Device Permissions

> **Status:** Implemented Locally — Database migration [`20261228060000_phase7_presence_notifications_permissions.sql`](file:///c:/Users/Dhruv/OneDrive/Desktop/LivSync/backend/supabase/migrations/20261228060000_phase7_presence_notifications_permissions.sql) pending `supabase db push`.

---

## 1. Server-Managed Presence Architecture

- **Multi-Device Leases (`public.user_presence`):** Every active client tab/device generates a unique `device_id` and renews a 45-second lease every 25 seconds via `upsert_presence_heartbeat(device_id, status)`.
- **Automatic Expiry & Backgrounding:** When `visibilitychange` transitions to `hidden`, status drops to `'away'` (30s TTL); on `pagehide` / unmount / sign-out, status transitions to `'offline'` (0s TTL). Any ungraceful disconnect automatically expires within 45s.
- **Privacy & Block Enforcement (`fetch_visible_presence`):** Respects `profiles.show_online_status` and `profiles.show_last_seen` and always returns `is_online = false, last_seen_at = NULL` to blocked users.

---

## 2. Notifications & Push Delivery

- **Supported Event Types:** `message`, `call_incoming`, `call_missed`, `connection_request`, `connection_accepted`, `listing_update`, `visit_reminder`, `group_invite`, `community_activity`, `household_activity`, and `security_alert`.
- **Deduplication & Expiration:** `notifications.dedupe_key` (`UNIQUE (user_id, dedupe_key)`) prevents duplicate notifications; `expires_at` filters stale reminders; `enqueue_notification` checks `notification_preferences` (while always delivering `security_alert`).
- **Web Push & Deep Links:** [`sw.js`](file:///c:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/public/sw.js) handles `push` and `notificationclick` events to navigate directly to `/#<linkPage>`.

---

## 3. Cross-Platform Device Permission Matrix

Implemented in [`devicePermissions.ts`](file:///c:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/src/utils/devicePermissions.ts), [`AndroidManifest.xml`](file:///c:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/android/app/src/main/AndroidManifest.xml), and [`Info.plist`](file:///c:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/ios/App/App/Info.plist). **Zero permissions are requested on app launch.**

| Permission | Trigger (Just-In-Time) | Web / PWA | Android (Capacitor) | iOS (Capacitor) | Denied Fallback |
|---|---|---|---|---|---|
| **Camera** | User starts/answers Video Call or flat tour | `getUserMedia({ video })` | `CAMERA` runtime prompt | `NSCameraUsageDescription` | Voice-only / text chat |
| **Microphone** | User starts/answers Voice/Video Call | `getUserMedia({ audio })` | `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS` | `NSMicrophoneUsageDescription` | Text chat + OS settings hint |
| **Photos / Files** | User taps attach media | System `<input type="file">` picker | Android Photo Picker (no broad storage perm needed) | `NSPhotoLibraryUsageDescription` | Text-only messaging |
| **Notifications** | User enables alerts in Notification Center | `Notification.requestPermission()` + SW Push | `POST_NOTIFICATIONS` (Android 13+) | `UNUserNotificationCenter` | In-app notification bell + unread badge |
| **Location** | User taps "Detect my location" in City Selector | `navigator.geolocation` | `ACCESS_COARSE_LOCATION` / `ACCESS_FINE_LOCATION` | `NSLocationWhenInUseUsageDescription` | Manual city directory search |
| **Contacts** | User explicitly opens contact picker (if enabled) | `navigator.contacts` (unsupported on most browsers) | Not requested in manifest (privacy-first) | Not requested in `Info.plist` | Share invite link / QR code |

---

## 4. Verification Evidence

- Automated unit tests in [`notificationsPresencePermissions.test.ts`](file:///c:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/src/utils/__tests__/notificationsPresencePermissions.test.ts) verify expired notification filtering, deep-link preservation, presence heartbeat RPCs, privacy-hidden presence responses, and just-in-time permission rationales.
