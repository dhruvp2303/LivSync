/**
 * Offline Message Queue (IndexedDB-backed with safe in-memory fallback).
 * Ensures messages composed while offline or during transient network drops
 * are persisted and retried safely using client_message_id idempotency.
 */

export interface QueuedOutgoingMessage {
  clientMessageId: string;
  senderId: string;
  recipientId: string;
  text: string;
  imageUrl?: string;
  attachmentType?: 'image' | 'audio' | 'video';
  attachmentMime?: string;
  attachmentSize?: number;
  createdAt: string;
  retryCount: number;
}

const DB_NAME = 'livsync_offline_queue';
const DB_VERSION = 1;
const STORE_NAME = 'pending_messages';

const memoryQueue = new Map<string, QueuedOutgoingMessage>();

function openQueueDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'clientMessageId' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function enqueueOfflineMessage(item: QueuedOutgoingMessage): Promise<void> {
  memoryQueue.set(item.clientMessageId, item);
  const db = await openQueueDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function dequeueOfflineMessage(clientMessageId: string): Promise<void> {
  memoryQueue.delete(clientMessageId);
  const db = await openQueueDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(clientMessageId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function listOfflineMessages(senderId?: string): Promise<QueuedOutgoingMessage[]> {
  const db = await openQueueDb();
  let items: QueuedOutgoingMessage[];
  if (!db) {
    items = Array.from(memoryQueue.values());
  } else {
    items = await new Promise<QueuedOutgoingMessage[]>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => resolve((req.result as QueuedOutgoingMessage[]) || []);
        req.onerror = () => resolve(Array.from(memoryQueue.values()));
      } catch {
        resolve(Array.from(memoryQueue.values()));
      }
    });
  }
  const filtered = senderId ? items.filter((m) => m.senderId === senderId) : items;
  return filtered.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function createClientMessageId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
