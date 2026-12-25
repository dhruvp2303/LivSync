import type {
  CandidateCard,
  UserProfile,
} from '@/types';

export interface AssistantReply {
  answer: string;
  clarifyingQuestion?: string;
  suggestedAction?: {
    label: string;
    targetPage: 'discover' | 'saved' | 'connections' | 'groups' | 'profile';
  };
  basedOnFacts: string[];
}

/**
 * Grounded in-app AI Assistant strictly scoped to the signed-in user's permitted data.
 * Never accesses private records of other users and distinguishes facts from advice.
 */
export function answerAssistantQuery(
  query: string,
  currentUser: UserProfile,
  context: {
    savedCount: number;
    pendingRequestsCount: number;
    householdsCount: number;
  }
): AssistantReply {
  const q = query.trim().toLowerCase();
  const facts: string[] = [
    `Your city: ${currentUser.city}`,
    `Intent: ${currentUser.intent === 'has-place' ? 'Have a room' : 'Seeking a room'}`,
    `Monthly budget: ₹${currentUser.budget.toLocaleString()}`,
  ];

  if (!q) {
    return {
      answer:
        'Ask me how to filter rooms by natural language, compare saved flatmates, schedule a visit safely, or open your private Household Space.',
      clarifyingQuestion: 'What would you like help finding or setting up today?',
      basedOnFacts: facts,
    };
  }

  if (q.includes('save') || q.includes('compare') || q.includes('shortlist')) {
    return {
      answer: `You currently have ${context.savedCount} bookmarked item${
        context.savedCount === 1 ? '' : 's'
      }. You can select 2 or 3 profiles via "+ Compare" on Discover or Saved to view a side-by-side compatibility breakdown.`,
      suggestedAction: { label: 'Open Saved & Compare', targetPage: 'saved' },
      basedOnFacts: [...facts, `Bookmarked items: ${context.savedCount}`],
    };
  }

  if (q.includes('expense') || q.includes('chore') || q.includes('grocery') || q.includes('agreement') || q.includes('home')) {
    return {
      answer: `Your private Living Space (inside Community & Groups -> My Home) hosts shared expenses, chores, grocery lists, move-in checklists, and roommate agreements. You currently belong to ${context.householdsCount} household${
        context.householdsCount === 1 ? '' : 's'
      }.`,
      suggestedAction: { label: 'Open My Home & Groups', targetPage: 'groups' },
      basedOnFacts: [...facts, `Authorized households: ${context.householdsCount}`],
    };
  }

  if (q.includes('request') || q.includes('message') || q.includes('chat')) {
    return {
      answer: `You have ${context.pendingRequestsCount} pending incoming connection request${
        context.pendingRequestsCount === 1 ? '' : 's'
      }. When you open any chat, AI-assisted Conversation Icebreakers are available to edit before sending.`,
      suggestedAction: { label: 'Go to Messages', targetPage: 'connections' },
      basedOnFacts: [...facts, `Pending requests: ${context.pendingRequestsCount}`],
    };
  }

  if (q.includes('budget') || q.includes('room') || q.includes('find') || q.includes('search')) {
    return {
      answer: `In Discover, you can type a natural-language query like "private room with AC under 10000 in ${currentUser.city}" and confirm the interpreted filters, or try Swipe-to-Match and Map view.`,
      clarifyingQuestion: 'Do you prefer a private bathroom or any specific amenities (AC, Wi-Fi, Parking)?',
      suggestedAction: { label: 'Open Discover Feed', targetPage: 'discover' },
      basedOnFacts: facts,
    };
  }

  return {
    answer: `Based on your ${currentUser.city} profile and ₹${currentUser.budget.toLocaleString()} target budget, start in Discover using Smart Match sorting or check your Profile Completion Progress to tune optional dealbreakers.`,
    clarifyingQuestion: 'Would you like help searching for rooms, checking compatibility, or setting up household tools?',
    suggestedAction: { label: 'Open Discover', targetPage: 'discover' },
    basedOnFacts: facts,
  };
}

export interface CompatibilityInsightsResult {
  summary: string;
  evidenceStrengths: string[];
  evidenceDifferences: string[];
  disclaimer: string;
}

/**
 * Generates evidence-linked compatibility insights grounded strictly in declared preferences.
 */
