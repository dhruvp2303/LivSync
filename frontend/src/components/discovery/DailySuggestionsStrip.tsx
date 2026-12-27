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
    <section className="mb-5">
      <div className="bg-[#F7F7F7] rounded-2xl p-4 sm:p-5 border border-[#EBEBEB]">
        <div className="flex items-start justify-between gap-2 mb-3.5">
          <div className="min-w-0">
            <h2 className="text-base sm:text-[22px] font-bold text-[#222222] flex items-center gap-2 leading-tight">
              <Sparkles className="w-4 h-4 text-[#FF385C] shrink-0" />
              <span>Daily Suggestions</span>
            </h2>
            <p className="text-xs text-[#6A6A6A] flex items-center gap-1.5 mt-0.5">
              <Calendar className="w-3.5 h-3.5 text-[#6A6A6A] shrink-0" />
              <span>Refreshed {formatReadableDate(dateKey)} based on compatibility &amp; move-in fit</span>
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {suggestions.length > 1 && (
              <div className="hidden sm:flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Scroll suggestions left"
                  onClick={() => scrollByCards(-1)}
                  className="w-7 h-7 rounded-full bg-white hover:bg-[#EBEBEB] border border-[#DDDDDD] flex items-center justify-center text-[#222222]"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Scroll suggestions right"
                  onClick={() => scrollByCards(1)}
                  className="w-7 h-7 rounded-full bg-white hover:bg-[#EBEBEB] border border-[#DDDDDD] flex items-center justify-center text-[#222222]"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-white border border-[#EBEBEB] text-[#222222] shrink-0">
              {suggestions.length} {suggestions.length === 1 ? 'pick' : 'picks'}
            </span>
          </div>
        </div>

        {suggestions.length === 0 ? (
          <div className="py-5 px-4 rounded-2xl bg-white border border-[#EBEBEB] text-center text-xs text-[#6A6A6A]">
            You&apos;ve reviewed today&apos;s daily suggestions. A fresh set is curated every day based on your updated preferences.
          </div>
        ) : (
          <div ref={scrollRef} className="flex gap-3.5 overflow-x-auto pb-1 scrollbar-none">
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
              const thumbUrl = isHasPlace
                ? profile.roomInfo?.photoUrls?.[0] || profile.avatarUrl
                : profile.avatarUrl;

              return (
                <div
                  key={profile.id}
                  onClick={() => onViewProfile(candidate)}
                  className="w-[310px] sm:w-[340px] shrink-0 rounded-2xl bg-white border border-[#EBEBEB] hover:shadow-[0_6px_20px_rgba(0,0,0,0.08)] p-3.5 flex flex-col justify-between cursor-pointer transition-all"
                >
                  <div className="flex gap-3">
                    {/* Left Rounded Thumbnail (MMT Offers style) */}
                    <div className="w-20 h-20 rounded-xl overflow-hidden bg-[#F7F7F7] shrink-0 relative">
                      {thumbUrl ? (
                        <img
                          src={thumbUrl}
                          alt={profile.displayName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Avatar
                          src={undefined}
                          name={profile.displayName}
                          size="lg"
                          className="w-full h-full rounded-xl"
                        />
                      )}
                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-full bg-white/95 text-[10px] font-bold text-[#222222] shadow-xs">
                        {vibeMatch.overallScore}%
                      </span>
                    </div>

                    {/* Right Info & Match Reason */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-1.5">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <p className="text-sm font-semibold text-[#222222] truncate">
                              {profile.displayName}
                            </p>
                            {isVerified && (
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-[#6A6A6A] truncate">
                            {isHasPlace
                              ? profile.roomInfo?.locality || profile.city
                              : profile.city}
                          </p>
                        </div>
                        <button
                          type="button"
                          aria-label={`Dismiss ${profile.displayName} for today`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onDismiss(profile.id);
                          }}
                          className="p-1 rounded-full text-[#6A6A6A] hover:text-[#222222] hover:bg-[#F7F7F7] shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <p className="text-xs font-medium text-[#3F3F3F] line-clamp-2 leading-snug mt-1">
                        {suggestionReason}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[#EBEBEB] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#222222]">
                        {showBudget || isHasPlace ? `₹${price.toLocaleString()}/mo` : 'Private'}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSaveOrInterested(candidate);
                        }}
                        className={`p-1.5 rounded-full transition ${
                          isSaved
                            ? 'text-[#FF385C] bg-[#FFF1F3]'
                            : 'text-[#6A6A6A] hover:text-[#FF385C] hover:bg-[#F7F7F7]'
                        }`}
                        aria-label={isSaved ? 'Saved' : 'Save pick'}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#FF385C]' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleCompare(profile.id);
                        }}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border transition ${
                          isCompared
                            ? 'bg-[#222222] border-[#222222] text-white'
                            : 'bg-white border-[#DDDDDD] text-[#3F3F3F] hover:border-[#222222]'
                        }`}
                      >
                        {isCompared ? 'Compare ✓' : 'Compare'}
                      </button>
                    </div>
                    <span className="text-[11px] font-bold text-[#008CFF] uppercase tracking-wide shrink-0">
                      VIEW MATCH →
                    </span>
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
