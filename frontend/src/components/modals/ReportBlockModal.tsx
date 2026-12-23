import { useState } from 'react';
import { X, Flag, ShieldAlert, Ban } from 'lucide-react';
import { useModalA11y } from '@/hooks/useModalA11y';

interface Props {
  isOpen: boolean;
  targetName: string;
  targetType: 'profile' | 'listing' | 'message';
  onClose: () => void;
  onReport: (reason: string, details: string) => void;
  onBlock: () => void;
}

const REPORT_REASONS = [
  'Suspicious / fake listing or profile',
  'Misleading rent or hidden charges',
  'Harassment or inappropriate messages',
  'Spam or commercial solicitation',
  'Safety or privacy concern',
];

export function ReportBlockModal({
  isOpen,
  targetName,
  targetType,
  onClose,
  onReport,
  onBlock,
}: Props) {
  const [mode, setMode] = useState<'choose' | 'report' | 'block'>('choose');
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState('');

  const resetAndClose = () => {
    setMode('choose');
    setDetails('');
    onClose();
  };

  useModalA11y(isOpen, resetAndClose);
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) resetAndClose();
      }}
      className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs"
    >
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl border border-slate-200 space-y-4 animate-fade-in">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            <h3 className="text-base font-extrabold text-slate-900">Trust &amp; Safety</h3>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {mode === 'choose' && (
          <div className="space-y-2.5">
            <p className="text-xs text-slate-500">
              Take safety action regarding <strong className="text-slate-800">{targetName}</strong>:
            </p>
            <button
              type="button"
              onClick={() => setMode('report')}
              className="w-full p-4 rounded-xl border border-slate-200 hover:bg-slate-50 flex items-center gap-3 text-left transition"
            >
              <Flag className="w-4 h-4 text-amber-600 shrink-0" />
              <div>
                <div className="text-xs font-bold text-slate-900">Report {targetType}</div>
                <div className="text-[11px] text-slate-500">
                  Flag suspicious activity, spam, or policy violations for review
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setMode('block')}
              className="w-full p-4 rounded-xl border border-rose-200 bg-rose-50/40 hover:bg-rose-50 flex items-center gap-3 text-left transition"
            >
              <Ban className="w-4 h-4 text-rose-600 shrink-0" />
              <div>
                <div className="text-xs font-bold text-rose-700">Block {targetName}</div>
                <div className="text-[11px] text-rose-600/80">
                  Hide their listings/profile and prevent future messages or requests
                </div>
              </div>
            </button>
          </div>
        )}

        {mode === 'report' && (
          <div className="space-y-3">
            <div>
              <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1.5">
                Reason
              </label>
              <div className="space-y-1.5">
                {REPORT_REASONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setReason(r)}
                    className={`w-full text-left px-3 py-2 rounded-xl border text-xs font-semibold transition ${
                      reason === r
                        ? 'bg-amber-50 border-amber-500 text-amber-900'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1.5">
                Additional Details
              </label>
              <textarea
                rows={2}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Share helpful context for our moderation review..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none resize-none"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMode('choose')}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  onReport(reason, details.trim());
                  resetAndClose();
                }}
                className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
              >
                Submit Report
              </button>
            </div>
          </div>
        )}

        {mode === 'block' && (
          <div className="space-y-4">
            <p className="text-xs text-slate-600 leading-relaxed">
              Blocking <strong>{targetName}</strong> will immediately hide their profile and listings from your feed and prevent any messages, requests, or visit requests between you.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMode('choose')}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onBlock();
                  resetAndClose();
                }}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                Confirm Block
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
