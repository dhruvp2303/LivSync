import { describe, expect, it, vi, beforeEach } from 'vitest';

const mockRpc = vi.fn();

vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: (...args: unknown[]) => mockRpc(...args),
  },
}));

import { logger } from '@/utils/logger';
import { enforceRateLimit } from '@/services/liveDataService';

describe('Phase 4 security & privacy controls', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redacts passwords, tokens, secrets, exact addresses, and message bodies in logger output', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    logger.warn('auth.attempt', {
      userId: 'user-123',
      city: 'Bengaluru',
      password: 'super-secret-password',
      accessToken: 'jwt-token-value',
      api_key: 'sb-secret',
      exact_address: '42 MG Road, Apt 3B',
      message: 'Private chat text',
      nested: {
        authorization: 'Bearer xyz',
        safeField: 'ok',
      },
    });

    expect(warnSpy).toHaveBeenCalledTimes(1);
    const logged = JSON.parse(warnSpy.mock.calls[0][0] as string);
    expect(logged.userId).toBe('user-123');
    expect(logged.city).toBe('Bengaluru');
    expect(logged.password).toBe('[REDACTED]');
    expect(logged.accessToken).toBe('[REDACTED]');
    expect(logged.api_key).toBe('[REDACTED]');
    expect(logged.exact_address).toBe('[REDACTED]');
    expect(logged.message).toBe('[REDACTED]');
    expect(logged.nested.authorization).toBe('[REDACTED]');
    expect(logged.nested.safeField).toBe('ok');

    warnSpy.mockRestore();
  });

  it('blocks requests with retry guidance when check_rate_limit denies', async () => {
    mockRpc.mockResolvedValueOnce({
      data: [{ allowed: false, retry_after_seconds: 42 }],
      error: null,
    });

    const result = await enforceRateLimit('send_message', 60, 60);
    expect(result.allowed).toBe(false);
    expect(result.error).toContain('42 seconds');
  });

  it('allows requests when check_rate_limit passes or RPC is unavailable', async () => {
    mockRpc.mockResolvedValueOnce({
      data: [{ allowed: true, retry_after_seconds: 0 }],
      error: null,
    });
    expect(await enforceRateLimit('send_message', 60, 60)).toEqual({
      allowed: true,
      error: null,
    });

    mockRpc.mockResolvedValueOnce({
      data: null,
      error: { message: 'function check_rate_limit does not exist' },
    });
    expect(await enforceRateLimit('send_message', 60, 60)).toEqual({
      allowed: true,
      error: null,
    });
  });
});
