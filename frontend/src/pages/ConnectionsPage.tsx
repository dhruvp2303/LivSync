import { useState, useEffect, useRef, useMemo } from 'react';
import {
  ChevronLeft,
  Phone,
  Video,
  Send,
  Plus,
  Paperclip,
  CheckCheck,
  MessageCircle,
  UserCheck,
  Compass,
  ArrowRight,
  Check,
  X,
  MapPin,
  Clock,
  Sparkles,
  Search,
  Lock,
  ShieldAlert,
  Trash2,
  Ban,
  RefreshCw,
  KeyRound,
} from 'lucide-react';
import type { ChatMessage, ChatThread, UserConnectionRequest, UserProfile } from '@/types';
import { Avatar } from '@/components/ui/Avatar';
import {
  decryptChatAttachmentToObjectUrl,
  uploadChatAttachment,
} from '@/services/storageService';
import { generateConversationIcebreakers } from '@/utils/communityPhase4';
import {
  exportEncryptedKeyBackup,
  getOrCreateDeviceIdentity,
  importEncryptedKeyBackup,
  type EncryptedKeyBackupBundle,
} from '@/utils/e2eeCrypto';

function ChatAttachmentRenderer({ msg }: { msg: ChatMessage }) {
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(
    msg.encryptedAttachmentMeta ? null : msg.imageUrl || null
  );

  useEffect(() => {
    let active = true;
    let createdObjUrl: string | null = null;
    if (msg.imageUrl && msg.encryptedAttachmentMeta) {
      void decryptChatAttachmentToObjectUrl(msg.imageUrl, msg.encryptedAttachmentMeta).then(
        (objUrl) => {
          if (!active) {
            if (objUrl) URL.revokeObjectURL(objUrl);
            return;
          }
          createdObjUrl = objUrl;
          setResolvedUrl(objUrl);
        }
      );
    } else {
      setResolvedUrl(msg.imageUrl || null);
    }
    return () => {
      active = false;
      if (createdObjUrl) URL.revokeObjectURL(createdObjUrl);
    };
  }, [msg.imageUrl, msg.encryptedAttachmentMeta]);

  if (!msg.imageUrl) return null;
  if (!resolvedUrl) {
    return (
      <div className="rounded-xl mb-2 px-3 py-2 bg-black/10 text-[11px] font-medium">
        Decrypting private attachment...
      </div>
    );
  }

  if (msg.attachmentType === 'audio') {
    return (
      <audio controls src={resolvedUrl} className="mb-2 max-w-full h-9" preload="metadata" />
    );
  }
  if (msg.attachmentType === 'video') {
    return (
      <video
        controls
        src={resolvedUrl}
        className="rounded-xl mb-2 max-h-56 w-full object-cover bg-black"
        preload="metadata"
      />
    );
  }
  return (
    <img src={resolvedUrl} alt="Attachment" className="rounded-xl mb-2 max-h-48 object-cover" />
  );
}

interface Props {
  currentUser: UserProfile;
  threads: ChatThread[];
  requests: UserConnectionRequest[];
  initialChatProfile?: UserProfile | null;
  initialChatPrompt?: string | null;
  typingProfileIds?: string[];
  myE2eeFingerprint?: string | null;
  onClearInitialChat?: () => void;
  onClearInitialPrompt?: () => void;
  onSendMessage: (
    profileId: string,
    text: string,
    imageUrl?: string,
    attachmentOptions?: {
      attachmentType?: 'image' | 'audio' | 'video';
      attachmentMime?: string;
      attachmentSize?: number;
      encryptedAttachmentMeta?: ChatMessage['encryptedAttachmentMeta'];
    }
  ) => void | Promise<void>;
  onRetryMessage?: (profileId: string, message: ChatMessage) => void;
  onTyping?: (recipientId: string) => void;
  onMarkThreadRead?: (conversationId: string, profileId: string) => void;
  onLoadOlderMessages?: (conversationId: string, peerId: string, beforeCreatedAt: string) => Promise<void>;
  onDeleteConversation?: (conversationId: string, profileId: string) => void;
  onBlockUser?: (profile: UserProfile) => void;
  onReportUser?: (profile: UserProfile, reason: string, details: string) => void;
  onRotateE2eeKey?: () => Promise<string | null>;
  onStartCall?: (profile: UserProfile, callType: 'audio' | 'video') => void;
  onOpenChat: (profile: UserProfile) => void;
  onAcceptRequest: (requestId: string) => void;
  onDeclineOrCancelRequest: (requestId: string) => void;
  onGoToDiscover: () => void;
}

