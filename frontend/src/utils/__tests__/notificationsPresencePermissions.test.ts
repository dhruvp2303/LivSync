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
  fetchNotificationsFromDb,
  fetchVisiblePresenceFromDb,
  sendPresenceHeartbeatInDb,
} from '@/services/liveDataService';
import {
  checkDevicePermission,
  getDeniedRecoveryHint,
  getPermissionRationale,
} from '@/utils/devicePermissions';

describe('Phase 7 Notifications, Presence & Device Permissions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('filters expired notifications and preserves deep-link parameters', async () => {
    const futureIso = new Date(Date.now() + 3_600_000).toISOString();
    const pastIso = new Date(Date.now() - 3_600_000).toISOString();

    mockFrom.mockReturnValue({
      select: () => ({
        eq: () => ({
          order: () => ({
            limit: async () => ({
              data: [
                {
                  id: 'n-active',
                  type: 'visit_reminder',
                  title: 'Room visit in 1h',
                  body: 'Indiranagar 2BHK visit starts soon.',
                  link_page: 'connections',
                  is_read: false,
                  created_at: '2026-12-28T15:00:00Z',
                  expires_at: futureIso,
                  deep_link_params: { visitId: 'v-1' },
                },
                {
                  id: 'n-expired',
                  type: 'call_missed',
                  title: 'Expired alert',
                  body: 'Old',
                  link_page: 'connections',
                  is_read: false,
                  created_at: '2026-12-27T15:00:00Z',
                  expires_at: pastIso,
                },
              ],
            }),
          }),
        }),
      }),
    });

    const items = await fetchNotificationsFromDb('user-1');
    expect(items).toHaveLength(1);
    expect(items[0].id).toBe('n-active');
    expect(items[0].deepLinkParams).toEqual({ visitId: 'v-1' });
  });

  it('sends server-managed presence heartbeats and parses privacy-aware presence', async () => {
    mockRpc
      .mockResolvedValueOnce({ error: null })
      .mockResolvedValueOnce({
        data: [
          { user_id: 'peer-1', is_online: true, last_seen_at: '2026-12-28T15:30:00Z' },
          { user_id: 'peer-hidden', is_online: false, last_seen_at: null },
        ],
        error: null,
      });

    await sendPresenceHeartbeatInDb('dev-abc', 'online');
    expect(mockRpc).toHaveBeenCalledWith('upsert_presence_heartbeat', {
      p_device_id: 'dev-abc',
      p_status: 'online',
    });

    const map = await fetchVisiblePresenceFromDb(['peer-1', 'peer-hidden']);
    expect(map['peer-1'].isOnline).toBe(true);
    expect(map['peer-hidden']).toEqual({ isOnline: false, lastSeenAt: null });
  });

  it('provides human-readable rationales, denial recovery hints, and never auto-grants contacts', async () => {
    expect(getPermissionRationale('camera')).toContain('never record silently');
    expect(getPermissionRationale('contacts')).toContain('never accessed or uploaded');
    expect(getDeniedRecoveryHint('microphone').toLowerCase()).toContain('settings');

    const photos = await checkDevicePermission('photos');
    expect(photos.state).toBe('granted');

    const contacts = await checkDevicePermission('contacts');
    expect(contacts.state).toBe('unsupported');
  });
});
