import type {
  UserProfile,
  VibeMatch,
  VibeMatchFactor,
  Interest,
  ComparisonRow,
} from '@/types';

/**
 * LivSync Vibe Matching Engine (Phase 2 Enhanced)
 * ───────────────────────────────────────────────
 * Scores similarity and complementarity across lifestyle, personality,
 * interests, budget, skills, household basics, and move-in timing,
 * while enforcing explicit user dealbreakers and generating transparent
 * Smart Match reasons + side-by-side comparison rows.
 */

const WEIGHTS = {
  lifestyle: 0.25,
  personality: 0.18,
  interests: 0.18,
  budget: 0.14,
  complementary: 0.1,
  basics: 0.08,
  availability: 0.07,
};

function scoreLifestyle(a: UserProfile, b: UserProfile): VibeMatchFactor {
  let score = 0;
  let total = 0;

  total += 30;
  if (a.sleepSchedule === b.sleepSchedule) score += 30;
  else if (a.sleepSchedule === 'flexible' || b.sleepSchedule === 'flexible') score += 21;
  else score += 9;

  total += 30;
  const cleanDiff = Math.abs(a.cleanliness - b.cleanliness);
  score += Math.max(0, 30 - cleanDiff * 8);

  total += 20;
  if (a.noisePreference === b.noisePreference) score += 20;
  else if (a.noisePreference === 'moderate' || b.noisePreference === 'moderate') score += 12;
  else score += 4;

  total += 20;
  if (a.guestPolicy === b.guestPolicy) score += 20;
  else if (a.guestPolicy === 'sometimes' || b.guestPolicy === 'sometimes') score += 12;
  else score += 4;

  const pct = Math.round((score / total) * 100);
  return {
    name: 'Lifestyle Alignment',
    score: pct,
    icon: 'lifestyle',
    description:
      pct >= 80
        ? 'Highly synchronized daily routines'
        : pct >= 60
        ? 'Compatible routines with minor differences'
        : 'Different daily patterns and habits',
    type: pct >= 60 ? 'similar' : 'different',
  };
}

function scorePersonality(a: UserProfile, b: UserProfile): VibeMatchFactor {
  let score = 0;

  if (a.personality === b.personality) score += 35;
  else if (a.personality === 'ambivert' || b.personality === 'ambivert') score += 25;
  else score += 14;

  if (a.energyLevel === b.energyLevel) score += 35;
  else if (a.energyLevel === 'moderate' || b.energyLevel === 'moderate') score += 25;
  else score += 10;

  if (a.socialStyle === b.socialStyle) score += 30;
  else if (a.socialStyle === 'balanced' || b.socialStyle === 'balanced') score += 20;
  else score += 8;

  return {
    name: 'Personality Fit',
    score,
    icon: 'personality',
    description:
      score >= 80
        ? 'Harmonious social energy and temperament'
        : score >= 55
        ? 'Well-balanced personalities'
        : 'Different social preferences',
    type: score >= 55 ? 'similar' : 'different',
  };
}

function scoreInterests(
  a: UserProfile,
  b: UserProfile
): { factor: VibeMatchFactor; mutual: Interest[] } {
  const mutual = a.interests.filter((i) => b.interests.includes(i));
  const maxPossible = Math.max(a.interests.length, b.interests.length, 1);
  const overlap = mutual.length / maxPossible;

  const score = Math.min(100, Math.round(overlap * 100 + (mutual.length >= 3 ? 15 : 0)));

  return {
    mutual,
    factor: {
      name: 'Shared Interests',
      score,
      icon: 'interests',
      description:
        mutual.length >= 4
          ? `${mutual.length} common hobbies and topics`
          : mutual.length >= 2
          ? `${mutual.length} shared interests`
          : mutual.length === 1
          ? '1 shared interest'
          : 'Distinct interests and pastimes',
      type: mutual.length >= 2 ? 'similar' : mutual.length === 0 ? 'different' : 'complementary',
    },
  };
}

