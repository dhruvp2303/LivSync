import type {
  AggregatedPlatformAnalytics,
  CommunityEvent,
  CommunityPostItem,
  HouseholdSpace,
  PlanTier,
  SubscriptionRecord,
  UserConnectionRequest,
  UserListingPost,
  UserProfile,
} from '@/types';

export interface SubscriptionPlanSpec {
  id: PlanTier;
  name: string;
  monthlyPriceInr: number;
  annualPriceInr: number;
  tagline: string;
  benefits: string[];
}

export const SUBSCRIPTION_PLANS: SubscriptionPlanSpec[] = [
  {
    id: 'free',
    name: 'Basic Free',
    monthlyPriceInr: 0,
    annualPriceInr: 0,
    tagline: 'Core roommate discovery, listings, and safe messaging',
    benefits: [
      'Smart Match discovery & interactive map',
      '1 active room/roommate listing & room visit requests',
      'Community feed, polls, events & 1 private household',
    ],
  },
  {
    id: 'plus',
    name: 'LivSync Plus',
    monthlyPriceInr: 199,
    annualPriceInr: 1799,
    tagline: 'Priority matching tools & unlimited comparisons',
    benefits: [
      'Unlimited roommate comparisons & AI compatibility insights',
      'Natural-language search & AI listing draft assistant',
      'Up to 5 active listings with full performance analytics',
    ],
  },
  {
    id: 'household_pro',
    name: 'Household Pro',
    monthlyPriceInr: 349,
    annualPriceInr: 3199,
    tagline: 'Built for multi-member flats & community hosts',
    benefits: [
      'Everything in LivSync Plus',
      'Unlimited private Household Spaces & export tools',
      'Verified host showcase & multi-flat analytics',
    ],
  },
];

/**
 * Checks whether a subscription provides valid active entitlement.
 */
export function hasActiveEntitlement(
  sub: SubscriptionRecord,
  requiredTier: PlanTier
): boolean {
  if (sub.status === 'cancelled' || sub.status === 'past_due') {
    return requiredTier === 'free';
  }
  const rank: Record<PlanTier, number> = { free: 0, plus: 1, household_pro: 2 };
  return rank[sub.planId] >= rank[requiredTier];
}

/**
 * Computes aggregated privacy-safe platform analytics for authorized admin/moderator views.
 */
export function computeAggregatedAnalytics(params: {
  profilesCount: number;
  completedProfilesCount: number;
  listingsCount: number;
  requests: UserConnectionRequest[];
  posts: CommunityPostItem[];
  events: CommunityEvent[];
  households: HouseholdSpace[];
}): AggregatedPlatformAnalytics {
  const acceptedCount = params.requests.filter((r) => r.status === 'accepted').length;
  const totalRequests = params.requests.length;

  return {
    totalRegisteredProfiles: params.profilesCount,
    profileCompletionRatePct:
      params.profilesCount > 0
        ? Math.round((params.completedProfilesCount / params.profilesCount) * 100)
        : 0,
    activeListingsCount: params.listingsCount,
    totalConnectionRequests: totalRequests,
    mutualMatchRatePct:
      totalRequests > 0 ? Math.round((acceptedCount / totalRequests) * 100) : 0,
    communityPostsCount: params.posts.length,
    upcomingEventsCount: params.events.length,
    activeHouseholdsCount: params.households.length,
  };
}

/**
 * Exports strictly the signed-in user's own authorized profile, listings, saved IDs,
 * and communication preferences — never exposing third-party private data.
 */
export function buildUserDataExport(params: {
  currentUser: UserProfile;
  userListings: UserListingPost[];
  savedIds: string[];
  subscription: SubscriptionRecord;
}): string {
  const payload = {
    exportedAt: new Date().toISOString(),
    account: {
      id: params.currentUser.id,
      displayName: params.currentUser.displayName,
      city: params.currentUser.city,
      intent: params.currentUser.intent,
      budget: params.currentUser.budget,
      moveInDate: params.currentUser.moveInDate ?? null,
      verificationStatus: params.currentUser.verificationStatus ?? 'unverified',
      privacySettings: params.currentUser.privacySettings ?? null,
      dealbreakers: params.currentUser.dealbreakers ?? null,
    },
    listings: params.userListings,
    savedProfileOrListingIds: params.savedIds,
    subscription: params.subscription,
  };
  return JSON.stringify(payload, null, 2);
}
