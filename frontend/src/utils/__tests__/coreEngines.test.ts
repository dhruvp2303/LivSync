import { describe, it, expect } from 'vitest';
import { calculateVibeMatch } from '@/utils/vibeEngine';
import { evaluateSwipeDecision, buildSwipeDeck } from '@/utils/matchingPhase3';
import { calculateRentBreakdown } from '@/utils/rentBreakdown';
import { resolveApproximateCoords } from '@/utils/geocode';
import { getPersonalityTheme } from '@/utils/personalityTheme';
import { DEMO_USER, SEED_CANDIDATES } from '@/data/mockCandidates';
import type { UserProfile } from '@/types';

describe('LivSync Core Engines', () => {
  it('calculates bounded compatibility scores and detects dealbreaker conflicts', () => {
    const candidate = SEED_CANDIDATES[0];
    const result = calculateVibeMatch(DEMO_USER, candidate);
    expect(result.vibeMatch.overallScore).toBeGreaterThanOrEqual(0);
    expect(result.vibeMatch.overallScore).toBeLessThanOrEqual(100);

    const strictNonSmoker: UserProfile = {
      ...DEMO_USER,
      smoking: false,
      dealbreakers: {
        strictNonSmoking: true,
        strictNoPets: false,
        strictBudgetCeiling: false,
        strictGenderMatch: false,
        strictMoveInWindow: false,
      },
    };
    const smokerCandidate: UserProfile = { ...candidate, smoking: true };
    const conflictRes = calculateVibeMatch(strictNonSmoker, smokerCandidate);
    expect(conflictRes.vibeMatch.dealbreakerConflicts.length).toBeGreaterThan(0);
  });

  it('enforces two-sided mutual match rule and filters excluded profiles from swipe deck', () => {
    const mutual = evaluateSwipeDecision('interested', 'u-1', ['u-1']);
    expect(mutual.isMutual).toBe(true);

    const oneSided = evaluateSwipeDecision('interested', 'u-2', ['u-1']);
    expect(oneSided.isMutual).toBe(false);

    const cards = SEED_CANDIDATES.slice(0, 3).map((profile) => ({
      profile,
      vibeMatch: calculateVibeMatch(DEMO_USER, profile).vibeMatch,
      isSaved: false,
      connectionStatus: 'none' as const,
      mutualInterests: [],
    }));

    const deck = buildSwipeDeck(cards, {
      interestedIds: [cards[0].profile.id],
      skippedIds: [],
      blockedIds: [cards[1].profile.id],
      connectedIds: [],
    });
    expect(deck.map((d) => d.profile.id)).toEqual([cards[2].profile.id]);
  });

  it('calculates transparent rent breakdown and tracks unknown recurring items', () => {
    const summary = calculateRentBreakdown({
      title: 'Test Room',
      locality: 'Navrangpura',
      rentPerPerson: 12000,
      deposit: 24000,
      maintenanceFee: 1500,
      utilitiesFee: null,
      internetFee: 500,
      otherCharges: null,
      roomType: 'private',
      bathroomType: 'attached',
      totalCapacity: 2,
      currentOccupants: 1,
      furnishing: 'fully-furnished',
      amenities: ['Wi-Fi'],
      photoUrls: [],
      description: 'Test',
      availableFrom: 'Immediate',
      minimumStay: '06 months',
    });

    expect(summary.estimatedMonthlyTotal).toBe(14000);
    expect(summary.initialMoveInTotal).toBe(38000);
    expect(summary.unknownRecurringItems).toContain('Electricity & water utilities');
  });

  it('applies privacy jitter so approximate coordinates differ from exact city center', () => {
    const coords = resolveApproximateCoords('listing-123', 'Ahmedabad', 'Navrangpura');
    expect(coords.lat).not.toBe(23.0365);
    expect(coords.lng).not.toBe(72.5611);
  });

  it('derives personality theme strictly from the profile owner interests', () => {
    expect(getPersonalityTheme({ interests: ['Music'], pets: false }).id).toBe('music');
    expect(getPersonalityTheme({ interests: ['Gardening'], pets: false }).id).toBe('plants');
    expect(getPersonalityTheme({ interests: [], pets: true }).id).toBe('pets');
  });
});