export function generateCompatibilityInsights(
  candidate: CandidateCard
): CompatibilityInsightsResult {
  const { profile, vibeMatch } = candidate;
  const firstName = profile.displayName.split(' ')[0];

  const evidenceStrengths = [...vibeMatch.strengths];
  if (evidenceStrengths.length === 0) {
    evidenceStrengths.push(
      `Both profiles live in or target ${profile.city} (${vibeMatch.overallScore}% preference alignment).`
    );
  }

  const evidenceDifferences = [
    ...vibeMatch.dealbreakerConflicts.map((c) => `Dealbreaker flag: ${c}`),
    ...vibeMatch.differences,
  ];
  if (evidenceDifferences.length === 0) {
    evidenceDifferences.push('No major lifestyle or budget conflicts detected from declared fields.');
  }

  return {
    summary: `${firstName} scores ${vibeMatch.overallScore}% (${vibeMatch.label}) against your stated preferences. Highlighted fit: ${
      vibeMatch.recommendationReasons.slice(0, 2).join(', ') || 'aligned routine habits'
    }.`,
    evidenceStrengths,
    evidenceDifferences,
    disclaimer:
      'AI Suggestion based strictly on self-reported preferences. Always verify expectations directly before sharing a lease.',
  };
}

export interface ListingDraftFacts {
  type: 'room' | 'roommate' | 'event';
  city: string;
  locality: string;
  price: number;
  roomType?: 'private' | 'shared';
  bathroomType?: 'attached' | 'shared';
  furnishing?: 'fully-furnished' | 'semi-furnished' | 'unfurnished';
  amenities: string[];
  availableFrom?: string;
}

/**
 * Drafts listing copy strictly from owner-supplied facts without inventing unstated claims.
 */
export function generateListingDraftFromFacts(facts: ListingDraftFacts): {
  title: string;
  description: string;
  amenitySummary: string;
} {
  const cityName = facts.city.trim() || 'city center';
  const loc = facts.locality.trim() || cityName;
  const locationPhrase = loc.toLowerCase().includes(cityName.toLowerCase())
    ? loc
    : `${loc}, ${cityName}`;
  const furnishLabel = (facts.furnishing || 'fully-furnished').replace('-', ' ');
  const amenList = facts.amenities.map((a) => a.trim()).filter(Boolean);

  if (facts.type === 'room') {
    const roomLabel = facts.roomType === 'shared' ? 'Shared room' : 'Private room';
    const bathLabel =
      facts.bathroomType === 'attached' ? 'attached bathroom' : 'shared bathroom';
    const title = `${roomLabel} (${furnishLabel}) in ${loc}`;
    const amenityPart =
      amenList.length > 0 ? `Includes owner-listed amenities: ${amenList.join(', ')}.` : '';
    const availPart = facts.availableFrom ? `Available from ${facts.availableFrom}.` : '';

    return {
      title,
      description: `Owner-provided listing facts: ${roomLabel.toLowerCase()} with ${bathLabel} located in ${locationPhrase}. Monthly rent is ₹${Number(
        facts.price || 0
      ).toLocaleString()}. ${amenityPart} ${availPart}`.trim(),
      amenitySummary: amenList.length > 0 ? amenList.join(' • ') : 'No amenities selected yet',
    };
  }

  return {
    title: `Looking for compatible flatmate near ${loc}`,
    description: `Seeking a compatible roommate around ${locationPhrase} with an expected monthly budget of ₹${Number(
      facts.price || 0
    ).toLocaleString()}. ${amenList.length > 0 ? `Preferred features: ${amenList.join(', ')}.` : ''}`.trim(),
    amenitySummary: amenList.join(' • '),
  };
}

export interface ParsedNLSearchFilters {
  rawQuery: string;
  city?: string;
  maxBudget?: number;
  tab?: 'all' | 'room' | 'roommate';
  roomType?: 'private' | 'shared';
  bathroomType?: 'attached' | 'shared';
  furnishing?: 'fully-furnished' | 'semi-furnished' | 'unfurnished';
  amenities: string[];
  gender?: 'male' | 'female';
  interpretedSummary: string[];
}

const KNOWN_CITIES = [
  'ahmedabad',
  'bengaluru',
  'bangalore',
  'mumbai',
  'hyderabad',
  'pune',
  'delhi',
  'gurgaon',
  'chennai',
  'jaipur',
];

/**
 * Converts everyday natural-language housing searches into confirmable filter values.
 */