export function ConnectionsPage({
  currentUser,
  threads,
  requests,
  initialChatProfile,
  initialChatPrompt,
  typingProfileIds = [],
  myE2eeFingerprint,
  onClearInitialChat,
  onClearInitialPrompt,
  onSendMessage,
  onRetryMessage,
  onTyping,
  onMarkThreadRead,
  onLoadOlderMessages,
  onDeleteConversation,
  onBlockUser,
  onReportUser,
  onRotateE2eeKey,
  onStartCall,
  onOpenChat,
  onAcceptRequest,
  onDeclineOrCancelRequest,
  onGoToDiscover,
}: Props) {
  const [section, setSection] = useState<'messages' | 'requests'>('messages');
  const [reqTab, setReqTab] = useState<'received' | 'sent' | 'connected'>('received');
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [chatSearch, setChatSearch] = useState('');
  const [showQuickActions, setShowQuickActions] = useState(false);
  const [sending, setSending] = useState(false);
  const [callBanner, setCallBanner] = useState<'audio' | 'video' | null>(null);
  const [uploadError, setUploadError] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [showSecurityPanel, setShowSecurityPanel] = useState(false);
  const [backupPassphrase, setBackupPassphrase] = useState('');
  const [backupJson, setBackupJson] = useState('');
  const [backupStatus, setBackupStatus] = useState('');
  const [rotatingKey, setRotatingKey] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const lastTypingEmitRef = useRef(0);

  useEffect(() => {
    if (!initialChatProfile) return;
    setSection('messages');
    setActiveProfileId(initialChatProfile.id);
    if (initialChatPrompt) {
      setDraft(initialChatPrompt);
      onClearInitialPrompt?.();
    }
    onClearInitialChat?.();
  }, [initialChatProfile, initialChatPrompt, onClearInitialChat, onClearInitialPrompt]);

  const activeThread = threads.find((t) => t.profile.id === activeProfileId) || null;
  const icebreakers = useMemo(
    () => (activeThread ? generateConversationIcebreakers(currentUser, activeThread.profile) : []),
    [currentUser, activeThread]
  );

  useEffect(() => {
    if (
      activeThread?.conversationId &&
      activeThread.unreadCount &&
      activeThread.unreadCount > 0 &&
      onMarkThreadRead
    ) {
      onMarkThreadRead(activeThread.conversationId, activeThread.profile.id);
    }
  }, [activeThread?.conversationId, activeThread?.unreadCount, activeThread?.profile.id, onMarkThreadRead]);

  const receivedRequests = requests.filter(
    (r) => r.direction === 'received' && r.status === 'pending'
  );
  const sentRequests = requests.filter(
    (r) => r.direction === 'sent' && r.status === 'pending'
  );
  const connectedRequests = requests.filter((r) => r.status === 'accepted');

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (sending || !draft.trim() || !activeThread) return;
    const textToSend = draft.trim();
    setSending(true);
    setDraft('');
    setShowQuickActions(false);
    try {
      await onSendMessage(activeThread.profile.id, textToSend);
    } finally {
      setSending(false);
    }
  };

  const handleImageAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeThread) return;
    setUploadError('');
    setUploadingImage(true);
    const res = await uploadChatAttachment(file, {
      userId: currentUser.id,
      isDemo: currentUser.isDemo,
      encrypt: Boolean(!currentUser.isDemo && activeThread.e2eeEnabled),
    });
    setUploadingImage(false);
    if (res.error || !res.url) {
      setUploadError(res.error || 'Failed to upload attachment.');
    } else {
      const label =
        res.attachmentType === 'audio'
          ? 'Shared an audio clip'
          : res.attachmentType === 'video'
          ? 'Shared a video'
          : 'Shared a photo';
      await onSendMessage(activeThread.profile.id, label, res.url, {
        attachmentType: res.attachmentType,
        attachmentMime: res.attachmentMime,
        attachmentSize: res.attachmentSize,
        encryptedAttachmentMeta: res.encryptedAttachmentMeta,
      });
    }
    e.target.value = '';
  };

  // ── ACTIVE CHAT CONVERSATION VIEW ──
  if (activeThread) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col pb-20 md:pb-4">
        {/* Chat Header */}
        <div className="sticky top-14 md:top-16 z-20 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0] px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                setActiveProfileId(null);
                setCallBanner(null);
              }}
              className="p-1.5 -ml-1.5 rounded-xl text-[#222222] hover:bg-[#F7F7F7] transition"
              aria-label="Back to chats"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <Avatar
              src={activeThread.profile.avatarUrl || undefined}
              name={activeThread.profile.displayName}
              size="md"
              className="rounded-full shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-bold text-[#222222] truncate">
                  {activeThread.profile.displayName}
                </h2>
                {activeThread.e2eeEnabled && (
                  <button
                    type="button"
                    onClick={() => setShowSecurityPanel((v) => !v)}
                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-semibold"
                    title="End-to-end encrypted (ECDH P-256 + AES-256-GCM)"
                  >
                    <Lock className="w-2.5 h-2.5" />
                    <span>E2EE</span>
                  </button>
                )}
              </div>
              <p
                className={`text-[11px] font-medium ${
                  typingProfileIds.includes(activeThread.profile.id)
                    ? 'text-[#FF385C]'
                    : activeThread.online
                    ? 'text-emerald-600'
                    : 'text-[#6A6A6A]'
                }`}
              >
                {typingProfileIds.includes(activeThread.profile.id)
                  ? 'typing...'
                  : activeThread.online
                  ? 'online'
                  : activeThread.lastSeenAt
                  ? `last seen ${new Date(activeThread.lastSeenAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}`
                  : 'offline'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 text-[#6A6A6A]">
            <button
              type="button"
              onClick={() => setShowSecurityPanel((v) => !v)}
              className={`p-2 rounded-xl transition ${
                showSecurityPanel
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'hover:bg-[#F7F7F7] hover:text-[#222222]'
              }`}
              title="Encryption & safety controls"
            >
              <KeyRound className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (onStartCall) {
                  onStartCall(activeThread.profile, 'audio');
                } else {
                  setCallBanner((c) => (c === 'audio' ? null : 'audio'));
                }
              }}
              className={`p-2 rounded-xl transition ${
                callBanner === 'audio'
                  ? 'bg-[#FFF1F3] text-[#FF385C]'
                  : 'hover:bg-[#F7F7F7] hover:text-[#222222]'
              }`}
              title="Start voice call"
            >
              <Phone className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (onStartCall) {
                  onStartCall(activeThread.profile, 'video');
                } else {
                  setCallBanner((c) => (c === 'video' ? null : 'video'));
                }
              }}
              className={`p-2 rounded-xl transition ${
                callBanner === 'video'
                  ? 'bg-[#FFF1F3] text-[#FF385C]'
                  : 'hover:bg-[#F7F7F7] hover:text-[#222222]'
              }`}
              title="Start video call"
            >
              <Video className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* E2EE Verification, Key Backup, Report, Block & Delete Panel */}
        {showSecurityPanel && (
          <div className="bg-white border-b border-[#E2E8F0] px-4 py-3 text-xs space-y-3 animate-fade-in">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1">
                <p className="font-bold text-[#222222] flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-emerald-600" />
                  <span>
                    {activeThread.e2eeEnabled
                      ? 'Client-Side E2EE Active (ECDH P-256 + AES-256-GCM)'
                      : 'Standard TLS Encryption (Peer has not published a device key yet)'}
                  </span>
                </p>
                {myE2eeFingerprint && (
                  <p className="text-[11px] text-[#6A6A6A] font-mono">
                    Your safety code: {myE2eeFingerprint}
                  </p>
                )}
                {activeThread.peerKeyFingerprint && (
                  <p className="text-[11px] text-[#6A6A6A] font-mono">
                    Peer safety code: {activeThread.peerKeyFingerprint}
                  </p>
                )}
                <p className="text-[10px] text-[#6A6A6A]">
                  Private keys stay on-device in IndexedDB. Independent cryptographic audit pending.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {onRotateE2eeKey && !currentUser.isDemo && (
                  <button
                    type="button"
                    disabled={rotatingKey}
                    onClick={async () => {
                      setRotatingKey(true);
                      await onRotateE2eeKey();
                      setRotatingKey(false);
                      setBackupStatus('Device key rotated and published.');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#222222] font-semibold text-[11px]"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>{rotatingKey ? 'Rotating...' : 'Rotate Key'}</span>
                  </button>
                )}
                {onReportUser && (
                  <button
                    type="button"
                    onClick={() => {
                      onReportUser(
                        activeThread.profile,
                        'Inappropriate messaging',
                        'Reported from chat conversation safety panel.'
                      );
                      setBackupStatus('Report submitted to Trust & Safety.');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold text-[11px]"
                  >
                    <ShieldAlert className="w-3 h-3" />
                    <span>Report</span>
                  </button>
                )}
                {onBlockUser && (
                  <button
                    type="button"
                    onClick={() => {
                      onBlockUser(activeThread.profile);
                      setActiveProfileId(null);
                      setShowSecurityPanel(false);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-[11px]"
                  >
                    <Ban className="w-3 h-3" />
                    <span>Block</span>
                  </button>
                )}
                {onDeleteConversation && activeThread.conversationId && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteConversation(activeThread.conversationId!, activeThread.profile.id);
                      setActiveProfileId(null);
                      setShowSecurityPanel(false);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px]"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Delete Chat</span>
                  </button>
                )}
              </div>
            </div>
            {!currentUser.isDemo && (
              <div className="pt-2 border-t border-[#F1F5F9] flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                <input
                  type="password"
                  value={backupPassphrase}
                  onChange={(e) => setBackupPassphrase(e.target.value)}
                  placeholder="Recovery passphrase (min 8 chars)"
                  className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-[11px] flex-1"
                />
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const { identity } = await getOrCreateDeviceIdentity(currentUser.id);
                      const bundle = await exportEncryptedKeyBackup(identity, backupPassphrase);
                      setBackupJson(JSON.stringify(bundle));
                      setBackupStatus('Encrypted key backup generated. Save it securely.');
                    } catch (err) {
                      setBackupStatus(err instanceof Error ? err.message : 'Backup failed.');
                    }
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-white font-semibold text-[11px]"
                >
                  Export Key Backup
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const parsed = JSON.parse(backupJson) as EncryptedKeyBackupBundle;
                      await importEncryptedKeyBackup(parsed, backupPassphrase);
                      setBackupStatus('Key backup restored to this device.');
                    } catch (err) {
                      setBackupStatus(err instanceof Error ? err.message : 'Restore failed.');
                    }
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-[#222222] font-semibold text-[11px]"
                >
                  Restore Backup
                </button>
              </div>
            )}
            {backupJson && (
              <textarea
                value={backupJson}
                onChange={(e) => setBackupJson(e.target.value)}
                rows={2}
                placeholder="Paste encrypted key backup JSON to restore"
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] font-mono text-[10px]"
              />
            )}
            {backupStatus && <p className="text-[11px] text-emerald-700 font-medium">{backupStatus}</p>}
          </div>
        )}

        {/* Call / Video Tour Bar */}
        {callBanner && (
          <div className="bg-[#FFF1F3] border-b border-[#FFD6DE]/60 px-4 py-2.5 flex items-center justify-between text-xs animate-fade-in">
            <div className="flex items-center gap-2 text-[#C81E45] font-medium">
              {callBanner === 'audio' ? (
                <Phone className="w-3.5 h-3.5 text-[#FF385C]" />
              ) : (
                <Video className="w-3.5 h-3.5 text-[#FF385C]" />
              )}
              <span>
                {callBanner === 'audio'
                  ? `Send a voice call chat request to ${activeThread.profile.displayName.split(' ')[0]}?`
                  : `Send a video flat tour chat invite to ${activeThread.profile.displayName.split(' ')[0]}?`}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onSendMessage(
                    activeThread.profile.id,
                    callBanner === 'audio'
                      ? 'Hey! Are you free for a quick 5-min voice call now?'
                      : 'Would you like to do a quick video tour of the apartment today?'
                  );
                  setCallBanner(null);
                }}
                className="px-3 py-1 rounded-lg bg-[#363E47] text-white font-bold text-[11px]"
              >
                Send Invite
              </button>
              <button
                type="button"
                onClick={() => setCallBanner(null)}
                className="text-[#6A6A6A] hover:text-[#222222]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Messages Feed */}
        <div className="flex-1 px-4 py-5 space-y-3 overflow-y-auto">
          {activeThread.hasOlderMessages &&
            activeThread.conversationId &&
            activeThread.messages[0]?.createdAt &&
            onLoadOlderMessages && (
              <div className="flex justify-center pb-2">
                <button
                  type="button"
                  disabled={loadingOlder}
                  onClick={async () => {
                    setLoadingOlder(true);
                    await onLoadOlderMessages(
                      activeThread.conversationId!,
                      activeThread.profile.id,
                      activeThread.messages[0].createdAt!
                    );
                    setLoadingOlder(false);
                  }}
                  className="px-3.5 py-1.5 rounded-full bg-white border border-[#E2E8F0] text-[11px] font-semibold text-[#6A6A6A] hover:text-[#222222]"
                >
                  {loadingOlder ? 'Loading older messages...' : 'Load older messages'}
                </button>
              </div>
            )}
          {activeThread.messages.map((msg) => {
            const isMe = msg.sender === 'me';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[78%] px-4 py-2.5 text-xs sm:text-sm leading-relaxed ${
                    isMe
                      ? 'bg-[#FF385C] text-white rounded-2xl rounded-br-sm shadow-[0_4px_14px_rgba(255,56,92,0.18)]'
                      : 'bg-white border border-[#E2E8F0] text-[#222222] rounded-2xl rounded-bl-sm shadow-[0_2px_10px_rgba(15,23,42,0.04)]'
                  }`}
                >
                  <ChatAttachmentRenderer msg={msg} />
                  <span>{msg.text}</span>
                </div>
                <div className="flex items-center gap-1 mt-1 px-1 text-[10px] text-[#6A6A6A]">
                  {msg.isEncrypted && <Lock className="w-2.5 h-2.5 text-emerald-600" />}
                  <span>{msg.time}</span>
                  {isMe && msg.status === 'sending' && <Clock className="w-3 h-3 text-[#6A6A6A]" />}
                  {isMe && msg.status === 'sent' && <Check className="w-3 h-3 text-[#6A6A6A]" />}
                  {isMe && msg.status === 'delivered' && (
                    <CheckCheck className="w-3 h-3 text-[#6A6A6A]" />
                  )}
                  {isMe && (msg.status === 'read' || (!msg.status && currentUser.isDemo)) && (
                    <CheckCheck className="w-3 h-3 text-[#FF385C]" />
                  )}
                  {isMe && msg.status === 'failed' && onRetryMessage && (
                    <button
                      type="button"
                      onClick={() => onRetryMessage(activeThread.profile.id, msg)}
                      className="text-rose-600 font-semibold hover:underline"
                    >
                      Failed · Retry
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Conversation Icebreakers (Feature 47) */}
        {(showQuickActions || activeThread.messages.length === 0) && icebreakers.length > 0 && (
          <div className="px-3 py-2.5 bg-white border-t border-[#EBEBEB] space-y-1.5 animate-fade-in">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#FF385C] flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              <span>Conversation Icebreakers (tap to edit or send)</span>
            </p>
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-1.5">
              {icebreakers.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => {
                    setDraft(starter);
                    setShowQuickActions(false);
                  }}
                  className="text-left px-3 py-1.5 rounded-xl bg-[#FFF1F3] hover:bg-[#FFD6DE]/65 text-[#C81E45] text-[11px] font-medium transition"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        )}

        {uploadError && (
          <div className="px-4 py-2 bg-rose-50 border-t border-rose-200 text-xs text-rose-700 font-medium flex items-center justify-between">
            <span>{uploadError}</span>
            <button type="button" onClick={() => setUploadError('')}>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Bottom Composer */}
        <form
          onSubmit={handleSend}
          className="sticky bottom-16 md:bottom-0 bg-white border-t border-[#EBEBEB] px-3 py-2.5 flex items-center gap-2"
        >
          <input
            ref={imageInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,audio/*,video/mp4,video/webm"
            onChange={handleImageAttach}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => setShowQuickActions((v) => !v)}
            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition ${
              showQuickActions
                ? 'bg-[#FF385C] text-white'
                : 'bg-[#FFF1F3] text-[#FF385C] hover:bg-[#FFD6DE]'
            }`}
            aria-label="Quick replies"
            title="Quick replies"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={uploadingImage}
            onClick={() => imageInputRef.current?.click()}
            className="w-9 h-9 rounded-full text-[#6A6A6A] hover:text-[#222222] disabled:opacity-40 flex items-center justify-center shrink-0 transition"
            aria-label="Attach photo, audio, or video"
            title={uploadingImage ? 'Uploading...' : 'Attach photo, audio, or video'}
          >
            <Paperclip className="w-4 h-4" />
          </button>
          <input
            type="text"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              const nowMs = Date.now();
              if (onTyping && activeThread && nowMs - lastTypingEmitRef.current > 2000) {
                lastTypingEmitRef.current = nowMs;
                onTyping(activeThread.profile.id);
              }
            }}
            placeholder="Write a message"
            className="flex-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-full px-4 py-2 text-xs sm:text-sm text-[#222222] placeholder:text-[#6A6A6A] outline-none focus:border-[#FF385C] focus:bg-white"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="w-9 h-9 rounded-full bg-[#FF385C] hover:bg-[#E00B41] disabled:opacity-40 text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(255,56,92,0.28)] transition"
            aria-label="Send"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    );
  }

  const displayedRequests =
    reqTab === 'received'
      ? receivedRequests
      : reqTab === 'sent'
      ? sentRequests
      : connectedRequests;

  // ── INBOX & CONNECTION REQUESTS LIST ──
  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24 text-[#222222]">
      <div className="px-4 sm:px-6 pt-6 pb-3 max-w-5xl mx-auto">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#222222] tracking-tight">
            Messages &amp; Matches
          </h1>
          <p className="text-[#6A6A6A] text-xs mt-0.5">
            Chat with compatible roommates and manage your match requests
          </p>
        </div>

        {/* Top Segmented Control */}
        <div className="mt-4 grid grid-cols-2 gap-1.5 p-1 bg-white border border-[#E2E8F0] rounded-2xl w-full sm:max-w-xs">
          <button
            onClick={() => setSection('messages')}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition ${
              section === 'messages'
                ? 'bg-[#FF385C] text-white shadow-xs'
                : 'text-[#6A6A6A] hover:text-[#222222]'
            }`}
          >
            Chats ({threads.length})
          </button>
          <button
            onClick={() => setSection('requests')}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition ${
              section === 'requests'
                ? 'bg-[#FF385C] text-white shadow-xs'
                : 'text-[#6A6A6A] hover:text-[#222222]'
            }`}
          >
            Requests ({receivedRequests.length + sentRequests.length})
          </button>
        </div>
      </div>

      {section === 'messages' ? (
        threads.length > 0 ? (
          <div className="px-4 sm:px-6 space-y-3 mt-2 max-w-5xl mx-auto">
            <div className="relative">
              <Search className="w-4 h-4 text-[#FF385C] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search conversations by name or message..."
                value={chatSearch}
                onChange={(e) => setChatSearch(e.target.value)}
                className="w-full pl-10 pr-8 py-3 rounded-2xl bg-white border border-[#E2E8F0] text-xs text-[#222222] placeholder:text-[#6A6A6A] outline-none focus:border-[#FF385C] focus:ring-2 focus:ring-[#FFF1F3]"
              />
              {chatSearch && (
                <button
                  type="button"
                  onClick={() => setChatSearch('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6A6A6A] hover:text-[#222222]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {(() => {
              const q = chatSearch.trim().toLowerCase();
              const filteredThreads = !q
                ? threads
                : threads.filter((t) => {
                    const last = t.messages[t.messages.length - 1]?.text || '';
                    return (
                      t.profile.displayName.toLowerCase().includes(q) ||
                      t.profile.city.toLowerCase().includes(q) ||
                      last.toLowerCase().includes(q)
                    );
                  });

              if (filteredThreads.length === 0) {
                return (
                  <div className="p-8 rounded-[24px] bg-white shadow-[0_10px_28px_rgba(24,22,20,0.05)] text-center text-xs text-[#6A6A6A]">
                    No conversations match &ldquo;{chatSearch}&rdquo;.
                  </div>
                );
              }

              return filteredThreads.map((thread) => {
                const lastMsg = thread.messages[thread.messages.length - 1];
                return (
                  <button
                    key={thread.profile.id}
                    type="button"
                    onClick={() => setActiveProfileId(thread.profile.id)}
                    className="w-full text-left bg-white rounded-[22px] p-3.5 shadow-[0_8px_24px_rgba(24,22,20,0.04)] hover:shadow-[0_12px_28px_rgba(24,22,20,0.08)] flex items-center gap-3.5 transition"
                  >
                    <div className="relative shrink-0">
                      <Avatar
                        src={thread.profile.avatarUrl || undefined}
                        name={thread.profile.displayName}
                        size="lg"
                        className="rounded-full"
                      />
                      {thread.online && (
                        <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#222222] truncate">
                          {thread.profile.displayName}
                        </h3>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {thread.unreadCount && thread.unreadCount > 0 ? (
                            <span className="px-1.5 py-0.5 rounded-full bg-[#FF385C] text-white text-[10px] font-bold">
                              {thread.unreadCount}
                            </span>
                          ) : null}
                          <span className="text-[10px] text-[#6A6A6A]">{lastMsg?.time}</span>
                        </div>
                      </div>
                      <p className="text-xs text-[#6A6A6A] truncate mt-0.5">
                        {typingProfileIds.includes(thread.profile.id) ? 'typing...' : lastMsg?.text}
                      </p>
                    </div>
                  </button>
                );
              });
            })()}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center px-6 py-20 max-w-md mx-auto text-center">
            <div className="w-16 h-16 rounded-2xl bg-[#FFF1F3] flex items-center justify-center mb-5 text-[#E00B41]">
              <MessageCircle className="w-7 h-7" />
            </div>
            <h2 className="text-[#222222] font-bold text-lg">No conversations yet</h2>
            <p className="text-[#6A6A6A] text-sm mt-2 leading-relaxed">
              Open any room or roommate profile on Discover and tap Message to start chatting.
            </p>
            <button
              onClick={onGoToDiscover}
              className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#FF385C] hover:bg-[#E00B41] text-white font-bold text-sm shadow-[0_8px_20px_rgba(250,167,91,0.35)] transition-all"
            >
              <Compass className="w-4 h-4" />
              <span>Explore Discover</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )
      ) : (
        <div className="px-4 sm:px-6 mt-2 space-y-3.5">
          {/* Request Sub-tabs */}
          <div className="flex gap-2">
            {[
              { id: 'received' as const, label: `Received (${receivedRequests.length})` },
              { id: 'sent' as const, label: `Sent (${sentRequests.length})` },
              { id: 'connected' as const, label: `Connected (${connectedRequests.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setReqTab(t.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                  reqTab === t.id
                    ? 'bg-[#363E47] text-white shadow-xs'
                    : 'bg-white text-[#6A6A6A] shadow-[0_4px_12px_rgba(24,22,20,0.04)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {displayedRequests.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 max-w-md mx-auto text-center bg-white rounded-[24px] shadow-[0_10px_28px_rgba(24,22,20,0.05)]">
              <div className="w-14 h-14 rounded-2xl bg-[#FFF1F3] flex items-center justify-center mb-4 text-[#E00B41]">
                <UserCheck className="w-6 h-6" />
              </div>
              <h2 className="text-[#222222] font-bold text-base">
                No {reqTab} requests
              </h2>
              <p className="text-[#6A6A6A] text-xs mt-1.5 leading-relaxed">
                Send a connect or visit request on any profile to coordinate moving in together.
              </p>
              <button
                onClick={onGoToDiscover}
                className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF385C] hover:bg-[#E00B41] text-white font-bold text-xs shadow-[0_6px_16px_rgba(250,167,91,0.3)] transition-all"
              >
                <Compass className="w-4 h-4" />
                <span>Explore Discover</span>
              </button>
            </div>
          ) : (
            displayedRequests.map((req) => (
              <div
                key={req.id}
                className="bg-white rounded-[24px] p-4 shadow-[0_10px_28px_rgba(24,22,20,0.05)] space-y-3"
              >
                <div className="flex items-start gap-3">
                  <Avatar
                    src={req.profile.avatarUrl || undefined}
                    name={req.profile.displayName}
                    size="lg"
                    className="rounded-xl shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#222222] truncate">
                        {req.profile.displayName}, {req.profile.age}
                      </h3>
                      <span className="text-[10px] text-[#6A6A6A] flex items-center gap-1 shrink-0">
                        <Clock className="w-3 h-3" />
                        {req.status === 'accepted' ? 'Connected' : 'Pending'}
                      </span>
                    </div>
                    <p className="text-xs text-[#6A6A6A] flex items-center gap-1 mt-0.5 truncate">
                      <MapPin className="w-3 h-3 text-[#FF385C] shrink-0" />
                      <span>
                        {req.profile.city} • {req.profile.occupation}
                      </span>
                    </p>
                  </div>
                </div>

                <p className="text-xs text-[#6A6A6A] bg-[#F7F7F7] rounded-xl p-3 leading-relaxed">
                  &ldquo;{req.message}&rdquo;
                </p>

                <div className="flex gap-2">
                  {reqTab === 'received' && (
                    <>
                      <button
                        type="button"
                        onClick={() => onAcceptRequest(req.id)}
                        className="flex-1 py-2.5 rounded-xl bg-[#FF385C] hover:bg-[#E00B41] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-[0_6px_16px_rgba(250,167,91,0.3)] transition"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Accept &amp; Chat</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeclineOrCancelRequest(req.id)}
                        className="px-4 py-2.5 rounded-xl bg-[#F7F7F7] hover:bg-[#EBEBEB] text-[#222222] text-xs font-semibold transition"
                      >
                        Decline
                      </button>
                    </>
                  )}
                  {reqTab === 'sent' && (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenChat(req.profile)}
                        className="flex-1 py-2.5 rounded-xl bg-[#FFF1F3] text-[#FF385C] hover:bg-[#FFD6DE]/60 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Message</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeclineOrCancelRequest(req.id)}
                        className="px-4 py-2.5 rounded-xl bg-[#F7F7F7] hover:bg-rose-50 hover:text-rose-600 text-[#6A6A6A] text-xs font-semibold transition"
                      >
                        Withdraw
                      </button>
                    </>
                  )}
                  {reqTab === 'connected' && (
                    <button
                      type="button"
                      onClick={() => onOpenChat(req.profile)}
                      className="flex-1 py-2.5 rounded-xl bg-[#363E47] hover:bg-[#282E35] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Open Chat</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
