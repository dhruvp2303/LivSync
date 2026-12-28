import { useEffect, useRef, useState } from 'react';
import {
  Phone,
  PhoneOff,
  Video,
  VideoOff,
  Mic,
  MicOff,
  RefreshCw,
  Maximize2,
  Minimize2,
  Volume2,
  ShieldCheck,
  Wifi,
  X,
} from 'lucide-react';
import type { UserProfile } from '@/types';
import { Avatar } from '@/components/ui/Avatar';
import { supabase } from '@/lib/supabase';
import { useModalA11y } from '@/hooks/useModalA11y';
import {
  acquireLocalMediaStream,
  checkWebRtcSupport,
  fetchIceServers,
  formatCallDuration,
  isTerminalCallStatus,
  measurePeerNetworkQuality,
  stopMediaStream,
  switchCameraTrack,
  type CallStatus,
  type CallType,
  type NetworkQuality,
} from '@/utils/webrtcCallEngine';
import {
  fetchCallSignalsFromDb,
  sendCallSignalInDb,
  transitionCallSessionInDb,
} from '@/services/liveDataService';

export interface ActiveCallContext {
  callId: string;
  direction: 'outgoing' | 'incoming';
  callType: CallType;
  peer: UserProfile;
  initialStatus: CallStatus;
}

interface Props {
  call: ActiveCallContext | null;
  currentUserId: string;
  isDemo: boolean;
  onClose: () => void;
}

