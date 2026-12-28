# LivSync — Phase 5 Real-Time Messaging Protocol & Threat Model

> **Status:** Implemented Locally — Database migration [`20261228040000_phase5_realtime_messaging_and_e2ee.sql`](file:///c:/Users/Dhruv/OneDrive/Desktop/LivSync/backend/supabase/migrations/20261228040000_phase5_realtime_messaging_and_e2ee.sql) pending `supabase db push`.

---

## 1. Architecture & Delivery Lifecycle

LivSync messaging combines **Supabase PostgreSQL**, **Supabase Realtime** (Postgres Changes + Presence + Broadcast), **IndexedDB**, and **Web Crypto API**:

```mermaid
sequenceDiagram
  participant A as Sender Device (Alice)
  participant Q as IndexedDB Offline Queue
  participant DB as Supabase RPC + Postgres
  participant RT as Supabase Realtime
  participant B as Recipient Device (Bob)

  A->>A: Generate client_message_id (UUID)
  A->>A: Encrypt body & attachment key (ECDH P-256 + HKDF + AES-256-GCM)
  alt Offline / Transient Failure
    A->>Q: Persist message (status: sending / failed)
  else Online
    A->>DB: send_message_idempotent(recipient, client_message_id, ciphertext, meta)
    DB-->>A: message_id, conversation_id, created_at (status: sent)
    DB->>RT: Postgres INSERT event on messages
    RT->>B: Deliver message row
    B->>B: Decrypt ciphertext locally with ECDH + HKDF + AES-256-GCM
    B->>DB: mark_messages_delivered(conversation_id)
    DB->>RT: Postgres UPDATE (delivered_at) -> Alice sees double check
    B->>DB: mark_messages_read(conversation_id) on thread open
    DB->>RT: Postgres UPDATE (read_at) -> Alice sees read check
  end
```

### Delivery State Definitions
- **`sending`**: Created locally with `client_message_id` and queued/in-flight; not yet acknowledged by PostgreSQL.
- **`sent`**: Acknowledged by `send_message_idempotent` RPC and persisted in `public.messages`.
- **`delivered`**: Updated only when the recipient client receives the message and invokes `mark_messages_delivered`.
- **`read`**: Updated only when the recipient opens the conversation and invokes `mark_messages_read`.
- **`failed`**: Persisted in the IndexedDB offline queue for manual or automatic reconnect retry using the same `client_message_id` (preventing duplicates).

---

## 2. Cryptographic Protocol Specification (Client-Side E2EE)

Implemented in [`e2eeCrypto.ts`](file:///c:/Users/Dhruv/OneDrive/Desktop/LivSync/frontend/src/utils/e2eeCrypto.ts) using standard Web Crypto (`SubtleCrypto`) primitives only:

| Component | Algorithm / Standard | Purpose |
|---|---|---|
| Device Identity Keypair | `ECDH` (`P-256`) | Per-device asymmetric keypair stored in IndexedDB (`livsync_e2ee_keystore`). |
| Key Distribution | `public.user_device_keys` | Stores public JWK, `key_version`, `device_id`, and SHA-256 safety-number fingerprint. |
| Session Key Derivation | `ECDH` + `HKDF-SHA256` | Derives conversation-scoped 256-bit `AES-GCM` key (`info = "LivSync-E2EE-v1:" + p1:p2`). |
| Message Encryption | `AES-256-GCM` (96-bit random IV) | Authenticated encryption with AAD = `p1:p2:senderId:clientMessageId`. |
| Attachment Encryption | Per-file `AES-256-GCM` (256-bit key) | Encrypts image/audio/video bytes before upload to `livsync-private`; file key+IV travel inside the E2EE message envelope. |
| Key Recovery Backup | `PBKDF2-SHA256` (310,000 iters) + `AES-256-GCM` | Passphrase-encrypted export/import JSON bundle for device changes. |

### Honest Limitations (Non-Signal)
- This implementation provides **authenticated per-conversation client-side E2EE** using ECDH P-256 + HKDF + AES-256-GCM.
- It does **not** implement the Signal Double Ratchet (per-message ephemeral forward secrecy / post-compromise break-in recovery) and has **not** undergone an independent third-party cryptographic audit.
- Accordingly, LivSync does **not** claim Signal/WhatsApp-equivalent security guarantees.

---

## 3. Threat Model & Mitigations

| Threat | Mitigation | Residual Risk |
|---|---|---|
| **Database / Storage compromise** | `body` stores `"[Encrypted message]"` when E2EE is active; ciphertext & encrypted `.enc` attachments cannot be decrypted without device private keys in IndexedDB. | Conversation metadata (`participant_one`, `participant_two`, `last_message_at`, attachment size) remains visible to DB/RLS layer. |
| **Duplicate sends on flaky networks** | Client-generated UUID `client_message_id` + partial unique index `idx_messages_idempotency` + `ON CONFLICT` handling. | None for retries using the same `client_message_id`. |
| **Unauthorized conversation / attachment access** | RLS on `conversations` and `messages`; `livsync-private` bucket uses signed URLs + client-side encrypted blobs. | Signed URLs expire in 7 days; encrypted blobs remain unreadable without the E2EE envelope key. |
| **Blocked user harassment** | `send_message_idempotent` checks `public.blocked_users` in both directions and rejects blocked sends server-side. | Client UI also hides blocked threads immediately. |
| **Key compromise / device loss** | Users can rotate device keys (`rotateAndPublishDeviceKey`) and verify safety fingerprints in the chat Security Panel, or restore via passphrase-encrypted backup. | Messages encrypted under an unbacked-up lost device key cannot be decrypted on a new device. |
| **XSS exfiltrating IndexedDB keys** | React auto-escaping, strict MIME/magic-byte attachment validation, and `vercel.json` security headers. | Any XSS vulnerability in the origin could access IndexedDB; strict CSP in `vercel.json` is recommended before launch. |