function scoreBudget(a: UserProfile, b: UserProfile): VibeMatchFactor {
  const targetA = a.budget;
  const targetB = b.roomInfo?.rentPerPerson ?? b.budget;
  const diff = Math.abs(targetA - targetB);
  const avg = (targetA + targetB) / 2 || 1;
  const pctDiff = diff / avg;

  let score: number;
  if (pctDiff <= 0.1) score = 100;
  else if (pctDiff <= 0.2) score = 85;
  else if (pctDiff <= 0.35) score = 65;
  else if (pctDiff <= 0.5) score = 45;
  else score = Math.max(10, Math.round(100 - pctDiff * 100));

  return {
    name: 'Budget Compatibility',
    score,
    icon: 'budget',
    description:
      score >= 85
        ? 'Direct rent target alignment'
        : score >= 60
        ? 'Compatible budget range overlap'
        : 'Distinct budget brackets',
    type: score >= 60 ? 'similar' : 'different',
  };
}

function scoreComplementary(
  a: UserProfile,
  b: UserProfile
): { factor: VibeMatchFactor; strengths: string[] } {
  const strengths: string[] = [];

  const bUniqueSkills = b.skills.filter((s) => !a.skills.includes(s));
  const aUniqueSkills = a.skills.filter((s) => !b.skills.includes(s));

  if (bUniqueSkills.includes('Great Cook') && !a.skills.includes('Great Cook')) {
    strengths.push('Enjoys cooking and culinary prep');
  }
  if (bUniqueSkills.includes('Cleanliness Pro') && !a.skills.includes('Cleanliness Pro')) {
    strengths.push('Proactive with cleanliness and sanitation');
  }
  if (bUniqueSkills.includes('Budget Manager') && !a.skills.includes('Budget Manager')) {
    strengths.push('Structured with utility and bill tracking');
  }
  if (bUniqueSkills.includes('Social Connector') && a.socialStyle === 'homebody') {
    strengths.push('Active connector for professional networking');
  }
  if (bUniqueSkills.includes('Morning Motivator') && a.sleepSchedule === 'night-owl') {
    strengths.push('Morning schedule helps maintain routine');
  }

  const totalUniqueExchange = bUniqueSkills.length + aUniqueSkills.length;
  const sharedSkills = a.skills.filter((s) => b.skills.includes(s));

  let score: number;
  if (totalUniqueExchange >= 4 && sharedSkills.length >= 1) score = 95;
  else if (totalUniqueExchange >= 3) score = 80;
  else if (totalUniqueExchange >= 2) score = 65;
  else if (sharedSkills.length >= 2) score = 60;
  else score = 40;

  return {
    strengths,
    factor: {
      name: 'Complementary Skills',
      score,
      icon: 'skills',
      description:
        strengths.length > 0
          ? 'Complementary strengths that balance flat duties'
          : sharedSkills.length >= 2
          ? 'Shared household maintenance capabilities'
          : 'Independent living styles',
      type: strengths.length > 0 ? 'complementary' : sharedSkills.length >= 2 ? 'similar' : 'different',
    },
  };
}

function scoreBasics(a: UserProfile, b: UserProfile): VibeMatchFactor {
  let score = 0;

  if (a.foodPreference === b.foodPreference) score += 30;
  else if (a.foodPreference === 'no-preference' || b.foodPreference === 'no-preference') score += 22;
  else score += 10;

  if (a.smoking === b.smoking) score += 25;
  else score += 5;

  if (a.drinking === b.drinking) score += 20;
  else score += 10;

  if (a.pets === b.pets) score += 25;
  else score += 10;

  return {
    name: 'Household Policies',
    score,
    icon: 'basics',
    description:
      score >= 80
        ? 'High consensus on food, pets, and habits'
        : score >= 55
        ? 'Standard compatibility on home policies'
        : 'Different household preferences',
    type: score >= 55 ? 'similar' : 'different',
  };
}

