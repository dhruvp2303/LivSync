import type {
  CommunityEvent,
  CommunityPostCategory,
  CommunityPostItem,
  NotificationPreferences,
  ProfileCompletionStep,
  ProfileCompletionSummary,
  SmartNotificationItem,
  UserConnectionRequest,
  UserProfile,
} from '@/types';
import type { AppNotification } from '@/services/liveDataService';

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  matchesAndRequests: true,
  messages: true,
  savedListingUpdates: true,
  eventReminders: true,
  communityActivity: true,
  inAppEnabled: true,
  emailEnabled: false,
  pushEnabled: false,
  unsubscribedAll: false,
};

/**
 * Calculates profile & lifestyle quiz completion progress using optional enriching sections.
 * Never pressures users to disclose private personal details.
 */
export function calculateProfileCompletion(user: UserProfile): ProfileCompletionSummary {
  const steps: ProfileCompletionStep[] = [
    {
      id: 'bio',
      label: 'Add a short bio & daily routine summary',
      benefit: 'Helps potential flatmates understand your expectations before messaging',
      completed: Boolean(user.bio && user.bio.trim().length >= 25),
      actionTarget: 'edit-profile',
    },
    {
      id: 'avatar',
      label: 'Add a clear profile photo (optional)',
      benefit: 'Builds initial confidence when sending room visit or connection requests',
      completed: Boolean(user.avatarUrl && user.avatarUrl.trim().length > 0),
      actionTarget: 'edit-profile',
    },
    {
      id: 'interests',
      label: 'Select at least 3 interests',
      benefit: 'Unlocks shared-interest badges and contextual conversation icebreakers',
      completed: user.interests.length >= 3,
      actionTarget: 'vibe-quiz',
    },
    {
      id: 'skills',
      label: 'Add household strengths or skills',
      benefit: 'Improves complementary roommate matching across cooking and chores',
      completed: user.skills.length >= 1,
      actionTarget: 'vibe-quiz',
    },
    {
      id: 'movein',
      label: 'Set target move-in date & stay length',
      benefit: 'Improves Move-in Availability Matching accuracy on Smart Match',
      completed: Boolean(user.moveInDate),
      actionTarget: 'trust-dealbreakers',
    },
    {
      id: 'dealbreakers',
      label: 'Review optional dealbreaker preferences',
      benefit: 'Automatically flags or filters incompatible smoking, pet, or budget fits',
      completed: Boolean(user.dealbreakers),
      actionTarget: 'trust-dealbreakers',
    },
  ];

  if (user.intent === 'has-place') {
    steps.push({
      id: 'room-info',
      label: 'Add full rent breakdown & availability dates',
      benefit: 'Shows transparent monthly costs on your listing card',
      completed: Boolean(user.roomInfo && user.roomInfo.locality && user.roomInfo.rentPerPerson > 0),
      actionTarget: 'create-listing',
    });
  }

  const completedCount = steps.filter((s) => s.completed).length;
  const totalCount = steps.length;
  const percent = Math.round((completedCount / totalCount) * 100);
  const nextRecommended = steps.find((s) => !s.completed) || null;

  return {
    percent,
    completedCount,
    totalCount,
    steps,
    nextRecommended,
  };
}

/**
 * Generates contextual, optional conversation starters based on shared interests,
 * room details, and move-in timing.
 */
export function generateConversationIcebreakers(
  currentUser: UserProfile,
  partner: UserProfile
): string[] {
  const starters: string[] = [];

  const mutualInterests = currentUser.interests.filter((i) => partner.interests.includes(i));
  if (mutualInterests.length > 0) {
    starters.push(
      `Hey ${partner.displayName.split(' ')[0]}! Notice we both enjoy ${mutualInterests
        .slice(0, 2)
        .join(' & ')} — how does your typical weekend look?`
    );
  }

  if (partner.intent === 'has-place' && partner.roomInfo) {
    starters.push(
      `Hi ${partner.displayName.split(' ')[0]}, I'm interested in the room in ${
        partner.roomInfo.locality.split(',')[0]
      }. Could you share what's included in utilities & when visits work?`
    );
  } else {
    starters.push(
      `Hi ${partner.displayName.split(' ')[0]}! Are you targeting specific neighborhoods in ${
        partner.city
      } for ${partner.moveInDate || 'your upcoming move-in'}?`
    );
  }

  if (currentUser.sleepSchedule === partner.sleepSchedule) {
    const scheduleLabel = partner.sleepSchedule.replace('-', ' ');
    const article = /^[aeiou]/i.test(scheduleLabel) ? 'an' : 'a';
    starters.push(
      `Looks like we both follow ${article} ${scheduleLabel} schedule! How do you usually split kitchen & quiet hours with flatmates?`
    );
  } else {
    starters.push(
      `Would you be free for a quick 10-minute call or video chat to compare our daily routines and guest preferences?`
    );
  }

  return starters.slice(0, 3);
}

/**
 * Enforces single-vote rule cleanly in memory / Demo Mode while keeping poll vote counts accurate.
 */
