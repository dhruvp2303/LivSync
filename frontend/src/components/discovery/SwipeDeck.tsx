import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Heart,
  MapPin,
  MessageCircle,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { CandidateCard, SwipeDecision, UserProfile } from '@/types';
import { Avatar } from '@/components/ui/Avatar';

interface Props {
  deck: CandidateCard[];
  skippedCount: number;
  compareIds: string[];
  mutualMatchProfile: UserProfile | null;
  onDismissMutualBanner: () => void;
  onMessageMatch: (profile: UserProfile) => void;
  onSwipe: (candidate: CandidateCard, decision: SwipeDecision) => void;
  onResetSkipped: () => void;
  onViewProfile: (candidate: CandidateCard) => void;
  onToggleCompare: (profileId: string) => void;
  onSwitchToList: () => void;
}

const DEFAULT_ROOM_IMG =
  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=900&auto=format&fit=crop&q=80';

export function SwipeDeck({
  deck,
  skippedCount,
  compareIds,
  mutualMatchProfile,
  onDismissMutualBanner,
  onMessageMatch,
  onSwipe,
  onResetSkipped,
  onViewProfile,
  onToggleCompare,
  onSwitchToList,
}: Props) {
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const startXRef = useRef<number | null>(null);

  const activeCandidate = deck[0] || null;
  const nextCandidate = deck[1] || null;

  const triggerSwipe = (candidate: CandidateCard, decision: SwipeDecision) => {
    setDragX(0);
    setIsDragging(false);
    if (decision === 'interested') {
      setFeedbackMsg(
        `Interest recorded for ${candidate.profile.displayName}. Mutual match unlocks if they express interest too.`
      );
    } else {
      setFeedbackMsg(`Skipped ${candidate.profile.displayName}.`);
    }
    onSwipe(candidate, decision);
  };

  useEffect(() => {
    if (!feedbackMsg) return;
    const timer = setTimeout(() => setFeedbackMsg(null), 2800);
    return () => clearTimeout(timer);
  }, [feedbackMsg]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!activeCandidate || mutualMatchProfile) return;
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        triggerSwipe(activeCandidate, 'skip');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        triggerSwipe(activeCandidate, 'interested');
      } else if (e.key === 'Enter') {
        e.preventDefault();
        onViewProfile(activeCandidate);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (mutualMatchProfile) {
    return (
      <div className="bg-white rounded-3xl border border-emerald-200 shadow-lg p-6 sm:p-8 text-center space-y-4 animate-fade-in">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
          <Sparkles className="w-8 h-8" />
        </div>
        <div>
          <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-extrabold uppercase tracking-wider mb-2">
            Mutual Match Confirmed
          </span>
          <h3 className="text-xl font-extrabold text-slate-900">
            You &amp; {mutualMatchProfile.displayName} are both interested!
          </h3>
          <p className="text-xs text-slate-500 mt-1.5 max-w-sm mx-auto leading-relaxed">
            Both of you expressed mutual interest. Your connection is now open for messaging and
            room visit coordination.
          </p>
        </div>

        <div className="flex justify-center py-2">
          <Avatar
            src={mutualMatchProfile.avatarUrl || undefined}
            name={mutualMatchProfile.displayName}
            size="xl"
            className="w-20 h-20 rounded-full ring-4 ring-emerald-100"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => {
              const matched = mutualMatchProfile;
              onDismissMutualBanner();
              onMessageMatch(matched);
            }}
            className="flex-1 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Message {mutualMatchProfile.displayName.split(' ')[0]}</span>
          </button>
          <button
            type="button"
            onClick={onDismissMutualBanner}
            className="flex-1 py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold transition"
          >
            Keep Exploring
          </button>
        </div>
      </div>
    );
  }

  if (!activeCandidate) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200/80 p-8 text-center shadow-xs space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <div>
          <h3 className="text-base font-extrabold text-slate-900">
            You&apos;ve reviewed all profiles in this deck
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto leading-relaxed">
            Your swipe decisions stay saved. Switch back to List view or reconsider any profiles
            you skipped earlier.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
          {skippedCount > 0 && (
            <button
              type="button"
              onClick={onResetSkipped}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center gap-1.5 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reconsider {skippedCount} skipped profile{skippedCount > 1 ? 's' : ''}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onSwitchToList}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition"
          >
            Back to List Feed
          </button>
        </div>
      </div>
    );
  }

  const { profile, vibeMatch } = activeCandidate;
  const isHasPlace = profile.intent === 'has-place';
  const photo = isHasPlace
    ? profile.roomInfo?.photoUrls?.[0] || DEFAULT_ROOM_IMG
    : profile.avatarUrl;
  const price = isHasPlace ? profile.roomInfo?.rentPerPerson ?? profile.budget : profile.budget;
  const showAge = profile.privacySettings?.showExactAge ?? true;
  const showOcc = profile.privacySettings?.showOccupation ?? true;
  const showBudget = profile.privacySettings?.showBudget ?? true;
  const isVerified =
    profile.verificationStatus === 'approved' || profile.roomInfo?.verificationStatus === 'approved';
  const isCompared = compareIds.includes(profile.id);

  const swipeLabel =
    dragX > 55 ? 'INTERESTED' : dragX < -55 ? 'SKIP' : null;

  return (
    <div className="space-y-3">
      {/* Header Status */}
      <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
        <span>
          <strong className="text-slate-800">{deck.length}</strong> profile{deck.length > 1 ? 's' : ''} in deck
        </span>
        <span>Swipe card or use Skip / Interested buttons</span>
      </div>

      {feedbackMsg && (
        <div className="px-3.5 py-2 rounded-xl bg-blue-50 border border-blue-200/80 text-blue-800 text-[11px] font-medium animate-fade-in">
          {feedbackMsg}
        </div>
      )}

      {/* Card Stack Container */}
      <div className="relative select-none">
        {nextCandidate && (
          <div className="hidden sm:block absolute inset-x-3 top-2 -bottom-2 rounded-3xl bg-slate-200/60 border border-slate-200/80 pointer-events-none" />
        )}

        <div
          role="region"
          aria-label={`Profile card for ${profile.displayName}`}
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest('button')) return;
            startXRef.current = e.clientX;
            setIsDragging(true);
          }}
          onPointerMove={(e) => {
            if (!isDragging || startXRef.current === null) return;
            setDragX(e.clientX - startXRef.current);
          }}
          onPointerUp={() => {
            if (!isDragging) return;
            if (dragX > 95) {
              triggerSwipe(activeCandidate, 'interested');
            } else if (dragX < -95) {
              triggerSwipe(activeCandidate, 'skip');
            } else {
              setDragX(0);
              setIsDragging(false);
            }
            startXRef.current = null;
          }}
          onPointerCancel={() => {
            setDragX(0);
            setIsDragging(false);
            startXRef.current = null;
          }}
          style={{
            transform: `translateX(${dragX}px) rotate(${dragX * 0.03}deg)`,
            transition: isDragging ? 'none' : 'transform 200ms ease-out',
            touchAction: 'pan-y',
          }}
          className="relative bg-white rounded-3xl border border-slate-200/90 shadow-[0_10px_30px_rgba(15,23,42,0.08)] overflow-hidden cursor-grab active:cursor-grabbing"
        >
          {/* Photo Hero */}
          <div className="relative h-64 sm:h-72 bg-slate-100">
            {photo ? (
              <img
                src={photo}
                alt={profile.displayName}
                className="w-full h-full object-cover pointer-events-none"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-blue-600 to-sky-500 flex items-center justify-center text-white text-5xl font-extrabold">
                {profile.displayName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-900/15 to-transparent" />

            {swipeLabel && (
              <div
                className={`absolute top-5 ${
                  swipeLabel === 'INTERESTED'
                    ? 'left-5 border-emerald-400 text-emerald-300 bg-emerald-950/70'
                    : 'right-5 border-rose-400 text-rose-300 bg-rose-950/70'
                } px-4 py-1.5 rounded-xl border-2 text-sm font-black tracking-widest`}
              >
                {swipeLabel}
              </div>
            )}

            <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="px-2.5 py-1 rounded-full bg-white/95 text-slate-900 text-[11px] font-bold shadow-sm">
                  {vibeMatch.overallScore}% Vibe Match
                </span>
                {isVerified && (
                  <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" />
                    Verified
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => onToggleCompare(profile.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition ${
                  isCompared
                    ? 'bg-blue-600 text-white'
                    : 'bg-white/90 text-slate-800 hover:bg-white'
                }`}
              >
                {isCompared ? 'In Compare ✓' : '+ Compare'}
              </button>
            </div>

            <div className="absolute bottom-3.5 left-4 right-4 text-white">
              <h3 className="text-xl font-extrabold leading-tight">
                {showAge ? `${profile.displayName}, ${profile.age}` : profile.displayName}
              </h3>
              <p className="text-xs text-white/90 flex items-center gap-1 mt-0.5 truncate">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {isHasPlace
                    ? profile.roomInfo?.locality || profile.city
                    : showOcc
                    ? `${profile.city} • ${profile.occupation}`
                    : profile.city}
                </span>
              </p>
            </div>
          </div>

          {/* Details Body */}
          <div className="p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {isHasPlace ? 'Monthly Room Rent' : 'Monthly Budget'}
                </p>
                <p className="text-base font-extrabold text-blue-600">
                  {showBudget || isHasPlace
                    ? `₹${price.toLocaleString()} /mo`
                    : 'Budget private'}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Move-in Timing
                </p>
                <p className="text-xs font-semibold text-slate-700">
                  {profile.roomInfo?.availableFromDate || profile.moveInDate || 'Flexible'}
                </p>
              </div>
            </div>

            {vibeMatch.dealbreakerConflicts.length > 0 ? (
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-800 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{vibeMatch.dealbreakerConflicts[0]}</span>
              </div>
            ) : (
              <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-100 text-blue-800 text-xs">
                <strong>Why suggested:</strong>{' '}
                {vibeMatch.recommendationReasons.slice(0, 2).join(' • ') ||
                  'Aligned lifestyle habits and budget.'}
              </div>
            )}

            <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
              {isHasPlace && profile.roomInfo?.description
                ? profile.roomInfo.description
                : profile.bio}
            </p>

            {/* Accessible Non-Swipe Action Controls */}
            <div className="pt-2 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => triggerSwipe(activeCandidate, 'skip')}
                aria-label={`Skip ${profile.displayName}`}
                className="flex-1 py-3 rounded-2xl border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-700 hover:text-rose-600 font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95"
              >
                <X className="w-4 h-4" />
                <span>Skip</span>
              </button>

              <button
                type="button"
                onClick={() => onViewProfile(activeCandidate)}
                aria-label={`View full profile of ${profile.displayName}`}
                className="px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition"
              >
                <Eye className="w-4 h-4" />
                <span>Details</span>
              </button>

              <button
                type="button"
                onClick={() => triggerSwipe(activeCandidate, 'interested')}
                aria-label={`Express interest in ${profile.displayName}`}
                className="flex-1 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition active:scale-95"
              >
                <Heart className="w-4 h-4 fill-white" />
                <span>Interested</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
