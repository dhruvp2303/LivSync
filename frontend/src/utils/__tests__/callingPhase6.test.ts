import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockRpc = vi.fn();
const mockInvoke = vi.fn();

vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: (...args: unknown[]) => mockRpc(...args),
    functions: {
      invoke: (...args: unknown[]) => mockInvoke(...args),
    },
  },
}));

import {
  canTransitionCallStatus,
  fetchIceServers,
  formatCallDuration,
  isTerminalCallStatus,
  mapMediaPermissionError,
} from '@/utils/webrtcCallEngine';
import {
  initiateCallSessionInDb,
  transitionCallSessionInDb,
} from '@/services/liveDataService';

describe('Phase 6 WebRTC Calling State Machine & Signaling', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('enforces valid call state transitions and terminal state immutability', () => {
    expect(canTransitionCallStatus('initiating', 'ringing')).toBe(true);
    expect(canTransitionCallStatus('ringing', 'accepted')).toBe(true);
    expect(canTransitionCallStatus('accepted', 'connecting')).toBe(true);
    expect(canTransitionCallStatus('connecting', 'connected')).toBe(true);
    expect(canTransitionCallStatus('connected', 'ended')).toBe(true);

    expect(isTerminalCallStatus('ended')).toBe(true);
    expect(isTerminalCallStatus('declined')).toBe(true);
    expect(isTerminalCallStatus('busy')).toBe(true);
    expect(isTerminalCallStatus('unanswered')).toBe(true);
    expect(isTerminalCallStatus('ringing')).toBe(false);

    // Terminal states cannot transition back to active states
    expect(canTransitionCallStatus('ended', 'connected')).toBe(false);
    expect(canTransitionCallStatus('declined', 'ringing')).toBe(false);
  });

  it('maps browser & mobile permission errors cleanly for audio and video', () => {
    const denied = new DOMException('Denied', 'NotAllowedError');
    expect(mapMediaPermissionError(denied, 'audio')).toContain('Microphone permission');
    expect(mapMediaPermissionError(denied, 'video')).toContain('Camera or microphone permission');

    const missing = new DOMException('Missing', 'NotFoundError');
    expect(mapMediaPermissionError(missing, 'audio')).toContain('No microphone');
    expect(mapMediaPermissionError(missing, 'video')).toContain('No camera');
  });

  it('fetches short-lived TURN servers when available and falls back to STUN', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: {
        iceServers: [
          { urls: ['stun:stun.l.google.com:19302'] },
          { urls: ['turn:turn.livsync.app:3478'], username: '17000:u1', credential: 'hmac' },
        ],
        turnConfigured: true,
      },
      error: null,
    });

    const withTurn = await fetchIceServers();
    expect(withTurn.turnConfigured).toBe(true);
    expect(withTurn.iceServers).toHaveLength(2);

    mockInvoke.mockRejectedValueOnce(new Error('Edge function not deployed'));
    const fallback = await fetchIceServers();
    expect(fallback.turnConfigured).toBe(false);
    expect(fallback.iceServers[0].urls).toContain('stun:stun.l.google.com:19302');
  });

  it('handles initiateCallSessionInDb busy/blocked responses and transitionCallSessionInDb duration', async () => {
    mockRpc
      .mockResolvedValueOnce({ data: [{ allowed: true, retry_after_seconds: 0 }], error: null })
      .mockResolvedValueOnce({
        data: [
          {
            call_id: 'call-busy-1',
            conversation_id: 'conv-1',
            status: 'busy',
            started_at: '2026-12-28T15:30:00Z',
          },
        ],
        error: null,
      })
      .mockResolvedValueOnce({
        data: [{ id: 'call-ok-1', status: 'ended', duration_seconds: 125 }],
        error: null,
      });

    const busyRes = await initiateCallSessionInDb('peer-2', 'video');
    expect(busyRes.status).toBe('busy');
    expect(busyRes.error).toBeNull();

    const endRes = await transitionCallSessionInDb('call-ok-1', 'ended');
    expect(endRes.status).toBe('ended');
    expect(endRes.durationSeconds).toBe(125);
    expect(formatCallDuration(endRes.durationSeconds)).toBe('02:05');
  });
});
