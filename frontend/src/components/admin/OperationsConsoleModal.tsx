import { useState } from 'react';
import {
  Activity,
  BarChart2,
  Lock,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { LogoIcon } from '@/components/ui/Logo';
import { useModalA11y } from '@/hooks/useModalA11y';
import type {
  AdminAuditLogEntry,
  AggregatedPlatformAnalytics,
  FeedbackSubmissionItem,
  PlatformRole,
  SafetyReport,
} from '@/types';

interface Props {
  isOpen: boolean;
  isDemo: boolean;
  actorRole: PlatformRole;
  analytics: AggregatedPlatformAnalytics;
  reports: SafetyReport[];
  auditLogs: AdminAuditLogEntry[];
  feedbackItems: FeedbackSubmissionItem[];
  onClose: () => void;
  onUpdateReportStatus: (
    reportId: string,
    nextStatus: 'reviewing' | 'resolved' | 'open',
    reason: string
  ) => void;
  onUpdateFeedbackStatus: (
    feedbackId: string,
    status: FeedbackSubmissionItem['status'],
    response: string
  ) => void;
}

export function OperationsConsoleModal({
  isOpen,
  isDemo,
  actorRole,
  analytics,
  reports,
  auditLogs,
  feedbackItems,
  onClose,
  onUpdateReportStatus,
  onUpdateFeedbackStatus,
}: Props) {
  const [tab, setTab] = useState<'analytics' | 'moderation' | 'feedback' | 'audit'>('analytics');
  const [dateRange, setDateRange] = useState<'7d' | '30d' | 'all'>('30d');
  const [reportFilter, setReportFilter] = useState<'all' | 'open' | 'reviewing' | 'resolved'>('all');
  const [pendingAction, setPendingAction] = useState<{
    reportId: string;
    nextStatus: 'reviewing' | 'resolved';
  } | null>(null);
  const [actionReason, setActionReason] = useState('');

  useModalA11y(isOpen, onClose);
  if (!isOpen) return null;

  const canActPrivileged = isDemo || actorRole === 'admin' || actorRole === 'moderator';
  const filteredReports =
    reportFilter === 'all' ? reports : reports.filter((r) => r.status === reportFilter);

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[120] bg-[#181614]/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
    >
      <div className="w-full max-w-3xl bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-[#F1EFEA] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <LogoIcon size={38} />
            <div>
              <h2 className="text-base font-extrabold text-[#181614]">
                Admin, Moderation &amp; Analytics Console
              </h2>
              <p className="text-[11px] text-[#646561] flex items-center gap-1 mt-0.5">
                <Lock className="w-3 h-3 text-emerald-600" />
                <span>
                  {isDemo
                    ? 'Demo Sandbox Preview — Live accounts enforce admin/moderator roles via SQL user_roles RLS'
                    : `Signed in role: ${actorRole.toUpperCase()} (Server-enforced via user_roles)`}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close operations console"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F5F4F2] text-[#181614] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="px-5 pt-3 flex items-center gap-1.5 overflow-x-auto border-b border-[#F1EFEA] pb-3">
          {[
            { id: 'analytics' as const, label: 'Platform Analytics', Icon: BarChart2 },
            { id: 'moderation' as const, label: `Moderation (${reports.length})`, Icon: ShieldAlert },
            { id: 'feedback' as const, label: `Feedback (${feedbackItems.length})`, Icon: Users },
            { id: 'audit' as const, label: `Audit Logs (${auditLogs.length})`, Icon: Activity },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition ${
                tab === id
                  ? 'bg-[#FAA75B] text-[#181614] shadow-xs'
                  : 'bg-[#F5F4F2] text-[#646561] hover:bg-[#EAE8E3]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {!canActPrivileged ? (
            <div className="p-6 rounded-2xl bg-rose-50 text-center space-y-2">
              <Lock className="w-8 h-8 text-rose-600 mx-auto" />
              <h3 className="text-sm font-extrabold text-rose-900">
                Server Role Permission Required
              </h3>
              <p className="text-xs text-rose-700 max-w-md mx-auto">
                Live Admin and Moderation actions require an assigned <code>admin</code> or{' '}
                <code>moderator</code> entry in the Supabase <code>user_roles</code> table.
              </p>
            </div>
          ) : (
            <>
              {/* 1. AGGREGATED ANALYTICS DASHBOARD (Feature 60) */}
              {tab === 'analytics' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-[#646561]">
                      Aggregated Platform Metrics (No personal PII exposed)
                    </p>
                    <select
                      value={dateRange}
                      onChange={(e) => setDateRange(e.target.value as '7d' | '30d' | 'all')}
                      className="px-2.5 py-1.5 rounded-lg bg-[#FAFAFB] border border-[#EAE8E3] text-xs font-bold"
                    >
                      <option value="7d">Last 7 days</option>
                      <option value="30d">Last 30 days</option>
                      <option value="all">All time</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: 'Active Profiles', val: analytics.totalRegisteredProfiles },
                      { label: 'Completion Rate', val: `${analytics.profileCompletionRatePct}%` },
                      { label: 'Active Listings', val: analytics.activeListingsCount },
                      { label: 'Mutual Match Rate', val: `${analytics.mutualMatchRatePct}%` },
                      { label: 'Connection Requests', val: analytics.totalConnectionRequests },
                      { label: 'Community Posts', val: analytics.communityPostsCount },
                      { label: 'Upcoming Events', val: analytics.upcomingEventsCount },
                      { label: 'Private Households', val: analytics.activeHouseholdsCount },
                    ].map((card) => (
                      <div
                        key={card.label}
                        className="p-3.5 rounded-2xl bg-[#FAFAFB]"
                      >
                        <p className="text-[10px] font-bold uppercase text-[#8E8F8B]">
                          {card.label}
                        </p>
                        <p className="text-lg font-extrabold text-[#181614] mt-1">{card.val}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 2. MODERATION QUEUE (Feature 59) */}
              {tab === 'moderation' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#181614]">
                      Safety &amp; Abuse Report Queue
                    </span>
                    <select
                      value={reportFilter}
                      onChange={(e) =>
                        setReportFilter(e.target.value as 'all' | 'open' | 'reviewing' | 'resolved')
                      }
                      className="px-2.5 py-1 rounded-lg bg-[#FAFAFB] border border-[#EAE8E3] text-xs font-bold"
                    >
                      <option value="all">All Statuses</option>
                      <option value="open">Open</option>
                      <option value="reviewing">Reviewing</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  </div>

                  {pendingAction && (
                    <div className="p-3.5 rounded-2xl bg-[#FDF1E4] space-y-2 text-xs">
                      <p className="font-bold text-[#9A471A]">
                        Confirm Moderation Action ({pendingAction.nextStatus}) — Logged to Audit Trail
                      </p>
                      <input
                        type="text"
                        placeholder="Enter required reason note..."
                        value={actionReason}
                        onChange={(e) => setActionReason(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#FAD8B5] text-xs outline-none"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateReportStatus(
                              pendingAction.reportId,
                              pendingAction.nextStatus,
                              actionReason.trim() || 'Reviewed by moderation team'
                            );
                            setPendingAction(null);
                            setActionReason('');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#363E47] text-white font-bold"
                        >
                          Confirm &amp; Log
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingAction(null)}
                          className="px-3 py-1.5 rounded-lg bg-white text-[#646561] font-bold"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {filteredReports.length === 0 ? (
                    <div className="p-8 text-center text-xs text-[#646561] bg-[#FAFAFB] rounded-2xl">
                      No safety reports in this queue right now.
                    </div>
                  ) : (
                    filteredReports.map((rep) => (
                      <div
                        key={rep.id}
                        className="p-3.5 rounded-2xl bg-[#FAFAFB] space-y-2 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-bold text-[#181614]">
                              [{rep.targetType}] {rep.targetName}
                            </p>
                            <p className="text-[#646561] mt-0.5">
                              <strong>Reason:</strong> {rep.reason}
                            </p>
                            {rep.details && <p className="text-[#8E8F8B] mt-0.5">{rep.details}</p>}
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-[#FDF1E4] text-[#DD6F2E] text-[10px] font-bold uppercase">
                            {rep.status}
                          </span>
                        </div>
                        {rep.status !== 'resolved' && (
                          <div className="flex gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                setPendingAction({ reportId: rep.id, nextStatus: 'reviewing' })
                              }
                              className="px-3 py-1 rounded-lg bg-[#FDF1E4] text-[#DD6F2E] font-bold"
                            >
                              Mark Reviewing
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setPendingAction({ reportId: rep.id, nextStatus: 'resolved' })
                              }
                              className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold"
                            >
                              Resolve Case
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* 3. FEEDBACK TRIAGE (Feature 62) */}
              {tab === 'feedback' && (
                <div className="space-y-2.5">
                  {feedbackItems.length === 0 ? (
                    <div className="p-8 text-center text-xs text-[#646561] bg-[#FAFAFB] rounded-2xl">
                      No product feedback submitted yet.
                    </div>
                  ) : (
                    feedbackItems.map((fb) => (
                      <div
                        key={fb.id}
                        className="p-3.5 rounded-2xl bg-[#FAFAFB] space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#DD6F2E]">{fb.category}</span>
                          <span className="px-2 py-0.5 rounded-full bg-white text-[#181614] text-[10px] font-bold uppercase">
                            {fb.status}
                          </span>
                        </div>
                        <p className="text-[#181614]">{fb.description}</p>
                        {fb.status === 'open' && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateFeedbackStatus(
                                fb.id,
                                'planned',
                                'Added to roadmap triage queue.'
                              )
                            }
                            className="px-3 py-1 rounded-lg bg-[#FDF1E4] text-[#DD6F2E] font-bold"
                          >
                            Mark Planned
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* 4. AUDIT TRAIL (Feature 58) */}
              {tab === 'audit' && (
                <div className="space-y-2">
                  {auditLogs.length === 0 ? (
                    <div className="p-8 text-center text-xs text-[#646561] bg-[#FAFAFB] rounded-2xl">
                      No admin or moderation audit actions recorded yet.
                    </div>
                  ) : (
                    auditLogs.map((log) => (
                      <div
                        key={log.id}
                        className="p-3 rounded-xl bg-[#FAFAFB] text-xs flex items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-bold text-[#181614]">
                            {log.action} • {log.targetType} ({log.targetId.slice(0, 8)})
                          </p>
                          <p className="text-[#646561]">{log.reason}</p>
                        </div>
                        <span className="text-[10px] text-[#8E8F8B] shrink-0">
                          {new Date(log.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
