import { supabase } from '@/lib/supabase';

export type CallType = 'audio' | 'video';

export type CallStatus =
  | 'initiating'
  | 'ringing'
  | 'accepted'
  | 'connecting'
  | 'connected'
  | 'ended'
  | 'declined'
  | 'busy'
  | 'unanswered'
  | 'failed'
  | 'cancelled';

export const TERMINAL_CALL_STATES = new Set<CallStatus>([
  'ended',
  'declined',
  'busy',
  'unanswered',
  'failed',
  'cancelled',
]);

const VALID_TRANSITIONS: Record<CallStatus, CallStatus[]> = {
  initiating: ['ringing', 'busy', 'cancelled', 'failed', 'unanswered'],
  ringing: ['accepted', 'declined', 'busy', 'unanswered', 'cancelled', 'failed'],
  accepted: ['connecting', 'connected', 'ended', 'failed', 'cancelled'],
  connecting: ['connected', 'ended', 'failed'],
  connected: ['ended', 'failed'],
  ended: [],
  declined: [],
  busy: [],
  unanswered: [],
  failed: [],
  cancelled: [],
};

export function isTerminalCallStatus(status: CallStatus): boolean {
  return TERMINAL_CALL_STATES.has(status);
}

export function canTransitionCallStatus(from: CallStatus, to: CallStatus): boolean {
  if (from === to) return true;
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

export interface CallSessionRecord {
  id: string;
  conversationId: string;
  callerId: string;
  calleeId: string;
  callType: CallType;
  status: CallStatus;
  startedAt: string;
  answeredAt?: string | null;
  endedAt?: string | null;
  durationSeconds?: number;
}

export type NetworkQuality = 'good' | 'fair' | 'poor' | 'unknown';

const DEFAULT_STUN_SERVERS: RTCIceServer[] = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
];

export function checkWebRtcSupport(): { supported: boolean; reason?: string } {
  if (typeof window === 'undefined') {
    return { supported: false, reason: 'WebRTC requires a browser or mobile WebView.' };
  }
  if (typeof RTCPeerConnection === 'undefined') {
    return { supported: false, reason: 'Your browser does not support WebRTC calls.' };
  }
  if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
    return {
      supported: false,
      reason: 'Microphone/camera access requires HTTPS or a supported mobile WebView.',
    };
  }
  return { supported: true };
}

export async function fetchIceServers(): Promise<{
  iceServers: RTCIceServer[];
  turnConfigured: boolean;
}> {
  try {
    const { data, error } = await supabase.functions.invoke('turn-credentials');
    if (!error && data?.iceServers && Array.isArray(data.iceServers)) {
      return {
        iceServers: data.iceServers as RTCIceServer[],
        turnConfigured: Boolean(data.turnConfigured),
      };
    }
  } catch {
    // Edge function not deployed yet; fall back to STUN
  }
  return { iceServers: DEFAULT_STUN_SERVERS, turnConfigured: false };
}

export function mapMediaPermissionError(err: unknown, callType: CallType): string {
  const name = err instanceof DOMException ? err.name : '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return callType === 'video'
      ? 'Camera or microphone permission was denied. Enable permissions in browser/device settings to place video calls.'
      : 'Microphone permission was denied. Enable microphone access in browser/device settings to place voice calls.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return callType === 'video'
      ? 'No camera or microphone was detected on this device.'
      : 'No microphone was detected on this device.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'Your camera or microphone is currently in use by another app.';
  }
  return err instanceof Error ? err.message : 'Unable to access microphone/camera.';
}

export async function acquireLocalMediaStream(
  callType: CallType,
  facingMode: 'user' | 'environment' = 'user'
): Promise<{ stream: MediaStream | null; error: string | null }> {
  const support = checkWebRtcSupport();
  if (!support.supported) {
    return { stream: null, error: support.reason || 'WebRTC unsupported.' };
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video:
        callType === 'video'
          ? {
              facingMode,
              width: { ideal: 1280 },
              height: { ideal: 720 },
            }
          : false,
    });
    return { stream, error: null };
  } catch (err) {
    return { stream: null, error: mapMediaPermissionError(err, callType) };
  }
}

export async function switchCameraTrack(
  pc: RTCPeerConnection | null,
  currentStream: MediaStream | null,
  nextFacingMode: 'user' | 'environment'
): Promise<{ stream: MediaStream | null; error: string | null }> {
  try {
    const newVideoStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: nextFacingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
    const newTrack = newVideoStream.getVideoTracks()[0];
    if (!newTrack) return { stream: currentStream, error: 'Unable to open camera.' };

    if (currentStream) {
      currentStream.getVideoTracks().forEach((t) => {
        t.stop();
        currentStream.removeTrack(t);
      });
      currentStream.addTrack(newTrack);
    }

    if (pc) {
      const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
      if (sender) {
        await sender.replaceTrack(newTrack);
      }
    }

    return { stream: currentStream || newVideoStream, error: null };
  } catch (err) {
    return { stream: currentStream, error: mapMediaPermissionError(err, 'video') };
  }
}

export async function measurePeerNetworkQuality(
  pc: RTCPeerConnection | null
): Promise<NetworkQuality> {
  if (!pc) return 'unknown';
  try {
    const stats = await pc.getStats();
    let rttMs: number | null = null;
    stats.forEach((report) => {
      if (
        report.type === 'candidate-pair' &&
        (report as RTCIceCandidatePairStats).state === 'succeeded' &&
        typeof (report as RTCIceCandidatePairStats).currentRoundTripTime === 'number'
      ) {
        rttMs = ((report as RTCIceCandidatePairStats).currentRoundTripTime ?? 0) * 1000;
      }
    });
    if (rttMs === null) return 'unknown';
    if (rttMs < 150) return 'good';
    if (rttMs < 350) return 'fair';
    return 'poor';
  } catch {
    return 'unknown';
  }
}

export function stopMediaStream(stream: MediaStream | null): void {
  if (!stream) return;
  stream.getTracks().forEach((track) => {
    try {
      track.stop();
    } catch {
      // Ignore already stopped tracks
    }
  });
}

export function formatCallDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
