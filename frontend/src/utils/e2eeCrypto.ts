/**
 * LivSync Client-Side E2EE Module (Web Crypto API: ECDH P-256 + HKDF-SHA256 + AES-256-GCM)
 *
 * Security invariants:
 * - Private keys are stored ONLY in IndexedDB (never localStorage, never plaintext DB columns).
 * - Encryption & decryption happen strictly on user devices.
 * - Uses standard Web Crypto primitives (no custom cryptography).
 * - Key backup/recovery uses PBKDF2-SHA256 (310,000 iterations) + AES-256-GCM.
 */

export interface E2eeDeviceIdentity {
  userId: string;
  deviceId: string;
  keyVersion: number;
  privateKey: CryptoKey;
  publicKeyJwk: JsonWebKey;
  fingerprint: string;
  createdAt: string;
}

export interface E2eeEncryptionMeta {
  alg: 'ECDH-P256-HKDF-AES256GCM';
  iv: string;
  senderKeyVersion: number;
  recipientKeyVersion: number;
  senderDeviceId: string;
  senderPublicJwk?: JsonWebKey;
  encryptedAttachment?: {
    keyB64: string;
    ivB64: string;
    mime: string;
    size: number;
  };
}

export interface EncryptedKeyBackupBundle {
  version: 1;
  saltB64: string;
  ivB64: string;
  ciphertextB64: string;
  iterations: number;
  fingerprint: string;
  keyVersion: number;
  deviceId: string;
}

const DB_NAME = 'livsync_e2ee_keystore';
const DB_VERSION = 1;
const STORE_NAME = 'device_keys';
const PBKDF2_ITERATIONS = 310_000;

const memoryFallbackStore = new Map<string, E2eeDeviceIdentity>();

function getSubtle(): SubtleCrypto {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto SubtleCrypto is unavailable in this environment.');
  }
  return subtle;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function openKeyDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'userId' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readIdentityFromStore(userId: string): Promise<E2eeDeviceIdentity | null> {
  const db = await openKeyDb();
  if (!db) return memoryFallbackStore.get(userId) ?? null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(userId);
      req.onsuccess = () => resolve((req.result as E2eeDeviceIdentity) || null);
      req.onerror = () => resolve(memoryFallbackStore.get(userId) ?? null);
    } catch {
      resolve(memoryFallbackStore.get(userId) ?? null);
    }
  });
}

async function writeIdentityToStore(identity: E2eeDeviceIdentity): Promise<void> {
  memoryFallbackStore.set(identity.userId, identity);
  const db = await openKeyDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(identity);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function clearLocalDeviceIdentity(userId: string): Promise<void> {
  memoryFallbackStore.delete(userId);
  const db = await openKeyDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(userId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function computeKeyFingerprint(jwk: JsonWebKey): Promise<string> {
  const canonical = JSON.stringify({
    crv: jwk.crv,
    kty: jwk.kty,
    x: jwk.x,
    y: jwk.y,
  });
  const digest = await getSubtle().digest('SHA-256', new TextEncoder().encode(canonical));
  const bytes = new Uint8Array(digest).slice(0, 12);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .match(/.{1,4}/g)!
    .join(' ')
    .toUpperCase();
}

export async function generateDeviceIdentity(
  userId: string,
  keyVersion = 1,
  existingDeviceId?: string
): Promise<E2eeDeviceIdentity> {
  const subtle = getSubtle();
  const keyPair = await subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveBits']
  );
  const publicKeyJwk = await subtle.exportKey('jwk', keyPair.publicKey);
  const fingerprint = await computeKeyFingerprint(publicKeyJwk);
  const deviceId =
    existingDeviceId ||
    (typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  const identity: E2eeDeviceIdentity = {
    userId,
    deviceId,
    keyVersion,
    privateKey: keyPair.privateKey,
    publicKeyJwk,
    fingerprint,
    createdAt: new Date().toISOString(),
  };

  await writeIdentityToStore(identity);
  return identity;
}

export async function getOrCreateDeviceIdentity(userId: string): Promise<{
  identity: E2eeDeviceIdentity;
  isNew: boolean;
}> {
  const existing = await readIdentityFromStore(userId);
  if (existing && existing.privateKey && existing.publicKeyJwk) {
    return { identity: existing, isNew: false };
  }
  const identity = await generateDeviceIdentity(userId, 1);
  return { identity, isNew: true };
}

export async function rotateDeviceIdentity(userId: string): Promise<E2eeDeviceIdentity> {
  const existing = await readIdentityFromStore(userId);
  const nextVersion = existing ? existing.keyVersion + 1 : 1;
  return generateDeviceIdentity(userId, nextVersion, existing?.deviceId);
}

export async function deriveConversationAesKey(
  myPrivateKey: CryptoKey,
  peerPublicKeyJwk: JsonWebKey,
  conversationScope: string
): Promise<CryptoKey> {
  const subtle = getSubtle();
  const peerPublicKey = await subtle.importKey(
    'jwk',
    peerPublicKeyJwk,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  );

  const sharedBits = await subtle.deriveBits(
    { name: 'ECDH', public: peerPublicKey },
    myPrivateKey,
    256
  );

  const hkdfKey = await subtle.importKey('raw', sharedBits, 'HKDF', false, ['deriveKey']);
  const info = new TextEncoder().encode(`LivSync-E2EE-v1:${conversationScope}`);
  const salt = new TextEncoder().encode('LivSync-ECDH-P256-HKDF-Salt-v1');

  return subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt,
      info,
    },
    hkdfKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptE2eePayload(
  aesKey: CryptoKey,
  plaintext: string,
  aadText: string
): Promise<{ ciphertextB64: string; ivB64: string }> {
  const subtle = getSubtle();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);
  const additionalData = new TextEncoder().encode(aadText);

  const encrypted = await subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData },
    aesKey,
    encoded
  );

  return {
    ciphertextB64: bytesToBase64(new Uint8Array(encrypted)),
    ivB64: bytesToBase64(iv),
  };
}