export function applyPollVote(
  post: CommunityPostItem,
  optionIndex: number
): CommunityPostItem {
  if (!post.poll) return post;
  if (post.poll.votedOptionIndex !== null) return post; // Already voted once
  if (optionIndex < 0 || optionIndex >= post.poll.options.length) return post;

  return {
    ...post,
    poll: {
      ...post.poll,
      votedOptionIndex: optionIndex,
      options: post.poll.options.map((opt, idx) =>
        idx === optionIndex ? { ...opt, votes: opt.votes + 1 } : opt
      ),
    },
  };
}

/**
 * Filters, sorts, and paginates community posts consistently.
 */
export function queryCommunityPosts(
  posts: CommunityPostItem[],
  options: {
    category?: CommunityPostCategory | 'all';
    city?: string;
    sortBy?: 'recent' | 'popular';
    savedOnly?: boolean;
    limit?: number;
  }
): CommunityPostItem[] {
  let list = [...posts];
  if (options.category && options.category !== 'all') {
    list = list.filter((p) => p.category === options.category);
  }
  if (options.city && options.city !== 'all') {
    list = list.filter((p) => p.city === options.city);
  }
  if (options.savedOnly) {
    list = list.filter((p) => p.isSaved);
  }

  list.sort((a, b) => {
    if (options.sortBy === 'popular') {
      return b.likesCount + b.comments.length - (a.likesCount + a.comments.length);
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return options.limit ? list.slice(0, options.limit) : list;
}

/**
 * Aggregates deduplicated Smart Notifications while honoring user preferences.
 */
export function buildSmartNotifications(params: {
  currentUser: UserProfile;
  prefs: NotificationPreferences;
  readIds: string[];
  connectionRequests: UserConnectionRequest[];
  savedIds: string[];
  reminderEventIds: string[];
  events: CommunityEvent[];
  liveNotifications: AppNotification[];
}): SmartNotificationItem[] {
  const {
    currentUser,
    prefs,
    readIds,
    connectionRequests,
    savedIds,
    reminderEventIds,
    events,
    liveNotifications,
  } = params;

  const list: SmartNotificationItem[] = [];
  const seenIds = new Set<string>();

  const pushUnique = (item: SmartNotificationItem) => {
    if (prefs.unsubscribedAll || seenIds.has(item.id) || !prefs[item.category]) return;
    seenIds.add(item.id);
    list.push(item);
  };

  if (prefs.matchesAndRequests) {
    const pendingReceived = connectionRequests.filter(
      (r) => r.direction === 'received' && r.status === 'pending'
    );
    if (pendingReceived.length > 0) {
      pushUnique({
        id: `notif-pending-reqs-${pendingReceived.length}`,
        category: 'matchesAndRequests',
        title: `${pendingReceived.length} incoming roommate request${
          pendingReceived.length > 1 ? 's' : ''
        }`,
        subtitle: `Review compatibility and accept or respond in Connections.`,
        linkPage: 'connections',
        isRead: readIds.includes(`notif-pending-reqs-${pendingReceived.length}`),
        createdAt: pendingReceived[0].createdAt,
      });
    }

    pushUnique({
      id: `notif-daily-smart-${currentUser.city}`,
      category: 'matchesAndRequests',
      title: `Daily Match Suggestions updated in ${currentUser.city || 'your area'}`,
      subtitle: 'Fresh picks tailored to your budget, lifestyle, and move-in timing.',
      linkPage: 'discover',
      isRead: readIds.includes(`notif-daily-smart-${currentUser.city}`),
      createdAt: new Date().toISOString(),
    });
  }

  if (prefs.eventReminders) {
    reminderEventIds.forEach((evId) => {
      const ev = events.find((e) => e.id === evId);
      if (!ev) return;
      const nid = `notif-event-reminder-${ev.id}`;
      pushUnique({
        id: nid,
        category: 'eventReminders',
        title: `Reminder set: ${ev.title}`,
        subtitle: `${ev.dateLabel}, ${ev.timeLabel} at ${ev.locality}`,
        linkPage: 'groups',
        eventId: ev.id,
        isRead: readIds.includes(nid),
        createdAt: new Date().toISOString(),
      });
    });
  }

  if (prefs.savedListingUpdates && savedIds.length > 0) {
    const nid = `notif-saved-summary-${savedIds.length}`;
    pushUnique({
      id: nid,
      category: 'savedListingUpdates',
      title: `${savedIds.length} saved item${savedIds.length > 1 ? 's' : ''} ready to compare`,
      subtitle: 'Compare up to 3 shortlisted profiles side-by-side in Saved.',
      linkPage: 'saved',
      isRead: readIds.includes(nid),
      createdAt: new Date().toISOString(),
    });
  }

  liveNotifications.forEach((n) => {
    const category =
      n.linkPage === 'connections'
        ? 'messages'
        : n.linkPage === 'groups'
        ? 'communityActivity'
        : 'matchesAndRequests';
    pushUnique({
      id: n.id,
      category,
      title: n.title,
      subtitle: n.body,
      linkPage: n.linkPage,
      isRead: n.isRead || readIds.includes(n.id),
      createdAt: n.createdAt,
    });
  });

  return list;
}
