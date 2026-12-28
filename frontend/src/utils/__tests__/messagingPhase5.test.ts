import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockRpc = vi.fn();
const mockFrom = vi.fn();

vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: (...args: unknown[]) => mockRpc(...args),
    from: (...args: unknown[]) => mockFrom(...args),
  },
}));

import {
  clearLocalDeviceIdentity,
  decryptAttachmentBytes,
  decryptE2eePayload,
  deriveConversationAesKey,
  encryptAttachmentBytes,
  encryptE2eePayload,
  exportEncryptedKeyBackup,
  generateDeviceIdentity,
  importEncryptedKeyBackup,
  rotateDeviceIdentity,
} from '@/utils/e2eeCrypto';
import {
  dequeueOfflineMessage,
  enqueueOfflineMessage,
  listOfflineMessages,
} from '@/utils/offlineMessageQueue';
import { classifyChatAttachment } from '@/services/storageService';
import { sendMessageInDb } from '@/services/liveDataService';

describe('Phase 5 Real-Time Messaging & E2EE', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await clearLocalDeviceIdentity('alice-1');
    await clearLocalDeviceIdentity('bob-2');
  });

  it('performs two-way ECDH P-256 + HKDF + AES-256-GCM encryption and rejects AAD tampering', async () => {
    const alice = await generateDeviceIdentity('alice-1');
    const bob = await generateDeviceIdentity('bob-2');
    const scope = 'alice-1:bob-2';

    const aliceAes = await deriveConversationAesKey(alice.privateKey, bob.publicKeyJwk, scope);
    const bobAes = await deriveConversationAesKey(bob.privateKey, alice.publicKeyJwk, scope);

    const aad = `${scope}:alice-1:cid-101`;
    const { ciphertextB64, ivB64 } = await encryptE2eePayload(
      aliceAes,
      'Hey Bob, is the 2BHK in Indiranagar still available?',
      aad
    );

    const decrypted = await decryptE2eePayload(bobAes, ciphertextB64, ivB64, aad);
    expect(decrypted).toBe('Hey Bob, is the 2BHK in Indiranagar still available?');

    // Tampered AAD must fail GCM authentication
    await expect(
      decryptE2eePayload(bobAes, ciphertextB64, ivB64, `${scope}:mallory:cid-101`)
    ).rejects.toThrow();
  });

  it('rotates device keys and supports passphrase-protected key backup & recovery', async () => {
    const initial = await generateDeviceIdentity('alice-1', 1);
    const rotated = await rotateDeviceIdentity('alice-1');
    expect(rotated.keyVersion).toBe(2);
    expect(rotated.fingerprint).not.toBe(initial.fingerprint);

    const bundle = await exportEncryptedKeyBackup(rotated, 'StrongPassphrase!2026');
    await clearLocalDeviceIdentity('alice-1');

    // Wrong passphrase fails
    await expect(importEncryptedKeyBackup(bundle, 'WrongPassphrase')).rejects.toThrow();

    // Correct passphrase restores exact key version and fingerprint
    const restored = await importEncryptedKeyBackup(bundle, 'StrongPassphrase!2026');
    expect(restored.keyVersion).toBe(2);
    expect(restored.fingerprint).toBe(rotated.fingerprint);
  });

  it('encrypts and decrypts binary attachments and validates MIME/size limits', async () => {
    const bytes = new TextEncoder().encode('private-audio-or-image-bytes').buffer;
    const { encryptedBlob, keyB64, ivB64 } = await encryptAttachmentBytes(bytes);
    const encryptedBuf = await encryptedBlob.arrayBuffer();
    const decryptedBlob = await decryptAttachmentBytes(encryptedBuf, keyB64, ivB64, 'audio/ogg');
    expect(await decryptedBlob.text()).toBe('private-audio-or-image-bytes');

    const badFile = new File(['abc'], 'script.exe', { type: 'application/x-msdownload' });
    expect(classifyChatAttachment(badFile).type).toBeNull();

    const validAudio = new File(['audio'], 'voice.ogg', { type: 'audio/ogg' });
    expect(classifyChatAttachment(validAudio).type).toBe('audio');
  });

  it('sends ciphertext (never plaintext) via send_message_idempotent and handles duplicates & blocks', async () => {
    const bob = await generateDeviceIdentity('bob-2');

    // Mock peer key lookup via supabase.from('user_device_keys')
    mockFrom.mockReturnValue({
      select: () => ({
        eq: () => ({
          eq: () => ({
            order: () => ({
              limit: () => ({
                maybeSingle: async () => ({
                  data: {
                    device_id: bob.deviceId,
                    key_version: bob.keyVersion,
                    public_key_jwk: bob.publicKeyJwk,
                    fingerprint: bob.fingerprint,
                  },
                  error: null,
                }),
              }),
            }),
          }),
        }),
      }),
    });

    mockRpc
      .mockResolvedValueOnce({ data: [{ allowed: true, retry_after_seconds: 0 }], error: null }) // check_rate_limit
      .mockResolvedValueOnce({
        data: [
          {
            message_id: 'srv-msg-1',
            conversation_id: 'conv-1',
            created_at: '2026-12-28T15:00:00Z',
            was_duplicate: false,
          },
        ],
        error: null,
      })
      // Duplicate call
      .mockResolvedValueOnce({ data: [{ allowed: true, retry_after_seconds: 0 }], error: null })
      .mockResolvedValueOnce({
        data: [
          {
            message_id: 'srv-msg-1',
            conversation_id: 'conv-1',
            created_at: '2026-12-28T15:00:00Z',
            was_duplicate: true,
          },
        ],
        error: null,
      })
      // Blocked user call
      .mockResolvedValueOnce({ data: [{ allowed: true, retry_after_seconds: 0 }], error: null })
      .mockResolvedValueOnce({
        data: null,
        error: { message: 'Messaging is blocked between these users' },
      });

    const first = await sendMessageInDb('alice-1', 'bob-2', 'Secret rent budget is 18k', {
      clientMessageId: 'cid-dup-test',
    });
    expect(first.error).toBeNull();
    expect(first.isEncrypted).toBe(true);
    expect(first.wasDuplicate).toBe(false);

    // Verify backend RPC received placeholder body & ciphertext, never plaintext
    const rpcCall = mockRpc.mock.calls[1];
    expect(rpcCall[0]).toBe('send_message_idempotent');
    expect(rpcCall[1].p_body).toBe('[Encrypted message]');
    expect(typeof rpcCall[1].p_ciphertext).toBe('string');
    expect(rpcCall[1].p_ciphertext).not.toContain('Secret rent budget');

    const dup = await sendMessageInDb('alice-1', 'bob-2', 'Secret rent budget is 18k', {
      clientMessageId: 'cid-dup-test',
    });
    expect(dup.wasDuplicate).toBe(true);

    const blocked = await sendMessageInDb('alice-1', 'bob-2', 'Hello?');
    expect(blocked.error).toContain('blocked');
  });

  it('queues offline messages in chronological order and dequeues upon delivery', async () => {
    await enqueueOfflineMessage({
      clientMessageId: 'q-2',
      senderId: 'alice-1',
      recipientId: 'bob-2',
      text: 'Second',
      createdAt: '2026-12-28T15:02:00Z',
      retryCount: 0,
    });
    await enqueueOfflineMessage({
      clientMessageId: 'q-1',
      senderId: 'alice-1',
      recipientId: 'bob-2',
      text: 'First',
      createdAt: '2026-12-28T15:01:00Z',
      retryCount: 0,
    });

    const queued = await listOfflineMessages('alice-1');
    expect(queued.map((q) => q.clientMessageId)).toEqual(['q-1', 'q-2']);

    await dequeueOfflineMessage('q-1');
    await dequeueOfflineMessage('q-2');
    expect(await listOfflineMessages('alice-1')).toEqual([]);
  });
});