export async function decryptE2eePayload(
  aesKey: CryptoKey,
  ciphertextB64: string,
  ivB64: string,
  aadText: string
): Promise<string> {
  const subtle = getSubtle();
  const iv = toArrayBuffer(base64ToBytes(ivB64));
  const ciphertext = toArrayBuffer(base64ToBytes(ciphertextB64));
  const additionalData = new TextEncoder().encode(aadText);

  const decrypted = await subtle.decrypt(
    { name: 'AES-GCM', iv, additionalData },
    aesKey,
    ciphertext
  );

  return new TextDecoder().decode(decrypted);
}

export async function encryptAttachmentBytes(
  plainBytes: ArrayBuffer
): Promise<{ encryptedBlob: Blob; keyB64: string; ivB64: string }> {
  const subtle = getSubtle();
  const fileKey = await subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, [
    'encrypt',
    'decrypt',
  ]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await subtle.encrypt({ name: 'AES-GCM', iv }, fileKey, plainBytes);
  const rawKey = new Uint8Array(await subtle.exportKey('raw', fileKey));
  return {
    encryptedBlob: new Blob([encrypted], { type: 'application/octet-stream' }),
    keyB64: bytesToBase64(rawKey),
    ivB64: bytesToBase64(iv),
  };
}

export async function decryptAttachmentBytes(
  encryptedBytes: ArrayBuffer,
  keyB64: string,
  ivB64: string,
  mime: string
): Promise<Blob> {
  const subtle = getSubtle();
  const fileKey = await subtle.importKey(
    'raw',
    toArrayBuffer(base64ToBytes(keyB64)),
    { name: 'AES-GCM' },
    false,
    ['decrypt']
  );
  const iv = toArrayBuffer(base64ToBytes(ivB64));
  const decrypted = await subtle.decrypt({ name: 'AES-GCM', iv }, fileKey, encryptedBytes);
  return new Blob([decrypted], { type: mime });
}

export async function exportEncryptedKeyBackup(
  identity: E2eeDeviceIdentity,
  passphrase: string
): Promise<EncryptedKeyBackupBundle> {
  if (passphrase.trim().length < 8) {
    throw new Error('Recovery passphrase must be at least 8 characters.');
  }
  const subtle = getSubtle();
  const privateJwk = await subtle.exportKey('jwk', identity.privateKey);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));

  const baseKey = await subtle.importKey(
    'raw',
    new TextEncoder().encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  const wrapKey = await subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );

  const payload = JSON.stringify({
    userId: identity.userId,
    deviceId: identity.deviceId,
    keyVersion: identity.keyVersion,
    privateJwk,
    publicKeyJwk: identity.publicKeyJwk,
    fingerprint: identity.fingerprint,
    createdAt: identity.createdAt,
  });

  const ciphertext = await subtle.encrypt(
    { name: 'AES-GCM', iv },
    wrapKey,
    new TextEncoder().encode(payload)
  );

  return {
    version: 1,
    saltB64: bytesToBase64(salt),
    ivB64: bytesToBase64(iv),
    ciphertextB64: bytesToBase64(new Uint8Array(ciphertext)),
    iterations: PBKDF2_ITERATIONS,
    fingerprint: identity.fingerprint,
    keyVersion: identity.keyVersion,
    deviceId: identity.deviceId,
  };
}

export async function importEncryptedKeyBackup(
  bundle: EncryptedKeyBackupBundle,
  passphrase: string
): Promise<E2eeDeviceIdentity> {
  const subtle = getSubtle();
  const salt = toArrayBuffer(base64ToBytes(bundle.saltB64));
  const iv = toArrayBuffer(base64ToBytes(bundle.ivB64));
  const ciphertext = toArrayBuffer(base64ToBytes(bundle.ciphertextB64));

  const baseKey = await subtle.importKey(
    'raw',
    new TextEncoder().encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  const unwrapKey = await subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: bundle.iterations || PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );

  const decrypted = await subtle.decrypt({ name: 'AES-GCM', iv }, unwrapKey, ciphertext);
  const parsed = JSON.parse(new TextDecoder().decode(decrypted)) as {
    userId: string;
    deviceId: string;
    keyVersion: number;
    privateJwk: JsonWebKey;
    publicKeyJwk: JsonWebKey;
    fingerprint: string;
    createdAt: string;
  };

  const privateKey = await subtle.importKey(
    'jwk',
    parsed.privateJwk,
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveBits']
  );

  const identity: E2eeDeviceIdentity = {
    userId: parsed.userId,
    deviceId: parsed.deviceId,
    keyVersion: parsed.keyVersion,
    privateKey,
    publicKeyJwk: parsed.publicKeyJwk,
    fingerprint: parsed.fingerprint,
    createdAt: parsed.createdAt,
  };

  await writeIdentityToStore(identity);
  return identity;
}