function scoreAvailability(a: UserProfile, b: UserProfile): {
  factor: VibeMatchFactor;
  summary: string;
  daysDiff: number | null;
} {
  const aMove = a.moveInDate;
  const bMove = b.roomInfo?.availableFromDate || b.moveInDate;
  const aDur = a.stayDurationMonths ?? 6;
  const bDur = b.roomInfo?.minStayMonths ?? b.stayDurationMonths ?? 6;

  let score = 85;
  let daysDiff: number | null = null;
  let summary = 'Flexible move-in timing';

  if (aMove && bMove) {
    const msDiff = Math.abs(new Date(aMove).getTime() - new Date(bMove).getTime());
    if (!Number.isNaN(msDiff)) {
      daysDiff = Math.round(msDiff / (1000 * 60 * 60 * 24));
      if (daysDiff <= 7) {
        score = 100;
        summary = 'Move-in dates align within 1 week';
      } else if (daysDiff <= 21) {
        score = 82;
        summary = `Move-in dates within ${daysDiff} days`;
      } else if (daysDiff <= 45) {
        score = 58;
        summary = `${daysDiff}-day gap in target move-in`;
      } else {
        score = 32;
        summary = `${daysDiff}-day timing gap`;
      }
    }
  } else if (b.roomInfo?.availableFrom === 'Immediate') {
    score = 92;
    summary = 'Immediate availability';
  }

  // Penalize if minimum stay exceeds user's intended stay duration
  if (aDur < bDur) {
    score = Math.max(20, score - 25);
    summary = `Minimum ${bDur}-month stay vs. your ${aDur}-month plan`;
  }

  return {
    daysDiff,
    summary,
    factor: {
      name: 'Move-In Timing',
      score,
      icon: 'calendar',
      description: summary,
      type: score >= 65 ? 'similar' : 'different',
    },
  };
}

function detectDealbreakers(a: UserProfile, b: UserProfile, daysDiff: number | null): string[] {
  const conflicts: string[] = [];
  const rules = a.dealbreakers;

  if (rules?.strictNonSmoking && b.smoking) {
    conflicts.push('Smoking conflict (your dealbreaker: strict non-smoking)');
  }
  if (rules?.strictNoPets && b.pets) {
    conflicts.push('Pet policy conflict (your dealbreaker: no pets)');
  }
  const targetPrice = b.roomInfo?.rentPerPerson ?? b.budget;
  if (rules?.strictBudgetCeiling && targetPrice > a.budget) {
    conflicts.push(
      `Exceeds your ₹${a.budget.toLocaleString()}/mo budget ceiling (₹${targetPrice.toLocaleString()}/mo)`
    );
  }
  if (
    rules?.strictGenderMatch &&
    a.preferredGender !== 'any' &&
    b.gender !== a.preferredGender
  ) {
    conflicts.push(`Gender preference mismatch (prefers ${a.preferredGender})`);
  }
  if (rules?.strictMoveInWindow && daysDiff !== null && daysDiff > 30) {
    conflicts.push(`Move-in timing mismatch (${daysDiff} days apart)`);
  }
  return conflicts;
}

function buildSideBySideComparison(a: UserProfile, b: UserProfile): ComparisonRow[] {
  const fmt = (val: string) => val.replace(/-/g, ' ');
  const priceB = b.roomInfo?.rentPerPerson ?? b.budget;
  const budgetDiffPct = Math.abs(a.budget - priceB) / (a.budget || 1);

  return [
    {
      label: 'Sleep Schedule',
      yours: fmt(a.sleepSchedule),
      theirs: fmt(b.sleepSchedule),
      status:
        a.sleepSchedule === b.sleepSchedule
          ? 'match'
          : a.sleepSchedule === 'flexible' || b.sleepSchedule === 'flexible'
          ? 'close'
          : 'conflict',
    },
    {
      label: 'Cleanliness',
      yours: `${a.cleanliness}/5`,
      theirs: `${b.cleanliness}/5`,
      status:
        Math.abs(a.cleanliness - b.cleanliness) <= 1
          ? 'match'
          : Math.abs(a.cleanliness - b.cleanliness) === 2
          ? 'close'
          : 'conflict',
    },
    {
      label: 'Noise Level',
      yours: fmt(a.noisePreference),
      theirs: fmt(b.noisePreference),
      status:
        a.noisePreference === b.noisePreference
          ? 'match'
          : a.noisePreference === 'moderate' || b.noisePreference === 'moderate'
          ? 'close'
          : 'conflict',
    },
    {
      label: 'Guests',
      yours: fmt(a.guestPolicy),
      theirs: fmt(b.guestPolicy),
      status:
        a.guestPolicy === b.guestPolicy
          ? 'match'
          : a.guestPolicy === 'sometimes' || b.guestPolicy === 'sometimes'
          ? 'close'
          : 'conflict',
    },
    {
      label: 'Food Habit',
      yours: fmt(a.foodPreference),
      theirs: fmt(b.foodPreference),
      status:
        a.foodPreference === b.foodPreference
          ? 'match'
          : a.foodPreference === 'no-preference' || b.foodPreference === 'no-preference'
          ? 'close'
          : 'conflict',
    },
    {
      label: 'Monthly Budget / Rent',
      yours: `₹${a.budget.toLocaleString()}`,
      theirs: `₹${priceB.toLocaleString()}`,
      status: budgetDiffPct <= 0.15 ? 'match' : budgetDiffPct <= 0.35 ? 'close' : 'conflict',
    },
    {
      label: 'Smoking & Pets',
      yours: `${a.smoking ? 'Smokes' : 'Non-smoker'} • ${a.pets ? 'Pets OK' : 'No pets'}`,
      theirs: `${b.smoking ? 'Smokes' : 'Non-smoker'} • ${b.pets ? 'Pets OK' : 'No pets'}`,
      status: a.smoking === b.smoking && a.pets === b.pets ? 'match' : a.smoking !== b.smoking ? 'conflict' : 'close',
    },
    {
      label: 'Move-In Timing',
      yours: a.moveInDate || 'Flexible',
      theirs: b.roomInfo?.availableFromDate || b.roomInfo?.availableFrom || b.moveInDate || 'Flexible',
      status: 'close',
    },
  ];
}

