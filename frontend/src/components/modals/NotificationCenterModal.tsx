import { useState } from 'react';
import { Bell, CheckCheck, Settings, X } from 'lucide-react';
import type { NotificationPreferences, SmartNotificationItem } from '@/types';
import { useModalA11y } from '@/hooks/useModalA11y';

interface Props {
  isOpen: boolean;
  notifications: SmartNotificationItem[];
  prefs: NotificationPreferences;
  onClose: () => void;
  onMarkRead: (ids: string[]) => void;
  onNavigateNotification: (item: SmartNotificationItem) => void;
  onUpdatePrefs: (next: NotificationPreferences) => void;
}

const PREF_ROWS: { key: keyof NotificationPreferences; label: string; desc: string }[] = [
  {
    key: 'matchesAndRequests',
    label: 'Matches & Connection Requests',
    desc: 'Mutual match alerts, incoming requests, and daily recommendations',
  },
  {
    key: 'messages',
    label: 'Direct Messages',
    desc: 'New replies from roommates or apartment hosts',
  },
  {
    key: 'savedListingUpdates',
    label: 'Saved & Compare Reminders',
    desc: 'Updates on bookmarked profiles and rooms',
  },
  {
    key: 'eventReminders',
    label: 'Event Reminders (Opt-in)',
    desc: 'Reminders only for community events you subscribed to',
  },
  {
    key: 'communityActivity',
    label: 'Community Replies & Polls',
    desc: 'Helpful responses to your housing questions',
  },
];

export function NotificationCenterModal({
  isOpen,
  notifications,
  prefs,
  onClose,
  onMarkRead,
  onNavigateNotification,
  onUpdatePrefs,
}: Props) {
  const [showPrefs, setShowPrefs] = useState(false);
  useModalA11y(isOpen, onClose);
  if (!isOpen) return null;

  const unreadIds = notifications.filter((n) => !n.isRead).map((n) => n.id);

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[120] bg-[#222222]/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
    >
      <div className="w-full max-w-md bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl max-h-[88vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#FF385C]" />
            <h2 className="text-base font-extrabold text-[#222222]">
              Smart Notification Center
            </h2>
            {unreadIds.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[#FB7185] text-white text-[10px] font-extrabold">
                {unreadIds.length}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowPrefs((v) => !v)}
              aria-label="Notification preferences"
              className={`p-2 rounded-xl text-xs font-bold flex items-center gap-1 transition ${
                showPrefs
                  ? 'bg-[#FFF1F3] text-[#FF385C]'
                  : 'bg-[#F8FAFC] text-[#6A6A6A] hover:bg-[#E2E8F0]/50'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Close notifications"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-[#F7F7F7] text-[#222222] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto space-y-3 flex-1">
          {showPrefs ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#6A6A6A]">
                  Delivery Channels (Email, Push &amp; In-App)
                </p>
                <button
                  type="button"
                  onClick={() => setShowPrefs(false)}
                  className="text-xs font-bold text-[#FF385C] hover:underline"
                >
                  Back to inbox
                </button>
              </div>

              <div className="p-3 rounded-2xl bg-[#FFF1F3]/75 space-y-2.5 text-xs">
                {[
                  {
                    key: 'inAppEnabled' as const,
                    label: 'In-App Notification Center',
                    desc: 'Live unread counters inside LivSync',
                    val: prefs.inAppEnabled !== false,
                  },
                  {
                    key: 'emailEnabled' as const,
                    label: 'Email Digests (Opt-in)',
                    desc: 'Requires backend email provider (SMTP/Resend) when live',
                    val: Boolean(prefs.emailEnabled),
                  },
                  {
                    key: 'pushEnabled' as const,
                    label: 'Push Alerts (Opt-in)',
                    desc:
                      typeof window !== 'undefined' && 'Notification' in window
                        ? `Browser permission: ${Notification.permission}`
                        : 'Browser push alerts unsupported in this environment',
                    val: Boolean(prefs.pushEnabled),
                  },
                ].map((ch) => (
                  <div key={ch.key} className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-[#222222]">{ch.label}</p>
                      <p className="text-[11px] text-[#6A6A6A]">{ch.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (
                          ch.key === 'pushEnabled' &&
                          !ch.val &&
                          typeof window !== 'undefined' &&
                          'Notification' in window &&
                          Notification.permission === 'default'
                        ) {
                          try {
                            const result = await Notification.requestPermission();
                            onUpdatePrefs({ ...prefs, pushEnabled: result === 'granted' });
                            return;
                          } catch {
                            onUpdatePrefs({ ...prefs, pushEnabled: false });
                            return;
                          }
                        }
                        onUpdatePrefs({ ...prefs, [ch.key]: !ch.val });
                      }}
                      className={`w-10 h-5 rounded-full transition-colors relative shrink-0 ${
                        ch.val ? 'bg-[#FF385C]' : 'bg-[#D6D3CB]'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-0.5 ${
                          ch.val ? 'translate-x-5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>
                ))}

                <div className="pt-2 border-t border-[#FFD6DE]/60 flex items-center justify-between">
                  <span className="font-bold text-rose-700">Unsubscribe from all optional alerts</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdatePrefs({ ...prefs, unsubscribedAll: !prefs.unsubscribedAll })
                    }
                    className={`w-10 h-5 rounded-full transition-colors relative shrink-0 ${
                      prefs.unsubscribedAll ? 'bg-rose-600' : 'bg-[#D6D3CB]'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-0.5 ${
                        prefs.unsubscribedAll ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              </div>

              <p className="text-xs font-extrabold uppercase tracking-wider text-[#6A6A6A] pt-1">
                Activity Categories
              </p>
              {PREF_ROWS.map((row) => {
                const enabled = prefs[row.key];
                return (
                  <div
                    key={row.key}
                    className="p-3 rounded-2xl bg-[#F7F7F7] flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#222222]">{row.label}</p>
                      <p className="text-[11px] text-[#6A6A6A]">{row.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onUpdatePrefs({ ...prefs, [row.key]: !enabled })}
                      className={`w-10 h-5 rounded-full transition-colors relative shrink-0 ${
                        enabled ? 'bg-[#FF385C]' : 'bg-[#D6D3CB]'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-0.5 ${
                          enabled ? 'translate-x-5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <>
              {unreadIds.length > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => onMarkRead(unreadIds)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#FF385C] hover:underline"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Mark all read</span>
                  </button>
                </div>
              )}

              {notifications.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <Bell className="w-8 h-8 text-[#CBD5E1] mx-auto" />
                  <p className="text-sm font-bold text-[#222222]">All caught up</p>
                  <p className="text-xs text-[#6A6A6A]">
                    Relevant matches, messages, and opted-in event reminders appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        if (!n.isRead) onMarkRead([n.id]);
                        onNavigateNotification(n);
                        onClose();
                      }}
                      className={`w-full text-left p-3.5 rounded-2xl border transition ${
                        n.isRead
                          ? 'bg-[#F8FAFC] border-[#E2E8F0]'
                          : 'bg-[#FFF1F3]/60 border-[#FF385C]/25 hover:bg-[#FFF1F3]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-extrabold text-[#222222]">{n.title}</p>
                        {!n.isRead && (
                          <span className="w-2 h-2 rounded-full bg-[#FF385C] shrink-0 mt-1" />
                        )}
                      </div>
                      <p className="text-[11px] text-[#6A6A6A] mt-1 leading-relaxed">{n.subtitle}</p>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