export function CallModal({ call, currentUserId, isDemo, onClose }: Props) {
  useModalA11y(Boolean(call), onClose);
  const [status, setStatus] = useState<CallStatus>(call?.initialStatus || 'initiating');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [muted, setMuted] = useState(false);
  const [videoEnabled, setVideoEnabled] = useState(call?.callType === 'video');
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [networkQuality, setNetworkQuality] = useState<NetworkQuality>('unknown');
  const [turnActive, setTurnActive] = useState<boolean>(false);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [audioOutputs, setAudioOutputs] = useState<MediaDeviceInfo[]>([]);
  const [selectedOutputId, setSelectedOutputId] = useState<string>('');

  const containerRef = useRef<HTMLDivElement>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const processedSignalIdsRef = useRef<Set<string>>(new Set());
  const pendingIceCandidatesRef = useRef<RTCIceCandidateInit[]>([]);

  useEffect(() => {
    if (!call) return;
    setStatus(call.initialStatus);
    setErrorMsg('');
    setMuted(false);
    setVideoEnabled(call.callType === 'video');
    setDurationSeconds(0);
    setNetworkQuality('unknown');
    processedSignalIdsRef.current.clear();
    pendingIceCandidatesRef.current = [];
  }, [call]);

  // Duration timer strictly while connected
  useEffect(() => {
    if (status !== 'connected') return;
    const interval = window.setInterval(() => {
      setDurationSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [status]);

  // Network quality monitor while connected
  useEffect(() => {
    if (status !== 'connected') return;
    const interval = window.setInterval(async () => {
      const q = await measurePeerNetworkQuality(pcRef.current);
      setNetworkQuality(q);
    }, 3000);
    return () => window.clearInterval(interval);
  }, [status]);

  // 45-second unanswered ring timeout for outgoing calls
  useEffect(() => {
    if (!call || call.direction !== 'outgoing' || status !== 'ringing') return;
    const timer = window.setTimeout(async () => {
      await transitionCallSessionInDb(call.callId, 'unanswered', 'No answer after 45s');
      setStatus('unanswered');
      setErrorMsg('No answer.');
    }, 45_000);
    return () => window.clearTimeout(timer);
  }, [call, status]);

  const cleanupPeerAndMedia = () => {
    if (pcRef.current) {
      try {
        pcRef.current.close();
      } catch {
        // Ignore close errors
      }
      pcRef.current = null;
    }
    stopMediaStream(localStreamRef.current);
    localStreamRef.current = null;
    remoteStreamRef.current = null;
  };

  useEffect(() => {
    return () => {
      cleanupPeerAndMedia();
    };
  }, []);

  const setupPeerConnection = async (callCtx: ActiveCallContext, createOffer: boolean) => {
    const support = checkWebRtcSupport();
    if (!support.supported) {
      setErrorMsg(support.reason || 'WebRTC is unsupported on this device.');
      await transitionCallSessionInDb(callCtx.callId, 'failed', support.reason);
      setStatus('failed');
      return;
    }

    const { stream, error: mediaErr } = await acquireLocalMediaStream(callCtx.callType, facingMode);
    if (mediaErr || !stream) {
      setErrorMsg(mediaErr || 'Permission denied.');
      await transitionCallSessionInDb(callCtx.callId, 'failed', mediaErr || 'Permission denied');
      setStatus('failed');
      return;
    }

    localStreamRef.current = stream;
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = stream;
    }

    // Enumerate speaker outputs where supported
    if (navigator.mediaDevices?.enumerateDevices) {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        setAudioOutputs(devices.filter((d) => d.kind === 'audiooutput'));
      } catch {
        // Ignore enumeration failure
      }
    }

    const { iceServers, turnConfigured } = await fetchIceServers();
    setTurnActive(turnConfigured);

    const pc = new RTCPeerConnection({ iceServers });
    pcRef.current = pc;

    const remoteStream = new MediaStream();
    remoteStreamRef.current = remoteStream;

    stream.getTracks().forEach((track) => pc.addTrack(track, stream));

    pc.ontrack = (event) => {
      event.streams[0]?.getTracks().forEach((t) => remoteStream.addTrack(t));
      if (!event.streams[0] && event.track) {
        remoteStream.addTrack(event.track);
      }
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStream;
      }
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = remoteStream;
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        void sendCallSignalInDb(
          callCtx.callId,
          currentUserId,
          'ice-candidate',
          event.candidate.toJSON() as Record<string, unknown>
        );
      }
    };

    pc.oniceconnectionstatechange = async () => {
      const iceState = pc.iceConnectionState;
      if (iceState === 'connected' || iceState === 'completed') {
        setStatus('connected');
        await transitionCallSessionInDb(callCtx.callId, 'connected');
      } else if (iceState === 'disconnected') {
        try {
          pc.restartIce();
        } catch {
          // Ignore if unsupported
        }
      } else if (iceState === 'failed') {
        setErrorMsg(
          turnConfigured
            ? 'Network connection failed. Please check your internet and try again.'
            : 'Peer-to-peer connection failed across restrictive NAT/firewall (TURN server not configured).'
        );
        await transitionCallSessionInDb(callCtx.callId, 'failed', 'ICE failed');
        setStatus('failed');
      }
    };

    if (createOffer) {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await sendCallSignalInDb(callCtx.callId, currentUserId, 'offer', {
        type: offer.type,
        sdp: offer.sdp,
      });
    } else {
      // Process any existing signals (e.g. caller's offer sent before callee accepted)
      const existingSignals = await fetchCallSignalsFromDb(callCtx.callId);
      for (const sig of existingSignals) {
        if (sig.senderId !== currentUserId) {
          await handleIncomingSignal(sig.id, sig.signalType, sig.payload, callCtx);
        }
      }
    }
  };

  const handleIncomingSignal = async (
    signalId: string,
    signalType: string,
    payload: Record<string, unknown>,
    callCtx: ActiveCallContext
  ) => {
    if (processedSignalIdsRef.current.has(signalId)) return;
    processedSignalIdsRef.current.add(signalId);

    const pc = pcRef.current;
    if (!pc) return;

    try {
      if (signalType === 'offer') {
        await pc.setRemoteDescription(
          new RTCSessionDescription(payload as unknown as RTCSessionDescriptionInit)
        );
        for (const cand of pendingIceCandidatesRef.current) {
          await pc.addIceCandidate(new RTCIceCandidate(cand));
        }
        pendingIceCandidatesRef.current = [];

        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await sendCallSignalInDb(callCtx.callId, currentUserId, 'answer', {
          type: answer.type,
          sdp: answer.sdp,
        });
        setStatus('connecting');
      } else if (signalType === 'answer') {
        if (!pc.currentRemoteDescription) {
          await pc.setRemoteDescription(
            new RTCSessionDescription(payload as unknown as RTCSessionDescriptionInit)
          );
          for (const cand of pendingIceCandidatesRef.current) {
            await pc.addIceCandidate(new RTCIceCandidate(cand));
          }
          pendingIceCandidatesRef.current = [];
        }
      } else if (signalType === 'ice-candidate') {
        const candInit = payload as unknown as RTCIceCandidateInit;
        if (pc.remoteDescription) {
          await pc.addIceCandidate(new RTCIceCandidate(candInit));
        } else {
          pendingIceCandidatesRef.current.push(candInit);
        }
      }
    } catch {
      // Ignore duplicate/stale signaling race
    }
  };

  // Start outgoing call media + peer connection and subscribe to call_sessions & call_signals
  useEffect(() => {
    if (!call || isDemo) return;

    if (call.direction === 'outgoing' && call.initialStatus === 'ringing') {
      void setupPeerConnection(call, true);
    }

    const channel = supabase
      .channel(`livsync-call-${call.callId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'call_sessions',
          filter: `id=eq.${call.callId}`,
        },
        (payload) => {
          const nextStatus = (payload.new as { status?: CallStatus })?.status;
          if (!nextStatus) return;
          setStatus(nextStatus);
          if (isTerminalCallStatus(nextStatus)) {
            cleanupPeerAndMedia();
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'call_signals',
          filter: `call_id=eq.${call.callId}`,
        },
        (payload) => {
          const row = payload.new as {
            id: string;
            sender_id: string;
            signal_type: string;
            payload: Record<string, unknown>;
          };
          if (row && row.sender_id !== currentUserId) {
            void handleIncomingSignal(row.id, row.signal_type, row.payload, call);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [call?.callId, isDemo]);

  if (!call) return null;

  const handleAcceptIncoming = async () => {
    setStatus('accepted');
    await transitionCallSessionInDb(call.callId, 'accepted');
    await setupPeerConnection(call, false);
  };

  const handleDeclineOrEnd = async () => {
    const nextState: CallStatus =
      call.direction === 'incoming' && status === 'ringing'
        ? 'declined'
        : call.direction === 'outgoing' && (status === 'initiating' || status === 'ringing')
        ? 'cancelled'
        : 'ended';
    cleanupPeerAndMedia();
    if (!isDemo) {
      await transitionCallSessionInDb(call.callId, nextState);
    }
    onClose();
  };

  const handleToggleMute = () => {
    const next = !muted;
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !next;
    });
    setMuted(next);
  };

  const handleToggleVideo = () => {
    const next = !videoEnabled;
    localStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
    setVideoEnabled(next);
  };

  const handleSwitchCamera = async () => {
    const nextMode = facingMode === 'user' ? 'environment' : 'user';
    const { error } = await switchCameraTrack(pcRef.current, localStreamRef.current, nextMode);
    if (error) setErrorMsg(error);
    else setFacingMode(nextMode);
  };

  const handleSpeakerChange = async (deviceId: string) => {
    setSelectedOutputId(deviceId);
    const el = (remoteVideoRef.current || remoteAudioRef.current) as
      | (HTMLMediaElement & { setSinkId?: (id: string) => Promise<void> })
      | null;
    if (el?.setSinkId) {
      try {
        await el.setSinkId(deviceId);
      } catch {
        setErrorMsg('Speaker routing is controlled by your OS on this device.');
      }
    }
  };

  const handleToggleFullscreen = async () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      await containerRef.current.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const statusLabel =
    status === 'ringing'
      ? call.direction === 'incoming'
        ? `Incoming ${call.callType} call...`
        : 'Ringing...'
      : status === 'accepted' || status === 'connecting'
      ? 'Connecting encrypted media...'
      : status === 'connected'
      ? formatCallDuration(durationSeconds)
      : status.toUpperCase();

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 bg-[#0F172A]/95 backdrop-blur-md text-white flex flex-col justify-between p-5 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={`${call.callType} call with ${call.peer.displayName}`}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>WebRTC DTLS-SRTP Encrypted</span>
          {turnActive && <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px]">TURN</span>}
          {status === 'connected' && networkQuality !== 'unknown' && (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                networkQuality === 'good'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : networkQuality === 'fair'
                  ? 'bg-amber-500/20 text-amber-300'
                  : 'bg-rose-500/20 text-rose-300'
              }`}
            >
              <Wifi className="w-3 h-3" />
              {networkQuality}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {call.callType === 'video' && (
            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 transition"
              aria-label="Toggle fullscreen"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          )}
          {isTerminalCallStatus(status) && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 transition"
              aria-label="Close call screen"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Media Area */}
      <div className="flex-1 flex flex-col items-center justify-center relative my-4">
        {isDemo ? (
          <div className="max-w-sm text-center space-y-3 bg-slate-900/90 border border-slate-700 rounded-2xl p-6">
            <Avatar
              src={call.peer.avatarUrl || undefined}
              name={call.peer.displayName}
              size="lg"
              className="mx-auto rounded-full"
            />
            <h2 className="text-lg font-bold">{call.peer.displayName}</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Live WebRTC voice &amp; video calling requires signing in with a real account so
              signaling and microphone/camera permissions can connect two real devices.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#FF385C] text-xs font-bold"
            >
              Close
            </button>
          </div>
        ) : call.callType === 'video' ? (
          <div className="relative w-full max-w-3xl aspect-video rounded-3xl overflow-hidden bg-slate-900 border border-slate-800 flex items-center justify-center">
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />
            {status !== 'connected' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/80 gap-3">
                <Avatar
                  src={call.peer.avatarUrl || undefined}
                  name={call.peer.displayName}
                  size="lg"
                  className="rounded-full"
                />
                <h2 className="text-lg font-bold">{call.peer.displayName}</h2>
                <p className="text-xs text-slate-300">{statusLabel}</p>
              </div>
            )}
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className="absolute bottom-3 right-3 w-28 sm:w-40 aspect-video rounded-2xl object-cover border-2 border-white/25 bg-black shadow-lg"
            />
          </div>
        ) : (
          <div className="flex flex-col items-center text-center space-y-4">
            <audio ref={remoteAudioRef} autoPlay />
            <div className="relative">
              <Avatar
                src={call.peer.avatarUrl || undefined}
                name={call.peer.displayName}
                size="lg"
                className="w-24 h-24 rounded-full ring-4 ring-emerald-500/30"
              />
            </div>
            <div>
              <h2 className="text-xl font-extrabold">{call.peer.displayName}</h2>
              <p className="text-sm text-slate-300 mt-1">{statusLabel}</p>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="mt-4 max-w-md px-4 py-2.5 rounded-xl bg-rose-500/20 border border-rose-400/40 text-xs text-rose-200 text-center">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Controls */}
      {!isDemo && (
        <div className="flex flex-col items-center gap-4">
          {audioOutputs.length > 1 && status === 'connected' && (
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <Volume2 className="w-3.5 h-3.5" />
              <select
                value={selectedOutputId}
                onChange={(e) => handleSpeakerChange(e.target.value)}
                className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs"
                aria-label="Speaker output"
              >
                {audioOutputs.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label || 'Speaker'}
                  </option>
                ))}
              </select>
            </div>
          )}

          {call.direction === 'incoming' && status === 'ringing' ? (
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={handleDeclineOrEnd}
                className="w-14 h-14 rounded-full bg-rose-600 hover:bg-rose-700 flex items-center justify-center shadow-lg transition"
                aria-label="Decline call"
              >
                <PhoneOff className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={handleAcceptIncoming}
                className="w-14 h-14 rounded-full bg-emerald-500 hover:bg-emerald-600 flex items-center justify-center shadow-lg transition"
                aria-label="Accept call"
              >
                <Phone className="w-6 h-6" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={handleToggleMute}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition ${
                  muted ? 'bg-rose-500 text-white' : 'bg-slate-800 hover:bg-slate-700 text-white'
                }`}
                aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
              >
                {muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              {call.callType === 'video' && (
                <>
                  <button
                    type="button"
                    onClick={handleToggleVideo}
                    className={`w-12 h-12 rounded-full flex items-center justify-center transition ${
                      !videoEnabled
                        ? 'bg-rose-500 text-white'
                        : 'bg-slate-800 hover:bg-slate-700 text-white'
                    }`}
                    aria-label={videoEnabled ? 'Disable camera' : 'Enable camera'}
                  >
                    {videoEnabled ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
                  </button>
                  <button
                    type="button"
                    onClick={handleSwitchCamera}
                    className="w-12 h-12 rounded-full bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center transition"
                    aria-label="Switch camera"
                  >
                    <RefreshCw className="w-5 h-5" />
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={handleDeclineOrEnd}
                className="w-14 h-12 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-lg transition"
                aria-label="End call"
              >
                <PhoneOff className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
