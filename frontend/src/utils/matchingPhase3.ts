import type {
  CandidateCard,
  DailySuggestionItem,
  RoommateComparisonData,
  RoommateComparisonRow,
  SwipeActionResult,
  SwipeDecision,
} from '@/types';

/**
 * Returns local calendar date key in YYYY-MM-DD format for deterministic daily cadence.
 */
export function getTodayDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function stableHash(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

/**
 * Evaluates whether a swipe creates a mutual match strictly under the two-sided interest rule.
 */
export function evaluateSwipeDecision(
  decision: SwipeDecision,
  targetId: string,
  incomingInterestedIds: string[]
): SwipeActionResult {
  const isMutual = decision === 'interested' && incomingInterestedIds.includes(targetId);
  return {
    targetId,
    decision,
    isMutual,
  };
}

/**
 * Filters active candidates for the Swipe Deck, keeping skipped and already-interested profiles out
 * until the user explicitly chooses to reconsider skipped profiles.
 */
export function buildSwipeDeck(
  candidates: CandidateCard[],
  options: {
    interestedIds: string[];
    skippedIds: string[];
    blockedIds: string[];
    connectedIds: string[];
  }
): CandidateCard[] {
  const excluded = new Set([
    ...options.interestedIds,
    ...options.skippedIds,
    ...options.blockedIds,
    ...options.connectedIds,
  ]);
  return candidates.filter((c) => !excluded.has(c.profile.id));
}

/**
 * Selects a limited, refreshed set of daily recommendations using a calendar date key.
 * Excludes blocked, skipped, connected, and already-dismissed profiles for the day.
 * Never claims certainty or introduces artificial countdown pressure.
 */
export function getDailyMatchSuggestions(
  candidates: CandidateCard[],
  options: {
    dateKey: string;
    blockedIds: string[];
    skippedIds: string[];
    dismissedIds: string[];
    connectedIds: string[];
    maxItems?: number;
  }
): DailySuggestionItem[] {
  const maxItems = options.maxItems ?? 4;
  const excluded = new Set([
    ...options.blockedIds,
    ...options.skippedIds,
    ...options.dismissedIds,
    ...options.connectedIds,
  ]);

  const eligible = candidates.filter((c) => !excluded.has(c.profile.id));

  const ranked = [...eligible].sort((a, b) => {
    const aConflict = a.vibeMatch.dealbreakerConflicts.length > 0 ? 1 : 0;
    const bConflict = b.vibeMatch.dealbreakerConflicts.length > 0 ? 1 : 0;
    if (aConflict !== bConflict) return aConflict - bConflict;

    const aDailyBonus = stableHash(`${options.dateKey}:${a.profile.id}`) % 5;
    const bDailyBonus = stableHash(`${options.dateKey}:${b.profile.id}`) % 5;
    return b.vibeMatch.overallScore + bDailyBonus - (a.vibeMatch.overallScore + aDailyBonus);
  });

  return ranked.slice(0, maxItems).map((candidate) => {
    const reasons = candidate.vibeMatch.recommendationReasons.slice(0, 2);
    const reasonText =
      reasons.length > 0
        ? `Suggested for ${reasons.join(' & ').toLowerCase()}`
        : 'Aligned preferences and city availability';

    return {
      candidate,
      dateKey: options.dateKey,
      suggestionReason: reasonText,
      isNewToday: true,
    };
  });
}

function formatBooleanHabit(value: boolean, trueLabel: string, falseLabel: string): string {
  return value ? trueLabel : falseLabel;
}

/**
 * Builds an aligned 2-to-3 roommate comparison table respecting profile privacy settings
 * and never exposing exact private street addresses.
 */
export function buildRoommateComparison(selected: CandidateCard[]): RoommateComparisonData {
  const candidates = selected.slice(0, 3);
  if (candidates.length === 0) {
    return { candidates: [], rows: [], bestMatchId: null };
  }

  let bestMatchId: string | null = null;
  let topScore = -1;
  candidates.forEach((c) => {
    if (c.vibeMatch.overallScore > topScore) {
      topScore = c.vibeMatch.overallScore;
      bestMatchId = c.profile.id;
    }
  });

  const makeRow = (
    key: string,
    label: string,
    extractor: (c: CandidateCard) => string,
    isHighlight = false
  ): RoommateComparisonRow => {
    const values = candidates.map(extractor);
    const uniqueNormalized = new Set(values.map((v) => v.trim().toLowerCase()));
    return {
      key,
      label,
      values,
      hasDifference: uniqueNormalized.size > 1,
      isHighlight,
    };
  };

  const rows: RoommateComparisonRow[] = [
    makeRow(
      'compatibility',
      'Compatibility Score',
      (c) => `${c.vibeMatch.overallScore}% (${c.vibeMatch.label})`,
      true
    ),
    makeRow('dealbreakers', 'Dealbreaker Check', (c) =>
      c.vibeMatch.dealbreakerConflicts.length === 0
        ? 'No conflicts flagged'
        : c.vibeMatch.dealbreakerConflicts[0]
    ),
    makeRow('intent', 'Listing Type', (c) =>
      c.profile.intent === 'has-place'
        ? `Has Room (${c.profile.roomInfo?.roomType || 'private'})`
        : 'Looking for Roommate'
    ),
    makeRow(
      'budget',
      'Budget / Monthly Rent',
      (c) => {
        const isHasPlace = c.profile.intent === 'has-place';
        const showBudget = c.profile.privacySettings?.showBudget ?? true;
        if (!isHasPlace && !showBudget) return 'Hidden by privacy setting';
        const amount = isHasPlace
          ? c.profile.roomInfo?.rentPerPerson ?? c.profile.budget
          : c.profile.budget;
        return `₹${amount.toLocaleString()}/mo`;
      },
      true
    ),
    makeRow('location', 'City & Locality', (c) =>
      c.profile.roomInfo?.locality
        ? `${c.profile.roomInfo.locality}`
        : `${c.profile.city} (Area)`
    ),
    makeRow('availability', 'Move-in Availability', (c) => {
      const dateStr = c.profile.roomInfo?.availableFromDate || c.profile.moveInDate;
      return dateStr ? `${dateStr} (${c.vibeMatch.availabilitySummary})` : c.vibeMatch.availabilitySummary;
    }),
    makeRow('stay', 'Preferred Stay', (c) => {
      const months = c.profile.roomInfo?.minStayMonths || c.profile.stayDurationMonths;
      return months ? `${months} months` : c.profile.roomInfo?.minimumStay || 'Flexible';
    }),
    makeRow('occupation', 'Occupation & Age', (c) => {
      const showAge = c.profile.privacySettings?.showExactAge ?? true;
      const showOcc = c.profile.privacySettings?.showOccupation ?? true;
      const agePart = showAge ? `${c.profile.age} yrs` : 'Age hidden';
      const occPart = showOcc ? c.profile.occupation || 'Member' : 'Occupation private';
      return `${occPart} • ${agePart}`;
    }),
    makeRow('verified', 'Verification', (c) =>
      c.profile.verificationStatus === 'approved' || c.profile.roomInfo?.verificationStatus === 'approved'
        ? c.profile.verificationLevel || 'Verified Member'
        : 'Unverified'
    ),
    makeRow('cleanliness', 'Cleanliness', (c) => `${c.profile.cleanliness} / 5`),
    makeRow('sleep', 'Sleep Schedule', (c) => c.profile.sleepSchedule.replace('-', ' ')),
    makeRow('food', 'Food Preference', (c) => c.profile.foodPreference.replace('-', ' ')),
    makeRow('work', 'Work Routine', (c) => c.profile.workStyle.replace('-', ' ')),
    makeRow('guests', 'Guest Policy', (c) => c.profile.guestPolicy),
    makeRow('noise', 'Noise Preference', (c) => c.profile.noisePreference),
    makeRow('smoking', 'Smoking', (c) => formatBooleanHabit(c.profile.smoking, 'Smoker', 'Non-smoker')),
    makeRow('pets', 'Pets', (c) => formatBooleanHabit(c.profile.pets, 'Pet-friendly', 'No pets')),
    makeRow('interests', 'Mutual Interests', (c) =>
      c.mutualInterests.length > 0 ? c.mutualInterests.slice(0, 3).join(', ') : 'None in common'
    ),
  ];

  return {
    candidates,
    rows,
    bestMatchId,
  };
}
