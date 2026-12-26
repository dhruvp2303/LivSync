import { useRef } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Heart, ShieldCheck, Sparkles, X } from 'lucide-react';
import type { CandidateCard, DailySuggestionItem } from '@/types';
import { Avatar } from '@/components/ui/Avatar';

function formatReadableDate(dateKey: string): string {
  const parsed = new Date(`${dateKey}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateKey;
  return parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

interface Props {
  dateKey: string;
  suggestions: DailySuggestionItem[];
  savedIds: string[];
  compareIds: string[];
  onViewProfile: (candidate: CandidateCard) => void;
  onSaveOrInterested: (candidate: CandidateCard) => void;
  onDismiss: (targetId: string) => void;
  onToggleCompare: (profileId: string) => void;
}

export function DailySuggestionsStrip({
  dateKey,
  suggestions,
  savedIds,
  compareIds,
  onViewProfile,
  onSaveOrInterested,
  onDismiss,
  onToggleCompare,
}: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollByCards = (dir: -1 | 1) => {
    scrollRef.current?.scrollBy({ left: dir * 276, behavior: 'smooth' });
  };

  return (
    <section className="px-4 sm:px-6 mt-3">
      <div className="bg-white rounded-[24px] p-4 shadow-[0_10px_28px_rgba(24,22,20,0.05)]">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="min-w-0">
            <h2 className="text-xs font-extrabold text-[#181614] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#F2923E] shrink-0" />
              <span>Daily Match Suggestions</span>
            </h2>
            <p className="text-[11px] text-[#646561] flex items-start gap-1 mt-0.5 leading-snug">
              <Calendar className="w-3 h-3 text-[#8E8F8B] shrink-0 mt-0.5" />
              <span>Refreshed {formatReadableDate(dateKey)} based on compatibility &amp; move-in fit</span>
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {suggestions.length > 1 && (
              <div className="hidden sm:flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Scroll suggestions left"
                  onClick={() => scrollByCards(-1)}
                  className="w-6 h-6 rounded-full bg-[#FAFAFB] hover:bg-[#F1EFEA] border border-[#EAE8E3] flex items-center justify-center text-[#646561]"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Scroll suggestions right"
                  onClick={() => scrollByCards(1)}
                  className="w-6 h-6 rounded-full bg-[#FAFAFB] hover:bg-[#F1EFEA] border border-[#EAE8E3] flex items-center justify-center text-[#646561]"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#FDF1E4] text-[#DD6F2E] shrink-0">
              {suggestions.length} {suggestions.length === 1 ? 'pick' : 'picks'}
            </span>
          </div>
        </div>

        {suggestions.length === 0 ? (
          <div className="py-4 px-3 rounded-[18px] bg-[#FAFAFB] text-center text-xs text-[#646561]">
            You&apos;ve reviewed today&apos;s daily suggestions. A fresh set is curated every day based on your updated preferences.
          </div>
        ) : (
          <div ref={scrollRef} className="flex gap-3 overflow-x-auto pb-1 scrollbar-none">
            {suggestions.map(({ candidate, suggestionReason }) => {
              const { profile, vibeMatch } = candidate;
              const isHasPlace = profile.intent === 'has-place';
              const price = isHasPlace
                ? profile.roomInfo?.rentPerPerson ?? profile.budget
                : profile.budget;
              const showBudget = profile.privacySettings?.showBudget ?? true;
              const isSaved = savedIds.includes(profile.id);
              const isCompared = compareIds.includes(profile.id);
              const isVerified =
                profile.verificationStatus === 'approved' ||
                profile.roomInfo?.verificationStatus === 'approved';

              return (
                <div
                  key={profile.id}
                  onClick={() => onViewProfile(candidate)}
                  className="w-64 shrink-0 rounded-[20px] bg-[#FAFAFB] hover:bg-white border border-[#F1EFEA] hover:border-[#FAD8B5] p-3.5 flex flex-col justify-between cursor-pointer transition-all hover:shadow-[0_10px_24px_rgba(24,22,20,0.06)]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar
                          src={profile.avatarUrl || undefined}
                          name={profile.displayName}
                          size="sm"
                          className="w-9 h-9 rounded-full shrink-0 ring-2 ring-white"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <p className="text-xs font-bold text-[#181614] truncate">
                              {profile.displayName}
                            </p>
                            {isVerified && (
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            )}
                          </div>
                          <p className="text-[10px] text-[#646561] truncate">
                            {isHasPlace
                              ? profile.roomInfo?.locality || profile.city
                              : profile.city}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label={`Dismiss ${profile.displayName} for today`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDismiss(profile.id);
                        }}
                        className="p-1 rounded-lg text-[#8E8F8B] hover:text-[#181614] hover:bg-[#F1EFEA] shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between text-[11px]">
                      <span className="font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                        {vibeMatch.overallScore}% Fit
                      </span>
                      <span className="font-bold text-[#DD6F2E]">
                        {showBudget || isHasPlace ? `₹${price.toLocaleString()}/mo` : 'Private'}
                      </span>
                    </div>

                    <p className="text-[11px] text-[#646561] mt-2 line-clamp-2 leading-snug">
                      {suggestionReason}
                    </p>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[#F1EFEA] flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSaveOrInterested(candidate);
                      }}
                      className={`flex-1 py-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition ${
                        isSaved
                          ? 'bg-[#FAA75B] text-white shadow-[0_4px_12px_rgba(250,167,91,0.3)]'
                          : 'bg-[#FDF1E4] text-[#DD6F2E] hover:bg-[#FAD8B5]/60'
                      }`}
                    >
                      <Heart className={`w-3 h-3 ${isSaved ? 'fill-white' : ''}`} />
                      <span>{isSaved ? 'Saved' : 'Save Pick'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleCompare(profile.id);
                      }}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition ${
                        isCompared
                          ? 'bg-[#363E47] text-white'
                          : 'bg-white border border-[#EAE8E3] text-[#181614] hover:bg-[#F5F4F2]'
                      }`}
                    >
                      {isCompared ? 'Compare ✓' : 'Compare'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
