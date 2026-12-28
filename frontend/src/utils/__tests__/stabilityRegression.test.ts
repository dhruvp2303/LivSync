import { describe, it, expect } from 'vitest';
import { calculateExpenseSplits, isAuthorizedHouseholdMember } from '@/utils/householdPhase5';
import {
  applyPollVote,
  buildSmartNotifications,
  calculateProfileCompletion,
  DEFAULT_NOTIFICATION_PREFS,
} from '@/utils/communityPhase4';
import { parseNaturalLanguageSearch } from '@/utils/aiPhase6';
import { uploadMediaImage } from '@/services/storageService';
import { DEMO_USER } from '@/data/mockCandidates';
import { SEED_DEMO_HOUSEHOLDS } from '@/data/mockHouseholds';
import { SEED_COMMUNITY_POSTS } from '@/data/mockCommunityPosts';
import type { CommunityPostItem, HouseholdSpace } from '@/types';

describe('LivSync Stability & Bug-Fix Regressions', () => {
  it('splits household expenses evenly with exact integer remainder', () => {
    const splits = calculateExpenseSplits({
      totalAmount: 1000,
      splitMethod: 'equal',
      participants: [
        { userId: 'u1', displayName: 'A', role: 'owner', status: 'active' },
        { userId: 'u2', displayName: 'B', role: 'member', status: 'active' },
        { userId: 'u3', displayName: 'C', role: 'member', status: 'active' },
      ],
      paidByUserId: 'u1',
    });

    expect(splits.error).toBeNull();
    const total = splits.splits.reduce((acc, s) => acc + s.shareAmount, 0);
    expect(total).toBe(1000);
    expect(splits.splits.find((s) => s.memberUserId === 'u1')?.isSettled).toBe(true);
  });

  it('authorizes only active household members', () => {
    const hh: HouseholdSpace = {
      ...SEED_DEMO_HOUSEHOLDS[0],
      members: [
        { userId: 'u1', displayName: 'Owner', role: 'owner', status: 'active' },
        { userId: 'u2', displayName: 'Invited', role: 'member', status: 'invited' },
      ],
    };
    expect(isAuthorizedHouseholdMember(hh, 'u1')).toBe(true);
    expect(isAuthorizedHouseholdMember(hh, 'u2')).toBe(false);
  });

  it('updates community poll votes and respects notification preferences', () => {
    const post: CommunityPostItem = {
      ...(SEED_COMMUNITY_POSTS[0] as CommunityPostItem),
      id: 'p1',
      postType: 'poll',
      category: 'Community Poll',
      poll: {
        id: 'poll-1',
        votedOptionIndex: null,
        options: [
          { label: 'Koregaon Park', votes: 1 },
          { label: 'Baner', votes: 0 },
        ],
      },
    };

    const voted = applyPollVote(post, 1);
    expect(voted.poll?.votedOptionIndex).toBe(1);
    expect(voted.poll?.options[1].votes).toBe(1);

    const notifs = buildSmartNotifications({
      currentUser: DEMO_USER,
      prefs: { ...DEFAULT_NOTIFICATION_PREFS, unsubscribedAll: true },
      readIds: [],
      connectionRequests: [],
      savedIds: [],
      reminderEventIds: [],
      events: [],
      liveNotifications: [],
    });
    expect(notifs).toEqual([]);

    const completion = calculateProfileCompletion(DEMO_USER);
    expect(completion.percent).toBeGreaterThan(0);
  });

  it('parses natural language search queries into structured filters', () => {
    const parsed = parseNaturalLanguageSearch(
      'quiet furnished private room in Ahmedabad under 12000 with wifi'
    );
    expect(parsed.city).toBe('Ahmedabad');
    expect(parsed.maxBudget).toBe(12000);
    expect(parsed.roomType).toBe('private');
    expect(parsed.furnishing).toBe('fully-furnished');
    expect(parsed.amenities).toContain('Wi-Fi');
  });

  it('rejects empty and spoofed image files in storageService', async () => {
    const emptyFile = new File([], 'empty.jpg', { type: 'image/jpeg' });
    const emptyRes = await uploadMediaImage(emptyFile, {
      userId: 'u1',
      folder: 'avatars',
      isDemo: true,
    });
    expect(emptyRes.url).toBeNull();
    expect(emptyRes.error).toContain('empty');

    const spoofedFile = new File(['<html>not an image</html>'], 'evil.jpg', {
      type: 'image/jpeg',
    });
    const spoofRes = await uploadMediaImage(spoofedFile, {
      userId: 'u1',
      folder: 'chat',
      isDemo: true,
    });
    expect(spoofRes.url).toBeNull();
    expect(spoofRes.error).toContain('signature');
  });
});
