import { Calendar, Heart, ShieldCheck, Sparkles, X } from 'lucide-react';
import type { CandidateCard, DailySuggestionItem } from '@/types';
import { Avatar } from '@/components/ui/Avatar';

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
  return (
    <section className="px-4 sm:px-6 mt-3">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div>
            <h2 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>Daily Match Suggestions</span>
            </h2>
            <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
              <Calendar className="w-3 h-3 text-slate-400" />
              <span>Refreshed for {dateKey} based on compatibility &amp; move-in fit</span>
            </p>
          </div>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 shrink-0">
            {suggestions.length} picks
          </span>
        </div>

        {suggestions.length === 0 ? (
          <div className="py-4 px-3 rounded-xl bg-slate-50 border border-slate-100 text-center text-xs text-slate-500">
            You&apos;ve reviewed today&apos;s daily suggestions. A fresh set is curated every day based on your updated preferences.
          </div>
        ) : (
          <div className="flex gap-2.5 overflow-x-auto pb-1 scrollbar-none">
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
                  className="w-64 shrink-0 rounded-2xl border border-slate-200/90 bg-slate-50/60 hover:bg-white hover:border-blue-200 p-3 flex flex-col justify-between cursor-pointer transition-all"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Avatar
                          src={profile.avatarUrl || undefined}
                          name={profile.displayName}
                          size="sm"
                          className="w-9 h-9 rounded-full shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <p className="text-xs font-bold text-slate-900 truncate">
                              {profile.displayName}
                            </p>
                            {isVerified && (
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            )}
                          </div>
                          <p className="text-[10px] text-slate-500 truncate">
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
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[11px]">
                      <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        {vibeMatch.overallScore}% Fit
                      </span>
                      <span className="font-bold text-blue-600">
                        {showBudget || isHasPlace ? `₹${price.toLocaleString()}/mo` : 'Private'}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-600 mt-2 line-clamp-2 leading-snug">
                      {suggestionReason}
                    </p>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-slate-200/70 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSaveOrInterested(candidate);
                      }}
                      className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition ${
                        isSaved
                          ? 'bg-blue-600 text-white'
                          : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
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
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition ${
                        isCompared
                          ? 'bg-slate-900 text-white'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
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