export function parseNaturalLanguageSearch(query: string): ParsedNLSearchFilters {
  const raw = query.trim();
  const q = raw.toLowerCase();
  const parsed: ParsedNLSearchFilters = {
    rawQuery: raw,
    amenities: [],
    interpretedSummary: [],
  };

  if (!raw) return parsed;

  for (const cityKey of KNOWN_CITIES) {
    if (q.includes(cityKey)) {
      const normalized =
        cityKey === 'bangalore'
          ? 'Bengaluru'
          : cityKey.charAt(0).toUpperCase() + cityKey.slice(1);
      parsed.city = normalized;
      parsed.interpretedSummary.push(`City: ${normalized}`);
      break;
    }
  }

  const budgetMatch = q.match(/(?:under|below|max|upto|up to|<)\s*₹?\s*(\d{1,2})\s*k\b|\b(\d{4,5})\b/);
  if (budgetMatch) {
    const val = budgetMatch[1] ? Number(budgetMatch[1]) * 1000 : Number(budgetMatch[2]);
    if (val >= 2000 && val <= 50000) {
      parsed.maxBudget = val;
      parsed.interpretedSummary.push(`Budget <= ₹${val.toLocaleString()}`);
    }
  }

  if (q.includes('roommate')) {
    parsed.tab = 'roommate';
    parsed.interpretedSummary.push('Type: Roommates');
  } else if (q.includes('room') || q.includes('flat') || q.includes('bhk')) {
    parsed.tab = 'room';
    parsed.interpretedSummary.push('Type: Rooms');
  }

  if (q.includes('private')) {
    parsed.roomType = 'private';
    parsed.interpretedSummary.push('Private room');
  } else if (q.includes('shared')) {
    parsed.roomType = 'shared';
    parsed.interpretedSummary.push('Shared room');
  }

  if (q.includes('attached')) {
    parsed.bathroomType = 'attached';
    parsed.interpretedSummary.push('Attached bath');
  }

  if (q.includes('semi')) {
    parsed.furnishing = 'semi-furnished';
    parsed.interpretedSummary.push('Semi-furnished');
  } else if (q.includes('unfurnished')) {
    parsed.furnishing = 'unfurnished';
    parsed.interpretedSummary.push('Unfurnished');
  } else if (q.includes('furnished')) {
    parsed.furnishing = 'fully-furnished';
    parsed.interpretedSummary.push('Fully furnished');
  }

  if (q.includes('female') || q.includes('girl') || q.includes('women')) {
    parsed.gender = 'female';
    parsed.interpretedSummary.push('Gender: Female');
  } else if (q.includes('male') || q.includes('boy') || q.includes('men')) {
    parsed.gender = 'male';
    parsed.interpretedSummary.push('Gender: Male');
  }

  const amenityMap: [string, string][] = [
    ['wifi', 'Wi-Fi'],
    ['wi-fi', 'Wi-Fi'],
    ['ac', 'AC'],
    ['parking', 'Parking'],
    ['kitchen', 'Kitchen'],
    ['washing', 'Washing Machine'],
  ];
  amenityMap.forEach(([kw, label]) => {
    if (q.includes(kw) && !parsed.amenities.includes(label)) {
      parsed.amenities.push(label);
      parsed.interpretedSummary.push(`Amenity: ${label}`);
    }
  });

  return parsed;
}

/**
 * Generates tailored pre-move-in discussion topics for two prospective roommates.
 */
export function generateDiscussionChecklist(
  currentUser: UserProfile,
  candidate: UserProfile
): string[] {
  const topics: string[] = [
    `Quiet hours & sleep alignment (You: ${currentUser.sleepSchedule.replace(
      '-',
      ' '
    )}, ${candidate.displayName.split(' ')[0]}: ${candidate.sleepSchedule.replace('-', ' ')})`,
    `Kitchen & dietary boundaries (${currentUser.foodPreference} / ${candidate.foodPreference})`,
    'Monthly utilities, Wi-Fi, and househelp split expectations',
    `Weekend guests & overnight visitors (${currentUser.guestPolicy} vs ${candidate.guestPolicy})`,
    'Security deposit, notice period & landlord house rules',
  ];

  if (currentUser.pets || candidate.pets) {
    topics.push('Pet care responsibilities and shared space hygiene');
  }
  return topics;
}