export function calculateVibeMatch(
  currentUser: UserProfile,
  candidate: UserProfile
): { vibeMatch: VibeMatch; mutualInterests: Interest[] } {
  const lifestyle = scoreLifestyle(currentUser, candidate);
  const personality = scorePersonality(currentUser, candidate);
  const { factor: interests, mutual } = scoreInterests(currentUser, candidate);
  const budget = scoreBudget(currentUser, candidate);
  const { factor: complementary, strengths } = scoreComplementary(currentUser, candidate);
  const basics = scoreBasics(currentUser, candidate);
  const availability = scoreAvailability(currentUser, candidate);

  const factors = [
    lifestyle,
    personality,
    interests,
    budget,
    complementary,
    basics,
    availability.factor,
  ];

  let overallScore = Math.round(
    lifestyle.score * WEIGHTS.lifestyle +
      personality.score * WEIGHTS.personality +
      interests.score * WEIGHTS.interests +
      budget.score * WEIGHTS.budget +
      complementary.score * WEIGHTS.complementary +
      basics.score * WEIGHTS.basics +
      availability.factor.score * WEIGHTS.availability
  );

  const dealbreakerConflicts = detectDealbreakers(currentUser, candidate, availability.daysDiff);
  // Dealbreakers must not be masked by a high compatibility score
  if (dealbreakerConflicts.length > 0) {
    overallScore = Math.min(overallScore, Math.max(25, 52 - dealbreakerConflicts.length * 10));
  }

  const differences = factors.filter((f) => f.type === 'different').map((f) => f.description);
  const similarities = factors.filter((f) => f.type === 'similar').map((f) => f.description);

  const recommendationReasons: string[] = [];
  if (currentUser.city && candidate.city.toLowerCase() === currentUser.city.toLowerCase()) {
    recommendationReasons.push(`Located in ${candidate.city}`);
  }
  if (lifestyle.score >= 80) recommendationReasons.push('Aligned daily & sleep rhythm');
  if (budget.score >= 85) recommendationReasons.push('Matches your monthly budget');
  if (mutual.length >= 2) {
    recommendationReasons.push(`${mutual.length} shared interests (${mutual.slice(0, 2).join(', ')})`);
  }
  if (availability.factor.score >= 85) recommendationReasons.push(availability.summary);
  if (recommendationReasons.length === 0) {
    recommendationReasons.push(similarities[0] || 'Balanced living compatibility');
  }

  const label: VibeMatch['label'] =
    overallScore >= 85
      ? 'Excellent Match'
      : overallScore >= 70
      ? 'High Compatibility'
      : overallScore >= 55
      ? 'Good Match'
      : 'Potential Match';

  return {
    mutualInterests: mutual,
    vibeMatch: {
      overallScore,
      label,
      factors,
      strengths: similarities,
      complementary: strengths,
      differences,
      dealbreakerConflicts,
      recommendationReasons,
      sideBySideComparison: buildSideBySideComparison(currentUser, candidate),
      availabilityMatchScore: availability.factor.score,
      availabilitySummary: availability.summary,
    },
  };
}
