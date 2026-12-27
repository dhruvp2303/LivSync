import { Eye, ShieldCheck, Sparkles, Trash2, X } from 'lucide-react';
import type { CandidateCard } from '@/types';
import { buildRoommateComparison } from '@/utils/matchingPhase3';
import { Avatar } from '@/components/ui/Avatar';
import { useModalA11y } from '@/hooks/useModalA11y';

interface Props {
  isOpen: boolean;
  candidates: CandidateCard[];
  onClose: () => void;
  onRemoveCandidate: (id: string) => void;
  onClearAll: () => void;
  onViewProfile: (candidate: CandidateCard) => void;
}

export function CompareRoommatesModal({
  isOpen,
  candidates,
  onClose,
  onRemoveCandidate,
  onClearAll,
  onViewProfile,
}: Props) {
  useModalA11y(isOpen, onClose);
  if (!isOpen) return null;

  const comparison = buildRoommateComparison(candidates);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Compare Roommates"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[120] bg-[#222222]/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
    >
      <div className="w-full max-w-3xl bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#EBEBEB] flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#222222] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#E00B41]" />
              <span>Compare Roommates ({comparison.candidates.length}/3)</span>
            </h2>
            <p className="text-xs text-[#6A6A6A]">
              Aligned side-by-side view respecting member privacy settings
            </p>
          </div>
          <div className="flex items-center gap-2">
            {comparison.candidates.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="text-xs font-bold text-[#6A6A6A] hover:text-rose-600 px-2.5 py-1.5 rounded-lg hover:bg-rose-50 transition"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close comparison"
              className="w-8 h-8 rounded-full bg-[#F7F7F7] hover:bg-[#EBEBEB] text-[#222222] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {comparison.candidates.length < 2 ? (
          <div className="p-8 text-center space-y-2">
            <p className="text-sm font-bold text-[#222222]">
              Select at least 2 profiles to compare
            </p>
            <p className="text-xs text-[#6A6A6A] max-w-sm mx-auto">
              Tap &ldquo;+ Compare&rdquo; on up to 3 room or roommate cards in Discover, Daily Picks, or Saved to compare them side by side.
            </p>
          </div>
        ) : (
          <div className="overflow-auto flex-1">
            <table className="w-full border-collapse text-left min-w-[360px] sm:min-w-[540px]">
              <thead>
                <tr className="bg-[#F7F7F7] border-b border-[#EBEBEB]">
                  <th className="sticky left-0 z-10 bg-[#F7F7F7] px-2.5 sm:px-4 py-3 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-[#6A6A6A] w-24 sm:w-44 border-r border-[#EBEBEB]">
                    Attribute
                  </th>
                  {comparison.candidates.map((c) => {
                    const isBest = c.profile.id === comparison.bestMatchId;
                    const isVerified =
                      c.profile.verificationStatus === 'approved' ||
                      c.profile.roomInfo?.verificationStatus === 'approved';
                    return (
                      <th key={c.profile.id} className="px-2.5 sm:px-4 py-3 align-top min-w-[120px] sm:min-w-[155px]">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <Avatar
                              src={c.profile.avatarUrl || undefined}
                              name={c.profile.displayName}
                              size="sm"
                              className="w-9 h-9 rounded-full shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold text-[#222222] truncate flex items-center gap-1">
                                <span>{c.profile.displayName.split(' ')[0]}</span>
                                {isVerified && (
                                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                )}
                              </p>
                              {isBest && (
                                <span className="inline-block text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 mt-0.5">
                                  Top Compatibility
                                </span>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveCandidate(c.profile.id)}
                            aria-label={`Remove ${c.profile.displayName} from compare`}
                            className="p-1 text-[#6A6A6A] hover:text-rose-600 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onViewProfile(c);
                          }}
                          className="mt-2 w-full py-1.5 rounded-xl bg-[#FFF1F3] hover:bg-[#FFD6DE]/60 text-[#FF385C] text-[11px] font-bold flex items-center justify-center gap-1 transition"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Full Profile</span>
                        </button>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBEBEB] text-xs">
                {comparison.rows.map((row) => (
                  <tr
                    key={row.key}
                    className={
                      row.isHighlight
                        ? 'bg-[#FFF1F3]/65'
                        : row.hasDifference
                        ? 'bg-amber-50/35'
                        : 'bg-white'
                    }
                  >
                    <td className="sticky left-0 z-10 bg-white/95 backdrop-blur-xs px-2.5 sm:px-4 py-2.5 font-bold text-[#222222] border-r border-[#EBEBEB] text-[11px] sm:text-xs">
                      <div className="flex items-center justify-between gap-1">
                        <span>{row.label}</span>
                        {row.hasDifference && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#FF385C] shrink-0" title="Differs across profiles" />
                        )}
                      </div>
                    </td>
                    {row.values.map((val, idx) => (
                      <td
                        key={`${row.key}-${idx}`}
                        className="px-2.5 sm:px-4 py-2.5 text-[#222222] capitalize text-[11px] sm:text-xs"
                      >
                        {val}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
