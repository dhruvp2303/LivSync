import { Capacitor } from '@capacitor/core';

export type DevicePermissionKind =
  | 'camera'
  | 'microphone'
  | 'notifications'
  | 'location'
  | 'photos'
  | 'contacts';

export type DevicePermissionState = 'granted' | 'prompt' | 'denied' | 'unsupported';

export interface PermissionCheckResult {
  kind: DevicePermissionKind;
  state: DevicePermissionState;
  rationale: string;
  recoveryHint?: string;
  fallbackAvailable: boolean;
}

const RATIONALES: Record<DevicePermissionKind, string> = {
  camera:
    'Camera access is used only when you start or answer a video call or flat tour. We never record silently.',
  microphone:
    'Microphone access is used only when you start or answer a voice/video call or record an audio clip.',
  notifications:
    'Notification permission lets LivSync alert you to new encrypted messages, incoming calls, missed calls, and visit reminders.',
  location:
    'Approximate location is requested only when you tap Detect my location to suggest your city. You can always pick your city manually.',
  photos:
    'Photo & file access uses your device system picker only when you tap to attach an image, audio, or video.',
  contacts:
    'Contacts are never accessed or uploaded automatically. Only the specific contact you select is used locally.',
};

export function getPermissionRationale(kind: DevicePermissionKind): string {
  return RATIONALES[kind];
}

export function getDeniedRecoveryHint(kind: DevicePermissionKind): string {
  const platform = Capacitor.getPlatform();
  if (platform === 'android') {
    return `Permission for ${kind} was denied. Open Android Settings -> Apps -> LivSync -> Permissions to enable it, or continue using the fallback option.`;
  }
  if (platform === 'ios') {
    return `Permission for ${kind} was denied. Open iOS Settings -> LivSync to enable it, or continue using the fallback option.`;
  }
  return `Permission for ${kind} is blocked in your browser. Click the site lock/settings icon in the address bar to allow it, or use the manual fallback.`;
}

export async function checkDevicePermission(
  kind: DevicePermissionKind
): Promise<PermissionCheckResult> {
  const rationale = getPermissionRationale(kind);

  if (kind === 'photos') {
    return {
      kind,
      state: 'granted',
      rationale,
      fallbackAvailable: true,
    };
  }

  if (kind === 'contacts') {
    const supported = typeof navigator !== 'undefined' && 'contacts' in navigator;
    return {
      kind,
      state: supported ? 'prompt' : 'unsupported',
      rationale,
      fallbackAvailable: true,
    };
  }

  if (kind === 'notifications') {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return { kind, state: 'unsupported', rationale, fallbackAvailable: true };
    }
    const perm = Notification.permission;
    const state: DevicePermissionState =
      perm === 'granted' ? 'granted' : perm === 'denied' ? 'denied' : 'prompt';
    return {
      kind,
      state,
      rationale,
      recoveryHint: state === 'denied' ? getDeniedRecoveryHint(kind) : undefined,
      fallbackAvailable: true,
    };
  }

  if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
    try {
      const queryName =
        kind === 'location'
          ? 'geolocation'
          : (kind as PermissionName);
      const status = await navigator.permissions.query({ name: queryName });
      const state: DevicePermissionState =
        status.state === 'granted'
          ? 'granted'
          : status.state === 'denied'
          ? 'denied'
          : 'prompt';
      return {
        kind,
        state,
        rationale,
        recoveryHint: state === 'denied' ? getDeniedRecoveryHint(kind) : undefined,
        fallbackAvailable: true,
      };
    } catch {
      // Safari / WebView does not support querying camera/microphone via Permissions API
    }
  }

  return {
    kind,
    state: 'prompt',
    rationale,
    fallbackAvailable: true,
  };
}

/**
 * Requests a permission strictly on-demand when the user initiates the feature.
 * Never requests all permissions at startup.
 */
export async function requestDevicePermission(
  kind: DevicePermissionKind
): Promise<PermissionCheckResult> {
  const rationale = getPermissionRationale(kind);

  if (kind === 'notifications') {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return { kind, state: 'unsupported', rationale, fallbackAvailable: true };
    }
    try {
      const result = await Notification.requestPermission();
      const state: DevicePermissionState =
        result === 'granted' ? 'granted' : result === 'denied' ? 'denied' : 'prompt';
      return {
        kind,
        state,
        rationale,
        recoveryHint: state === 'denied' ? getDeniedRecoveryHint(kind) : undefined,
        fallbackAvailable: true,
      };
    } catch {
      return {
        kind,
        state: 'denied',
        rationale,
        recoveryHint: getDeniedRecoveryHint(kind),
        fallbackAvailable: true,
      };
    }
  }

  if (kind === 'camera' || kind === 'microphone') {
    if (!navigator.mediaDevices?.getUserMedia) {
      return { kind, state: 'unsupported', rationale, fallbackAvailable: true };
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia(
        kind === 'camera' ? { video: true } : { audio: true }
      );
      // Immediately release hardware tracks after permission verification
      stream.getTracks().forEach((t) => t.stop());
      return { kind, state: 'granted', rationale, fallbackAvailable: true };
    } catch (err) {
      const name = err instanceof DOMException ? err.name : '';
      const denied = name === 'NotAllowedError' || name === 'PermissionDeniedError';
      return {
        kind,
        state: denied ? 'denied' : 'unsupported',
        rationale,
        recoveryHint: denied ? getDeniedRecoveryHint(kind) : undefined,
        fallbackAvailable: true,
      };
    }
  }

  if (kind === 'location') {
    if (!navigator.geolocation) {
      return { kind, state: 'unsupported', rationale, fallbackAvailable: true };
    }
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        () => resolve({ kind, state: 'granted', rationale, fallbackAvailable: true }),
        (err) => {
          const denied = err.code === err.PERMISSION_DENIED;
          resolve({
            kind,
            state: denied ? 'denied' : 'prompt',
            rationale,
            recoveryHint: denied ? getDeniedRecoveryHint(kind) : undefined,
            fallbackAvailable: true,
          });
        },
        { timeout: 6000 }
      );
    });
  }

  return checkDevicePermission(kind);
}
