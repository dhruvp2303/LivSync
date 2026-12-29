import { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import { SplashPage } from '@/pages/SplashPage';
import { WelcomePage } from '@/pages/WelcomePage';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { IntentSelectPage } from '@/pages/IntentSelectPage';
import { ProfileSetupPage, type ProfileData } from '@/pages/ProfileSetupPage';
import { VibeQuizPage, type VibeData } from '@/pages/VibeQuizPage';
import { DiscoverPage } from '@/pages/DiscoverPage';
import { AppLayout, type DiscoverCategoryTab, type DiscoverMode } from '@/components/layout/AppLayout';
import { CreatePostModal } from '@/components/modals/CreatePostModal';
import { EventDetailModal } from '@/components/modals/EventDetailModal';
import { CompareRoommatesModal } from '@/components/modals/CompareRoommatesModal';
import { NotificationCenterModal } from '@/components/modals/NotificationCenterModal';
import { FeedbackModal } from '@/components/modals/FeedbackModal';
import { SubscriptionModal } from '@/components/modals/SubscriptionModal';
import { CityPickerModal } from '@/components/modals/CityPickerModal';

const SavedPage = lazy(() =>
  import('@/pages/SavedPage').then((m) => ({ default: m.SavedPage }))
);
const ConnectionsPage = lazy(() =>
  import('@/pages/ConnectionsPage').then((m) => ({ default: m.ConnectionsPage }))
);

const ProfileDetailPage = lazy(() =>
  import('@/pages/ProfileDetailPage').then((m) => ({ default: m.ProfileDetailPage }))
);
const GroupsPage = lazy(() =>
  import('@/pages/GroupsPage').then((m) => ({ default: m.GroupsPage }))
);
const ProfilePage = lazy(() =>
  import('@/pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const DownloadPage = lazy(() =>
  import('@/pages/DownloadPage').then((m) => ({ default: m.DownloadPage }))
);
const DesignSystemPreview = lazy(() =>
  import('@/pages/DesignSystemPreview').then((m) => ({ default: m.DesignSystemPreview }))
);
const LegalCenterPage = lazy(() =>
  import('@/pages/LegalCenterPage').then((m) => ({ default: m.LegalCenterPage }))
);
import type { LegalTab } from '@/pages/LegalCenterPage';
import { CookieConsentBanner } from '@/components/modals/CookieConsentBanner';
import { CallModal, type ActiveCallContext } from '@/components/modals/CallModal';
import { PageSkeleton } from '@/components/ui/Skeleton';
const AIAssistantModal = lazy(() =>
  import('@/components/modals/AIAssistantModal').then((m) => ({ default: m.AIAssistantModal }))
);
const OperationsConsoleModal = lazy(() =>
  import('@/components/admin/OperationsConsoleModal').then((m) => ({
    default: m.OperationsConsoleModal,
  }))
);
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import {
  addCommunityCommentInDb,
  addHouseholdChecklistItemInDb,
  addHouseholdGroceryInDb,
  addHouseholdMemberInDb,
  clearSkippedSwipesInDb,
  createCommunityEventInDb,
  createCommunityPostInDb,
  createHouseholdAnnouncementInDb,
  createHouseholdExpenseInDb,
  createHouseholdInDb,
  createLivingGroupInDb,
  createVisitInDb,
  deleteConversationForUserInDb,
  deleteListingInDb,
  deleteMatchSwipeInDb,
  deleteRequestInDb,
  ensurePublishedDeviceKey,
  fetchAuditLogsFromDb,
  fetchActiveIncomingCallsFromDb,
  fetchBlockedIdsFromDb,
  fetchChatThreadsFromDb,
  fetchCommunityPostsFromDb,
  fetchDailySuggestionStatesFromDb,
  fetchDataRequestsFromDb,
  fetchEventRemindersFromDb,
  fetchEventsFromDb,
  fetchFeedbackFromDb,
  fetchHouseholdsFromDb,
  fetchListingPerformanceFromDb,
  fetchLiveCandidatesFromDb,
  fetchLiveListingsFromDb,
  fetchLivingGroupsFromDb,
  fetchMatchSwipesFromDb,
  fetchModerationReportsFromDb,
  fetchNotificationPrefsFromDb,
  fetchNotificationsFromDb,
  fetchOlderMessagesFromDb,
  fetchRequestsFromDb,
  fetchSavedIdsFromDb,
  fetchSubscriptionFromDb,
  fetchUserRoleFromDb,
  fetchVisitsFromDb,
  fetchVisiblePresenceFromDb,
  initiateCallSessionInDb,
  mapDbToUserProfile,
  markConversationDeliveredInDb,
  markConversationReadInDb,
  markNotificationsReadInDb,
  recordListingAnalyticsEventInDb,
  recordMatchSwipeInDb,
  resolveReportWithAuditInDb,
  rotateAndPublishDeviceKey,
  saveHouseholdAgreementInDb,
  saveNotificationPrefsInDb,
  saveUserProfileAndPreferences,
  sendMessageInDb,
  sendPresenceHeartbeatInDb,
  sendRequestInDb,
  submitDataRequestInDb,
  submitFeedbackInDb,
  submitReportInDb,
  submitVerificationInDb,
  toggleBlockUserInDb,
  toggleHouseholdChecklistItemInDb,
  deleteHouseholdChecklistItemInDb,
  deleteHouseholdChoreInDb,
  deleteHouseholdExpenseInDb,
  deleteHouseholdGroceryInDb,
  toggleEventReminderInDb,
  toggleEventRsvpInDb,
  toggleExpenseSplitSettledInDb,
  toggleHouseholdChoreStatusInDb,
  toggleHouseholdGroceryInDb,
  toggleJoinGroupInDb,
  updateLastSeenInDb,
  togglePostLikeInDb,
  togglePostSaveInDb,
  toggleSavedInDb,
  updateFeedbackStatusInDb,
  updateRequestStatusInDb,
  updateSubscriptionInDb,
  updateVisitStatusInDb,
  upsertDailySuggestionStateInDb,
  upsertHouseholdChoreInDb,
  upsertListingInDb,
  voteCommunityPollInDb,
  type AppNotification,
} from '@/services/liveDataService';
import { calculateVibeMatch } from '@/utils/vibeEngine';
import { evaluateSwipeDecision, getTodayDateKey } from '@/utils/matchingPhase3';
import {
  applyPollVote,
  buildSmartNotifications,
  calculateProfileCompletion,
  DEFAULT_NOTIFICATION_PREFS,
} from '@/utils/communityPhase4';
import {
  buildUserDataExport,
  computeAggregatedAnalytics,
} from '@/utils/platformPhase6';
import {
  createClientMessageId,
  dequeueOfflineMessage,
  enqueueOfflineMessage,
  listOfflineMessages,
} from '@/utils/offlineMessageQueue';
import { SEED_EVENTS } from '@/data/mockEvents';
import { SEED_COMMUNITY_POSTS } from '@/data/mockCommunityPosts';
import { SEED_DEMO_HOUSEHOLDS } from '@/data/mockHouseholds';
import type { AuthPage, Page } from '@/types/navigation';
import type {
  AdminAuditLogEntry,
  CandidateCard,
  ChatMessage,
  ChatThread,
  CommunityEvent,
  CommunityPostCategory,
  CommunityPostItem,
  CommunityPostType,
  DataRequestItem,
  EnergyLevel,
  FeedbackSubmissionItem,
  FoodPreference,
  GuestPolicy,
  HouseholdAnnouncement,
  HouseholdChecklistItem,
  HouseholdChore,
  HouseholdExpense,
  HouseholdGroceryItem,
  HouseholdSpace,
  Interest,
  ListingPerformanceMetric,
  LivingGroupItem,
  NoisePreference,
  NotificationPreferences,
  PersonalityTrait,
  PlatformRole,
  RoommateAgreementData,
  SafetyReport,
  Skill,
  SleepSchedule,
  SocialStyle,
  SubscriptionRecord,
  SwipeDecision,
  UserConnectionRequest,
  UserIntent,
  UserListingPost,
  UserProfile,
  VerificationRequestItem,
  VisitRequest,
  WorkStyle,
} from '@/types';

import { DEMO_USER, SEED_CANDIDATES } from '@/data/mockCandidates';

const DEMO_INCOMING_INTERESTED_IDS = ['user-aarav', 'user-priya', 'user-ananya'];

const DEMO_STORAGE_KEYS = [
  'livsync_current_user',
  'livsync_saved_ids',
  'livsync_rsvp_events',
  'livsync_user_listings',
  'livsync_connection_requests',
  'livsync_chat_threads',
  'livsync_living_groups',
  'livsync_joined_groups',
  'livsync_blocked_ids',
  'livsync_visit_requests',
  'livsync_reports',
  'livsync_verifications',
  'livsync_swipe_interested',
  'livsync_swipe_skipped',
  'livsync_daily_dismissed',
  'livsync_compare_ids',
  'livsync_community_posts',
  'livsync_custom_events',
  'livsync_event_reminders',
  'livsync_notification_prefs',
  'livsync_households',
  'livsync_audit_logs',
  'livsync_feedback',
  'livsync_listing_metrics',
  'livsync_data_requests',
  'livsync_subscription',
];

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function buildInitialDemoThreads(): ChatThread[] {
  const first = SEED_CANDIDATES.find((c) => c.intent === 'has-place') || SEED_CANDIDATES[0];
  const second = SEED_CANDIDATES.find((c) => c.intent === 'seeking-room') || SEED_CANDIDATES[1];

  return [
    {
      profile: first,
      online: true,
      messages: [
        {
          id: 'm1',
          sender: 'me',
          text: 'Hi! Could you share more details about the private room and monthly utilities?',
          time: '10:21 AM',
        },
        {
          id: 'm2',
          sender: 'them',
          text: `Hello! Thanks for reaching out. Rent is ₹${(
            first.roomInfo?.rentPerPerson ?? first.budget
          ).toLocaleString()}/month including high-speed Wi-Fi and society maintenance.`,
          time: '10:23 AM',
        },
        {
          id: 'm3',
          sender: 'me',
          text: 'That sounds great! When would be a good time to visit and meet?',
          time: '10:24 AM',
        },
        {
          id: 'm4',
          sender: 'them',
          text: 'Anytime after 6 PM today works! Would you like to hop on a quick call?',
          time: '10:25 AM',
        },
      ],
    },
    {
      profile: second,
      online: false,
      messages: [
        {
          id: 'm5',
          sender: 'them',
          text: `Hey! Saw we had a strong vibe match in ${second.city}. Still looking around Navrangpura?`,
          time: 'Yesterday',
        },
      ],
    },
  ];
}

function buildInitialDemoRequests(): UserConnectionRequest[] {
  const aarav = SEED_CANDIDATES.find((c) => c.id === 'user-aarav') || SEED_CANDIDATES[0];
  const priya = SEED_CANDIDATES.find((c) => c.id === 'user-priya') || SEED_CANDIDATES[1];
  return [
    {
      id: 'req-demo-1',
      profile: aarav,
      direction: 'received',
      status: 'pending',
      message:
        'Hey! Our morning schedule and cleanliness preferences align really well. Want to team up for a 2BHK in Navrangpura?',
      createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
    },
    {
      id: 'req-demo-2',
      profile: priya,
      direction: 'received',
      status: 'pending',
      message:
        'Looking at a sunlit 3BHK near Commerce Six Roads this weekend — would you like to join the flat tour?',
      createdAt: new Date(Date.now() - 3600000 * 14).toISOString(),
    },
  ];
}

const INITIAL_LIVING_GROUPS: LivingGroupItem[] = [
  {
    id: 'group-ahmedabad-tech',
    name: 'Ahmedabad Tech & Design Cohort',
    city: 'Ahmedabad',
    locality: 'Navrangpura & SG Highway',
    maxSize: 4,
    budgetMin: 15000,
    budgetMax: 25000,
    compatibilityScore: 88,
    description:
      '3 professionals with clean habits, daytime working hours, and ₹15k–₹25k budget seeking a 3BHK flat near SG Highway.',
    tags: ['₹15k–₹25k Budget', 'Professionals', 'Quiet Hours: 11 PM', 'High Cleanliness'],
    members: [
      { name: 'Rohan Verma', occupation: 'Product Designer', vibeScore: 94 },
      { name: 'Priya Patel', occupation: 'Architecture Student', vibeScore: 89 },
      { name: 'Vikram Joshi', occupation: 'Frontend Engineer', vibeScore: 86 },
    ],
  },
  {
    id: 'group-bengaluru-indiranagar',
    name: 'Indiranagar Early-Bird Founders',
    city: 'Bengaluru',
    locality: 'Indiranagar & Domlur',
    maxSize: 3,
    budgetMin: 14000,
    budgetMax: 20000,
    compatibilityScore: 91,
    description:
      '2 product/data folks looking for a 3rd organized flatmate for a gated 3BHK walking distance from Indiranagar Metro.',
    tags: ['₹14k–₹20k Budget', 'Early Bird', 'Fiber Wi-Fi', 'Vegetarian Kitchen'],
    members: [
      { name: 'Ananya Iyer', occupation: 'Senior Data Scientist', vibeScore: 92 },
      { name: 'Ishaan Roy', occupation: 'DevOps Architect', vibeScore: 88 },
    ],
  },
];

const INITIAL_LISTINGS: UserListingPost[] = [
  {
    id: 'user-post-sample-1',
    type: 'room',
    status: 'active',
    title: 'Single private room in sunny apt.',
    description: 'Bright furnished room with balcony, AC, and shared modular kitchen.',
    city: 'Ahmedabad',
    locality: 'Navrangpura, Block 2',
    price: 9500,
    deposit: 15000,
    bedrooms: 2,
    furnishing: 'fully-furnished',
    amenities: ['Wi-Fi', 'AC', 'Furniture', 'Washing Machine'],
    photoUrl:
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=900&auto=format&fit=crop&q=80',
    availableFrom: 'Immediate',
    minimumStay: '06 months',
    createdAt: new Date().toISOString(),
  },
];

export default function App() {
  const {
    user: sbUser,
    profile: sbProfile,
    preferences: sbPrefs,
    loading: authLoading,
    isPasswordRecovery,
    clearPasswordRecovery,
    signOut,
    deleteCurrentAccount,
  } = useAuth();
  const [recoveryPassword, setRecoveryPassword] = useState('');
  const [recoveryConfirm, setRecoveryConfirm] = useState('');
  const [recoveryStatus, setRecoveryStatus] = useState('');
  const [recoverySaving, setRecoverySaving] = useState(false);

  const [isDownloadView, setIsDownloadView] = useState(
    () =>
      typeof window !== 'undefined' &&
      (window.location.pathname.includes('download') || window.location.hash.includes('download'))
  );
  const [isDesignSystemView, setIsDesignSystemView] = useState(
    () => typeof window !== 'undefined' && window.location.hash.includes('design-system')
  );
  const getLegalTabFromHash = (hash: string): LegalTab | null => {
    const clean = hash.replace(/^#\/?/, '').toLowerCase();
    if (clean === 'legal' || clean === 'privacy') return 'privacy';
    if (clean === 'cookies') return 'cookies';
    if (clean === 'terms') return 'terms';
    if (clean === 'community-guidelines') return 'community';
    if (clean === 'safety') return 'safety';
    if (clean === 'deletion') return 'deletion';
    if (clean === 'contact') return 'contact';
    return null;
  };
  const [legalTab, setLegalTab] = useState<LegalTab | null>(() =>
    typeof window !== 'undefined' ? getLegalTabFromHash(window.location.hash) : null
  );

  useEffect(() => {
    const handleUrlChange = () => {
      setIsDownloadView(
        window.location.pathname.includes('download') ||
          window.location.hash.includes('download')
      );
      setIsDesignSystemView(window.location.hash.includes('design-system'));
      setLegalTab(getLegalTabFromHash(window.location.hash));
    };

    window.addEventListener('popstate', handleUrlChange);
    window.addEventListener('hashchange', handleUrlChange);
    return () => {
      window.removeEventListener('popstate', handleUrlChange);
      window.removeEventListener('hashchange', handleUrlChange);
    };
  }, []);

  // Show the 2s responsive splash on fresh visits to root "/" even when logged in;
  // skip it when reloading directly on a specific tab hash like "#saved".
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const hash = window.location.hash.replace('#', '').toLowerCase();
    const validPages: Page[] = ['discover', 'saved', 'connections', 'groups', 'profile'];
    return !validPages.includes(hash as Page);
  });

  // Navigation states
  const [authPage, setAuthPage] = useState<AuthPage>('welcome');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [mainPage, setMainPage] = useState<Page>(() => {
    if (typeof window === 'undefined') return 'discover';
    const hash = window.location.hash.replace('#', '').toLowerCase();
    const validPages: Page[] = ['discover', 'saved', 'connections', 'groups', 'profile'];
    return validPages.includes(hash as Page) ? (hash as Page) : 'discover';
  });
  const [selectedCandidate, setSelectedCandidate] = useState<CandidateCard | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<CommunityEvent | null>(null);
  const [isCreatePostOpen, setIsCreatePostOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<UserListingPost | null>(null);
  const [initialChatProfile, setInitialChatProfile] = useState<UserProfile | null>(null);
  const [initialChatPrompt, setInitialChatPrompt] = useState<string | null>(null);
  const [sessionRestored, setSessionRestored] = useState(false);

  // Live Supabase Data States
  const [liveCandidates, setLiveCandidates] = useState<UserProfile[]>([]);
  const [liveActiveListings, setLiveActiveListings] = useState<(UserListingPost & { userId?: string })[]>([]);
  const [liveEvents, setLiveEvents] = useState<CommunityEvent[]>([]);
  const [liveNotifications, setLiveNotifications] = useState<AppNotification[]>([]);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [syncBannerError, setSyncBannerError] = useState<string | null>(null);

  // Persisted User & Demo App State
  const [currentUser, setCurrentUser] = useState<UserProfile>(() =>
    loadStorage<UserProfile>('livsync_current_user', DEMO_USER)
  );
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    loadStorage<string[]>('livsync_saved_ids', [])
  );
  const [rsvpEventIds, setRsvpEventIds] = useState<string[]>(() =>
    loadStorage<string[]>('livsync_rsvp_events', [])
  );
  const [userListings, setUserListings] = useState<UserListingPost[]>(() =>
    loadStorage<UserListingPost[]>('livsync_user_listings', INITIAL_LISTINGS)
  );
  const [connectionRequests, setConnectionRequests] = useState<UserConnectionRequest[]>(() =>
    loadStorage<UserConnectionRequest[]>('livsync_connection_requests', buildInitialDemoRequests())
  );
  const [chatThreads, setChatThreads] = useState<ChatThread[]>(() =>
    loadStorage<ChatThread[]>('livsync_chat_threads', buildInitialDemoThreads())
  );
  const [livingGroups, setLivingGroups] = useState<LivingGroupItem[]>(() =>
    loadStorage<LivingGroupItem[]>('livsync_living_groups', INITIAL_LIVING_GROUPS)
  );
  const [joinedGroupIds, setJoinedGroupIds] = useState<string[]>(() =>
    loadStorage<string[]>('livsync_joined_groups', [])
  );
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([]);
  const [blockedIds, setBlockedIds] = useState<string[]>(() =>
    loadStorage<string[]>('livsync_blocked_ids', [])
  );
  const [visitRequests, setVisitRequests] = useState<VisitRequest[]>(() =>
    loadStorage<VisitRequest[]>('livsync_visit_requests', [])
  );
  const [safetyReports, setSafetyReports] = useState<SafetyReport[]>(() =>
    loadStorage<SafetyReport[]>('livsync_reports', [])
  );
  const [verificationRequests, setVerificationRequests] = useState<VerificationRequestItem[]>(() =>
    loadStorage<VerificationRequestItem[]>('livsync_verifications', [])
  );

  // Phase 3 State (Swipe-to-Match, Daily Match Suggestions, Compare Roommates)
  const [interestedIds, setInterestedIds] = useState<string[]>(() =>
    loadStorage<string[]>('livsync_swipe_interested', [])
  );
  const [skippedIds, setSkippedIds] = useState<string[]>(() =>
    loadStorage<string[]>('livsync_swipe_skipped', [])
  );
  const [incomingInterestedIds, setIncomingInterestedIds] = useState<string[]>(
    DEMO_INCOMING_INTERESTED_IDS
  );
  const [dismissedDailyByDate, setDismissedDailyByDate] = useState<Record<string, string[]>>(() =>
    loadStorage<Record<string, string[]>>('livsync_daily_dismissed', {})
  );
  const [compareIds, setCompareIds] = useState<string[]>(() =>
    loadStorage<string[]>('livsync_compare_ids', []).filter(
      (id) => id !== 'user-post-sample-1' && id !== DEMO_USER.id
    )
  );
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [mutualMatchProfile, setMutualMatchProfile] = useState<UserProfile | null>(null);

  // Phase 4 State (Community Feed, Polls, Events, Reminders, Smart Notifications)
  const [communityPosts, setCommunityPosts] = useState<CommunityPostItem[]>(() =>
    loadStorage<CommunityPostItem[]>('livsync_community_posts', SEED_COMMUNITY_POSTS)
  );
  const [customEvents, setCustomEvents] = useState<CommunityEvent[]>(() =>
    loadStorage<CommunityEvent[]>('livsync_custom_events', [])
  );
  const [reminderEventIds, setReminderEventIds] = useState<string[]>(() =>
    loadStorage<string[]>('livsync_event_reminders', [])
  );
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPreferences>(() =>
    loadStorage<NotificationPreferences>('livsync_notification_prefs', DEFAULT_NOTIFICATION_PREFS)
  );
  const [isNotificationCenterOpen, setIsNotificationCenterOpen] = useState(false);

  // Phase 5 State (Private Households, Expenses, Chores, Groceries, Checklists, Agreements)
  const [households, setHouseholds] = useState<HouseholdSpace[]>(() =>
    loadStorage<HouseholdSpace[]>('livsync_households', SEED_DEMO_HOUSEHOLDS)
  );

  // Phase 6 State (AI Assistant, Role-Gated Ops Console, Feedback, Data Rights, Billing)
  const [actorRole, setActorRole] = useState<PlatformRole>('user');
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogEntry[]>(() =>
    loadStorage<AdminAuditLogEntry[]>('livsync_audit_logs', [])
  );
  const [listingMetrics, setListingMetrics] = useState<ListingPerformanceMetric[]>(() =>
    loadStorage<ListingPerformanceMetric[]>('livsync_listing_metrics', [])
  );
  const [groupsInitialTab, setGroupsInitialTab] = useState<'feed' | 'events' | 'groups' | 'home'>(
    'feed'
  );
  const [feedbackItems, setFeedbackItems] = useState<FeedbackSubmissionItem[]>(() =>
    loadStorage<FeedbackSubmissionItem[]>('livsync_feedback', [])
  );
  const [dataRequests, setDataRequests] = useState<DataRequestItem[]>(() =>
    loadStorage<DataRequestItem[]>('livsync_data_requests', [])
  );
  const [subscription, setSubscription] = useState<SubscriptionRecord>(() =>
    loadStorage<SubscriptionRecord>('livsync_subscription', {
      planId: 'free',
      status: 'active',
      billingCycle: 'monthly',
      provider: 'none',
      cancelAtPeriodEnd: false,
    })
  );
  const [isAIAssistantOpen, setIsAIAssistantOpen] = useState(false);
  const [isOpsConsoleOpen, setIsOpsConsoleOpen] = useState(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [isSubscriptionOpen, setIsSubscriptionOpen] = useState(false);
  const [selectedCityFilter, setSelectedCityFilter] = useState<string>('all');
  const [isCityPickerOpen, setIsCityPickerOpen] = useState(false);
  const [discoverTab, setDiscoverTab] = useState<DiscoverCategoryTab>('all');
  const [discoverViewMode, setDiscoverViewMode] = useState<DiscoverMode>('list');
  const [discoverSearch, setDiscoverSearch] = useState('');

  // Restore active Supabase session automatically on reload
  useEffect(() => {
    if (authLoading || sessionRestored) return;
    setSessionRestored(true);
    if (sbUser) {
      if (sbProfile && sbProfile.profile_complete) {
        const mapped = mapDbToUserProfile(sbProfile, sbPrefs, {
          email: sbUser.email,
          isDemo: false,
        });
        setCurrentUser(mapped);
        setIsAuthenticated(true);
        setMainPage('discover');
      } else if (!sbProfile?.auth_setup_complete) {
        setAuthPage('register');
      } else {
        setPendingBasic({
          displayName: sbProfile?.display_name || sbUser.email?.split('@')[0] || '',
          age: sbProfile?.age ?? 23,
          gender: sbProfile?.gender ?? 'male',
          city: sbProfile?.city || 'Ahmedabad',
          occupation: sbProfile?.occupation || '',
          bio: sbProfile?.bio || '',
          avatarUrl: sbProfile?.avatar_url || '',
        });
        setAuthPage('intent-select');
      }
    } else if (localStorage.getItem('livsync_demo_active') === '1') {
      const hash = window.location.hash.replace('#', '').toLowerCase();
      const validPages: Page[] = ['discover', 'saved', 'connections', 'groups', 'profile'];
      if (validPages.includes(hash as Page)) {
        setCurrentUser((prev) => ({ ...prev, isDemo: true }));
        setIsAuthenticated(true);
        setMainPage(hash as Page);
      } else {
        // Fresh visit to root "/" should show Splash -> Welcome landing page
        localStorage.removeItem('livsync_demo_active');
      }
    }
  }, [authLoading, sessionRestored, sbUser, sbProfile, sbPrefs]);

  const syncSeqRef = useRef(0);

  // Load live Supabase data whenever authenticated as a real account
  const syncLiveWorkspace = useCallback(async (uid: string) => {
    const seq = ++syncSeqRef.current;
    setLiveLoading(true);
    setLiveError(null);
    try {
      const todayKey = getTodayDateKey();
      const [
        candRes,
        listRes,
        savedRes,
        groupsRes,
        eventsRes,
        notifsRes,
        blockedRes,
        visitsRes,
        swipesRes,
        dailyRes,
        remindersRes,
        notifPrefsRes,
      ] = await Promise.all([
        fetchLiveCandidatesFromDb(uid),
        fetchLiveListingsFromDb(uid),
        fetchSavedIdsFromDb(uid),
        fetchLivingGroupsFromDb(uid),
        fetchEventsFromDb(uid),
        fetchNotificationsFromDb(uid),
        fetchBlockedIdsFromDb(uid),
        fetchVisitsFromDb(uid),
        fetchMatchSwipesFromDb(uid),
        fetchDailySuggestionStatesFromDb(uid, todayKey),
        fetchEventRemindersFromDb(uid),
        fetchNotificationPrefsFromDb(uid),
      ]);

      if (seq !== syncSeqRef.current) return;
      if (candRes.error || listRes.error) setLiveError(candRes.error || listRes.error);
      setLiveCandidates(candRes.profiles);
      setUserListings(listRes.listings);
      setLiveActiveListings(listRes.allActiveListings);
      setSavedIds(savedRes);
      setLivingGroups(groupsRes.groups);
      setJoinedGroupIds(groupsRes.joinedIds);
      setLiveEvents(eventsRes.events);
      setRsvpEventIds(eventsRes.rsvpIds);
      setLiveNotifications(notifsRes);
      setBlockedIds(blockedRes);
      setVisitRequests(visitsRes);
      setInterestedIds(swipesRes.interestedIds);
      setSkippedIds(swipesRes.skippedIds);
      setIncomingInterestedIds(swipesRes.incomingInterestedIds);
      setDismissedDailyByDate((prev) => ({ ...prev, [todayKey]: dailyRes.dismissedIds }));
      setReminderEventIds(remindersRes);
      if (notifPrefsRes) setNotificationPrefs(notifPrefsRes);

      const [reqs, threads, postsRes, hhRes, roleRes, metricsRes, fbRes, drRes, subRes] =
        await Promise.all([
          fetchRequestsFromDb(uid, candRes.profiles),
          fetchChatThreadsFromDb(uid, candRes.profiles),
          fetchCommunityPostsFromDb(uid, candRes.profiles),
          fetchHouseholdsFromDb(uid),
          fetchUserRoleFromDb(uid),
          fetchListingPerformanceFromDb(uid),
          fetchFeedbackFromDb(uid),
          fetchDataRequestsFromDb(uid),
          fetchSubscriptionFromDb(uid),
        ]);
      if (seq !== syncSeqRef.current) return;
      setConnectionRequests(reqs);
      setChatThreads(threads);
      setCommunityPosts(postsRes);
      setHouseholds(hhRes);
      setActorRole(roleRes);
      setListingMetrics(metricsRes);
      setFeedbackItems(fbRes);
      setDataRequests(drRes);
      if (subRes) setSubscription(subRes);

      if (roleRes === 'admin' || roleRes === 'moderator') {
        const [modReports, logs] = await Promise.all([
          fetchModerationReportsFromDb(),
          fetchAuditLogsFromDb(),
        ]);
        if (seq !== syncSeqRef.current) return;
        setSafetyReports(modReports);
        setAuditLogs(logs);
      }
    } catch (err) {
      if (seq === syncSeqRef.current) {
        setLiveError(err instanceof Error ? err.message : 'Unable to sync live workspace.');
      }
    } finally {
      if (seq === syncSeqRef.current) {
        setLiveLoading(false);
      }
    }
  }, []);

  const liveCandidatesRef = useRef<UserProfile[]>([]);
  liveCandidatesRef.current = liveCandidates;
  const demoReplyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (demoReplyTimerRef.current) window.clearTimeout(demoReplyTimerRef.current);
    };
  }, []);

  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);
  const [serverPresenceMap, setServerPresenceMap] = useState<
    Record<string, { isOnline: boolean; lastSeenAt: string | null }>
  >({});
  const presenceDeviceIdRef = useRef<string>(
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `dev-${Date.now()}`
  );
  const [typingProfileIds, setTypingProfileIds] = useState<string[]>([]);
  const [myE2eeFingerprint, setMyE2eeFingerprint] = useState<string | null>(null);
  const [activeCall, setActiveCall] = useState<ActiveCallContext | null>(null);
  const activeCallRef = useRef<ActiveCallContext | null>(null);
  activeCallRef.current = activeCall;
  const chatThreadsRef = useRef<ChatThread[]>(chatThreads);
  chatThreadsRef.current = chatThreads;
  const realtimeChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const typingTimersRef = useRef<Record<string, number>>({});

  useEffect(() => {
    if (isAuthenticated && !currentUser.isDemo && currentUser.id) {
      syncLiveWorkspace(currentUser.id);
    }
  }, [isAuthenticated, currentUser.isDemo, currentUser.id, syncLiveWorkspace]);

  // Flush queued offline messages and refresh threads upon reconnect / foreground
  useEffect(() => {
    if (!isAuthenticated || currentUser.isDemo || !currentUser.id) return;
    const uid = currentUser.id;

    const flushOfflineQueue = async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      const queued = await listOfflineMessages(uid);
      if (queued.length === 0) return;
      for (const item of queued) {
        const res = await sendMessageInDb(uid, item.recipientId, item.text, {
          clientMessageId: item.clientMessageId,
          imageUrl: item.imageUrl,
          attachmentType: item.attachmentType,
          attachmentMime: item.attachmentMime,
          attachmentSize: item.attachmentSize,
        });
        if (!res.error) {
          await dequeueOfflineMessage(item.clientMessageId);
        }
      }
      const threads = await fetchChatThreadsFromDb(uid, liveCandidatesRef.current);
      setChatThreads(threads);
    };

    const presenceDeviceId = presenceDeviceIdRef.current;

    const handleVisibilityOrOnline = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void sendPresenceHeartbeatInDb(presenceDeviceId, 'online');
        void updateLastSeenInDb(uid);
        void flushOfflineQueue();
      } else if (document.visibilityState === 'hidden') {
        void sendPresenceHeartbeatInDb(presenceDeviceId, 'away');
      }
    };

    const handlePageHide = () => {
      void sendPresenceHeartbeatInDb(presenceDeviceId, 'offline');
    };

    void sendPresenceHeartbeatInDb(presenceDeviceId, 'online');
    const heartbeatTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void sendPresenceHeartbeatInDb(presenceDeviceId, 'online');
      }
      const peerIds = chatThreadsRef.current.map((t) => t.profile.id);
      if (peerIds.length > 0) {
        void fetchVisiblePresenceFromDb(peerIds).then((map) => {
          if (Object.keys(map).length > 0) setServerPresenceMap(map);
        });
      }
    }, 25_000);

    void ensurePublishedDeviceKey(uid).then((info) => {
      if (info?.fingerprint) setMyE2eeFingerprint(info.fingerprint);
    });
    void fetchActiveIncomingCallsFromDb(uid).then((calls) => {
      if (calls.length > 0 && !activeCallRef.current) {
        const incoming = calls[0];
        const peer =
          liveCandidatesRef.current.find((p) => p.id === incoming.callerId) ||
          chatThreadsRef.current.find((t) => t.profile.id === incoming.callerId)?.profile;
        if (peer) {
          setActiveCall({
            callId: incoming.id,
            direction: 'incoming',
            callType: incoming.callType,
            peer,
            initialStatus: 'ringing',
          });
        }
      }
    });
    void updateLastSeenInDb(uid);
    void flushOfflineQueue();

    window.addEventListener('online', handleVisibilityOrOnline);
    window.addEventListener('pagehide', handlePageHide);
    document.addEventListener('visibilitychange', handleVisibilityOrOnline);
    return () => {
      window.clearInterval(heartbeatTimer);
      void sendPresenceHeartbeatInDb(presenceDeviceId, 'offline');
      window.removeEventListener('online', handleVisibilityOrOnline);
      window.removeEventListener('pagehide', handlePageHide);
      document.removeEventListener('visibilitychange', handleVisibilityOrOnline);
    };
  }, [isAuthenticated, currentUser.isDemo, currentUser.id]);

  // Live Supabase Realtime subscriptions for incoming messages, receipts, presence, typing, requests & notifications
  useEffect(() => {
    if (!isAuthenticated || currentUser.isDemo || !currentUser.id) return;
    const uid = currentUser.id;
    const channel = supabase
      .channel(`livsync-live-${uid}`, {
        config: { presence: { key: uid } },
      })
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        setOnlineUserIds(Object.keys(state));
      })
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        const senderId = (payload as { senderId?: string })?.senderId;
        if (!senderId || senderId === uid) return;
        setTypingProfileIds((prev) => (prev.includes(senderId) ? prev : [...prev, senderId]));
        if (typingTimersRef.current[senderId]) {
          window.clearTimeout(typingTimersRef.current[senderId]);
        }
        typingTimersRef.current[senderId] = window.setTimeout(() => {
          setTypingProfileIds((prev) => prev.filter((id) => id !== senderId));
        }, 3500);
      })
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        async (payload) => {
          const row = payload.new as { conversation_id?: string; sender_id?: string };
          if (row?.conversation_id && row?.sender_id && row.sender_id !== uid) {
            await markConversationDeliveredInDb(row.conversation_id);
          }
          const threads = await fetchChatThreadsFromDb(uid, liveCandidatesRef.current);
          setChatThreads(threads);
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'messages' },
        async () => {
          const threads = await fetchChatThreadsFromDb(uid, liveCandidatesRef.current);
          setChatThreads(threads);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'roommate_requests' },
        async () => {
          const reqs = await fetchRequestsFromDb(uid, liveCandidatesRef.current);
          setConnectionRequests(reqs);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${uid}`,
        },
        async () => {
          const notifs = await fetchNotificationsFromDb(uid);
          setLiveNotifications(notifs);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'call_sessions',
          filter: `callee_id=eq.${uid}`,
        },
        (payload) => {
          const row = payload.new as {
            id: string;
            caller_id: string;
            call_type: 'audio' | 'video';
            status: string;
          };
          if (!row || row.status !== 'ringing') return;
          if (activeCallRef.current) return; // Prevent duplicate ringing while already in a call
          const peer =
            liveCandidatesRef.current.find((p) => p.id === row.caller_id) ||
            chatThreadsRef.current.find((t) => t.profile.id === row.caller_id)?.profile;
          if (peer) {
            setActiveCall({
              callId: row.id,
              direction: 'incoming',
              callType: row.call_type,
              peer,
              initialStatus: 'ringing',
            });
          }
        }
      )
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({ user_id: uid, online_at: new Date().toISOString() });
        }
      });

    realtimeChannelRef.current = channel;
    const timersMap = typingTimersRef.current;

    return () => {
      realtimeChannelRef.current = null;
      Object.values(timersMap).forEach((t) => window.clearTimeout(t));
      supabase.removeChannel(channel);
    };
  }, [isAuthenticated, currentUser.isDemo, currentUser.id]);

  // Persist Demo Mode slices locally only when in Demo Mode
  useEffect(() => {
    if (!currentUser.isDemo) return;
    try {
      localStorage.setItem('livsync_current_user', JSON.stringify(currentUser));
      localStorage.setItem('livsync_saved_ids', JSON.stringify(savedIds));
      localStorage.setItem('livsync_rsvp_events', JSON.stringify(rsvpEventIds));
      localStorage.setItem('livsync_user_listings', JSON.stringify(userListings));
      localStorage.setItem('livsync_connection_requests', JSON.stringify(connectionRequests));
      localStorage.setItem('livsync_chat_threads', JSON.stringify(chatThreads));
      localStorage.setItem('livsync_living_groups', JSON.stringify(livingGroups));
      localStorage.setItem('livsync_joined_groups', JSON.stringify(joinedGroupIds));
      localStorage.setItem('livsync_blocked_ids', JSON.stringify(blockedIds));
      localStorage.setItem('livsync_visit_requests', JSON.stringify(visitRequests));
      localStorage.setItem('livsync_reports', JSON.stringify(safetyReports));
      localStorage.setItem('livsync_verifications', JSON.stringify(verificationRequests));
      localStorage.setItem('livsync_swipe_interested', JSON.stringify(interestedIds));
      localStorage.setItem('livsync_swipe_skipped', JSON.stringify(skippedIds));
      localStorage.setItem('livsync_daily_dismissed', JSON.stringify(dismissedDailyByDate));
      localStorage.setItem('livsync_compare_ids', JSON.stringify(compareIds));
      localStorage.setItem('livsync_community_posts', JSON.stringify(communityPosts));
      localStorage.setItem('livsync_custom_events', JSON.stringify(customEvents));
      localStorage.setItem('livsync_event_reminders', JSON.stringify(reminderEventIds));
      localStorage.setItem('livsync_notification_prefs', JSON.stringify(notificationPrefs));
      localStorage.setItem('livsync_households', JSON.stringify(households));
      localStorage.setItem('livsync_audit_logs', JSON.stringify(auditLogs));
      localStorage.setItem('livsync_feedback', JSON.stringify(feedbackItems));
      localStorage.setItem('livsync_listing_metrics', JSON.stringify(listingMetrics));
      localStorage.setItem('livsync_data_requests', JSON.stringify(dataRequests));
      localStorage.setItem('livsync_subscription', JSON.stringify(subscription));
    } catch { /* ignore */ }
  }, [
    currentUser,
    savedIds,
    rsvpEventIds,
    userListings,
    connectionRequests,
    chatThreads,
    livingGroups,
    joinedGroupIds,
    blockedIds,
    visitRequests,
    safetyReports,
    verificationRequests,
    interestedIds,
    skippedIds,
    dismissedDailyByDate,
    compareIds,
    communityPosts,
    customEvents,
    reminderEventIds,
    notificationPrefs,
    households,
    auditLogs,
    feedbackItems,
    listingMetrics,
    dataRequests,
    subscription,
  ]);

  const trackListingMetric = useCallback(
    (listingId: string, ownerId: string | undefined, eventType: 'view' | 'save' | 'inquiry') => {
      setListingMetrics((prev) => {
        const idx = prev.findIndex((m) => m.listingId === listingId);
        if (idx === -1) {
          return [
            ...prev,
            {
              listingId,
              views: eventType === 'view' ? 1 : 0,
              saves: eventType === 'save' ? 1 : 0,
              inquiries: eventType === 'inquiry' ? 1 : 0,
            },
          ];
        }
        return prev.map((m, i) =>
          i === idx
            ? {
                ...m,
                views: m.views + (eventType === 'view' ? 1 : 0),
                saves: m.saves + (eventType === 'save' ? 1 : 0),
                inquiries: m.inquiries + (eventType === 'inquiry' ? 1 : 0),
              }
            : m
        );
      });
      if (!currentUser.isDemo && ownerId) {
        void recordListingAnalyticsEventInDb(listingId, ownerId, eventType);
      }
    },
    [currentUser.isDemo]
  );

  // Onboarding temporary state
  const [pendingIntent, setPendingIntent] = useState<UserIntent>('seeking-room');
  const [pendingBasic, setPendingBasic] = useState<ProfileData | null>(null);

  // ── Handlers ─────────────────────────────────────────────────
  const handleToggleSave = async (id: string) => {
    const shouldSave = !savedIds.includes(id);
    setSavedIds((prev) => (shouldSave ? [...prev, id] : prev.filter((item) => item !== id)));

    if (shouldSave) {
      const matchedPost = [...userListings, ...liveActiveListings].find((l) => l.id === id);
      const candidatePool = currentUser.isDemo
        ? [...liveCandidates, ...SEED_CANDIDATES]
        : liveCandidates;
      const matchedHost = candidatePool.find(
        (p) => p.id === id && p.intent === 'has-place'
      );
      if (matchedPost || matchedHost) {
        trackListingMetric(
          id,
          matchedHost?.id || (matchedPost ? currentUser.id : undefined),
          'save'
        );
      }
    }

    if (!currentUser.isDemo && sbUser) {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
      if (isUuid) {
        const { error } = await toggleSavedInDb(sbUser.id, id, shouldSave);
        if (error) {
          setSyncBannerError(error);
          setSavedIds((prev) => (shouldSave ? prev.filter((x) => x !== id) : [...prev, id]));
        }
      }
    }
  };

  const handleToggleRsvp = async (eventId: string) => {
    const shouldRsvp = !rsvpEventIds.includes(eventId);
    setRsvpEventIds((prev) =>
      shouldRsvp ? [...prev, eventId] : prev.filter((id) => id !== eventId)
    );
    if (!currentUser.isDemo && sbUser) {
      const { error } = await toggleEventRsvpInDb(eventId, sbUser.id, shouldRsvp);
      if (error) {
        setSyncBannerError(error);
        setRsvpEventIds((prev) =>
          shouldRsvp ? prev.filter((id) => id !== eventId) : [...prev, eventId]
        );
      }
    }
  };

  const handleSaveOrPublishListing = async (post: UserListingPost) => {
    if (!currentUser.isDemo && sbUser) {
      const { post: savedPost, error } = await upsertListingInDb(sbUser.id, post);
      if (error || !savedPost) {
        setSyncBannerError(error || 'Unable to save listing to Supabase.');
        return;
      }
      await syncLiveWorkspace(sbUser.id);
      setEditingPost(null);
      return;
    }

    setUserListings((prev) => {
      const exists = prev.some((item) => item.id === post.id);
      if (exists) {
        return prev.map((item) => (item.id === post.id ? post : item));
      }
      return [post, ...prev];
    });
    setEditingPost(null);
  };

  const handleToggleListingStatus = async (id: string) => {
    const target = userListings.find((item) => item.id === id);
    if (!target) return;
    const nextPost: UserListingPost = {
      ...target,
      status: target.status === 'active' ? 'draft' : 'active',
    };
    if (!currentUser.isDemo && sbUser) {
      const { error } = await upsertListingInDb(sbUser.id, nextPost);
      if (error) {
        setSyncBannerError(error);
        return;
      }
      await syncLiveWorkspace(sbUser.id);
      return;
    }
    setUserListings((prev) => prev.map((item) => (item.id === id ? nextPost : item)));
  };

  const handleDeleteListing = async (id: string) => {
    if (!currentUser.isDemo && sbUser) {
      const { error } = await deleteListingInDb(id);
      if (error) {
        setSyncBannerError(error);
        return;
      }
      await syncLiveWorkspace(sbUser.id);
      return;
    }
    setUserListings((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSendConnectionRequest = async (profile: UserProfile, customMessage?: string) => {
    const msg =
      customMessage ||
      (profile.intent === 'has-place'
        ? `Hi ${profile.displayName.split(' ')[0]}, I'd love to schedule a room visit!`
        : `Hi ${profile.displayName.split(' ')[0]}, our lifestyles match well — let's connect!`);

    if (!currentUser.isDemo && sbUser) {
      const { id, error } = await sendRequestInDb(sbUser.id, profile.id, msg);
      if (error || !id) {
        setSyncBannerError(error || 'Unable to send connection request.');
        return;
      }
      await syncLiveWorkspace(sbUser.id);
      return;
    }

    setConnectionRequests((prev) => {
      if (prev.some((r) => r.profile.id === profile.id)) return prev;
      return [
        {
          id: `req-${Date.now()}`,
          profile,
          direction: 'sent',
          status: 'pending',
          message: msg,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ];
    });
  };

  const handleCancelOrDeclineRequest = async (requestId: string) => {
    if (!currentUser.isDemo && sbUser) {
      const { error } = await deleteRequestInDb(requestId);
      if (error) {
        setSyncBannerError(error);
        return;
      }
      await syncLiveWorkspace(sbUser.id);
      return;
    }
    setConnectionRequests((prev) => prev.filter((r) => r.id !== requestId));
  };

  const handleAcceptRequest = async (requestId: string) => {
    if (!currentUser.isDemo && sbUser) {
      const { error } = await updateRequestStatusInDb(requestId, 'accepted');
      if (error) {
        setSyncBannerError(error);
        return;
      }
      const req = connectionRequests.find((r) => r.id === requestId);
      if (req) {
        await sendMessageInDb(
          sbUser.id,
          req.profile.id,
          'Thanks for connecting! Let us coordinate a quick call or visit.'
        );
      }
      await syncLiveWorkspace(sbUser.id);
      return;
    }

    let acceptedProfile: UserProfile | null = null;
    setConnectionRequests((prev) =>
      prev.map((r) => {
        if (r.id === requestId) {
          acceptedProfile = r.profile;
          return { ...r, status: 'accepted' };
        }
        return r;
      })
    );
    if (acceptedProfile) {
      const target = acceptedProfile as UserProfile;
      setChatThreads((prev) => {
        if (prev.some((t) => t.profile.id === target.id)) return prev;
        return [
          {
            profile: target,
            online: true,
            messages: [
              {
                id: `acc-${Date.now()}`,
                sender: 'them',
                text: `Thanks for connecting! Let's plan a quick call or apartment visit.`,
                time: 'Just now',
              },
            ],
          },
          ...prev,
        ];
      });
    }
  };

  const handleOpenOrCreateChat = useCallback(
    (profile: UserProfile, initialPrompt?: string) => {
      setChatThreads((prev) => {
        if (prev.some((t) => t.profile.id === profile.id)) return prev;
        return [
          {
            profile,
            online: Boolean(currentUser.isDemo),
            messages: currentUser.isDemo
              ? [
                  {
                    id: `welcome-${Date.now()}`,
                    sender: 'them',
                    text: `Hi ${currentUser.displayName.split(' ')[0]}! Feel free to ask anything about living preferences or schedule a visit.`,
                    time: 'Just now',
                  },
                ]
              : [],
          },
          ...prev,
        ];
      });
      setInitialChatProfile(profile);
      setInitialChatPrompt(initialPrompt || null);
      setSelectedCandidate(null);
      setMainPage('connections');
    },
    [currentUser.displayName, currentUser.isDemo]
  );

  const handleSendMessage = async (
    profileId: string,
    text: string,
    imageUrl?: string,
    attachmentOptions?: {
      attachmentType?: 'image' | 'audio' | 'video';
      attachmentMime?: string;
      attachmentSize?: number;
      encryptedAttachmentMeta?: ChatMessage['encryptedAttachmentMeta'];
      retryClientMessageId?: string;
    }
  ) => {
    const clientMessageId = attachmentOptions?.retryClientMessageId || createClientMessageId();
    const nowIso = new Date().toISOString();
    const now = new Date(nowIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const outgoing: ChatMessage = {
      id: clientMessageId,
      clientMessageId,
      sender: 'me',
      text,
      time: now,
      createdAt: nowIso,
      status: 'sending',
      imageUrl,
      attachmentType: attachmentOptions?.attachmentType,
      attachmentMime: attachmentOptions?.attachmentMime,
      attachmentSize: attachmentOptions?.attachmentSize,
      encryptedAttachmentMeta: attachmentOptions?.encryptedAttachmentMeta,
    };

    const candidatePool = currentUser.isDemo
      ? [...liveCandidates, ...SEED_CANDIDATES]
      : liveCandidates;
    const hostCandidate = candidatePool.find(
      (p) => p.id === profileId && p.intent === 'has-place'
    );
    if (hostCandidate) {
      trackListingMetric(hostCandidate.id, profileId, 'inquiry');
    }

    if (!currentUser.isDemo && sbUser) {
      setChatThreads((prev) =>
        prev.map((t) => {
          if (t.profile.id !== profileId) return t;
          const exists = t.messages.some((m) => m.clientMessageId === clientMessageId || m.id === clientMessageId);
          return {
            ...t,
            messages: exists
              ? t.messages.map((m) =>
                  m.clientMessageId === clientMessageId || m.id === clientMessageId
                    ? { ...m, status: 'sending' }
                    : m
                )
              : [...t.messages, outgoing],
          };
        })
      );

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        await enqueueOfflineMessage({
          clientMessageId,
          senderId: sbUser.id,
          recipientId: profileId,
          text,
          imageUrl,
          attachmentType: attachmentOptions?.attachmentType,
          attachmentMime: attachmentOptions?.attachmentMime,
          attachmentSize: attachmentOptions?.attachmentSize,
          createdAt: nowIso,
          retryCount: 0,
        });
        return;
      }

      const res = await sendMessageInDb(sbUser.id, profileId, text, {
        clientMessageId,
        imageUrl,
        attachmentType: attachmentOptions?.attachmentType,
        attachmentMime: attachmentOptions?.attachmentMime,
        attachmentSize: attachmentOptions?.attachmentSize,
        encryptedAttachmentMeta: attachmentOptions?.encryptedAttachmentMeta,
      });

      if (res.error) {
        setSyncBannerError(res.error);
        await enqueueOfflineMessage({
          clientMessageId,
          senderId: sbUser.id,
          recipientId: profileId,
          text,
          imageUrl,
          attachmentType: attachmentOptions?.attachmentType,
          attachmentMime: attachmentOptions?.attachmentMime,
          attachmentSize: attachmentOptions?.attachmentSize,
          createdAt: nowIso,
          retryCount: 1,
        });
        setChatThreads((prev) =>
          prev.map((t) =>
            t.profile.id === profileId
              ? {
                  ...t,
                  messages: t.messages.map((m) =>
                    m.clientMessageId === clientMessageId || m.id === clientMessageId
                      ? { ...m, status: 'failed' }
                      : m
                  ),
                }
              : t
          )
        );
      } else {
        await dequeueOfflineMessage(clientMessageId);
        setChatThreads((prev) =>
          prev.map((t) =>
            t.profile.id === profileId
              ? {
                  ...t,
                  conversationId: res.conversationId || t.conversationId,
                  messages: t.messages.map((m) =>
                    m.clientMessageId === clientMessageId || m.id === clientMessageId
                      ? {
                          ...m,
                          id: res.messageId || m.id,
                          createdAt: res.createdAt || m.createdAt,
                          isEncrypted: res.isEncrypted,
                          status: 'sent',
                        }
                      : m
                  ),
                }
              : t
          )
        );
      }
      return;
    }

    let targetName = 'Roommate';
    setChatThreads((prev) =>
      prev.map((t) => {
        if (t.profile.id === profileId) {
          targetName = t.profile.displayName.split(' ')[0];
          return { ...t, messages: [...t.messages, outgoing] };
        }
        return t;
      })
    );

    if (demoReplyTimerRef.current) window.clearTimeout(demoReplyTimerRef.current);
    demoReplyTimerRef.current = window.setTimeout(() => {
      setChatThreads((prev) =>
        prev.map((t) =>
          t.profile.id === profileId
            ? {
                ...t,
                messages: [
                  ...t.messages,
                  {
                    id: `reply-${Date.now()}`,
                    sender: 'them',
                    text: `Sounds great! Let me know what time works best for you to visit or chat. — ${targetName}`,
                    time: new Date().toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    }),
                  },
                ],
              }
            : t
        )
      );
    }, 850);
  };

  const handleToggleJoinGroup = async (groupId: string) => {
    const shouldJoin = !joinedGroupIds.includes(groupId);
    setJoinedGroupIds((prev) =>
      shouldJoin ? [...prev, groupId] : prev.filter((id) => id !== groupId)
    );
    if (!currentUser.isDemo && sbUser) {
      const { error } = await toggleJoinGroupInDb(groupId, sbUser.id, shouldJoin);
      if (error) {
        setSyncBannerError(error);
        setJoinedGroupIds((prev) =>
          shouldJoin ? prev.filter((id) => id !== groupId) : [...prev, groupId]
        );
      }
    }
  };

  const handleCreateGroup = async (group: LivingGroupItem) => {
    if (!currentUser.isDemo && sbUser) {
      const { error } = await createLivingGroupInDb(sbUser.id, group);
      if (error) {
        setSyncBannerError(error);
        return;
      }
      await syncLiveWorkspace(sbUser.id);
      return;
    }
    setLivingGroups((prev) => [group, ...prev]);
    setJoinedGroupIds((prev) => [...prev, group.id]);
  };

  // ── Phase 2 Handlers (Visits, Trust, Safety, Blocking) ───────
  const handleBlockUser = async (targetProfile: UserProfile) => {
    const prevBlocked = blockedIds;
    setBlockedIds((prev) => (prev.includes(targetProfile.id) ? prev : [...prev, targetProfile.id]));
    setSelectedCandidate(null);
    if (!currentUser.isDemo && sbUser) {
      const { error } = await toggleBlockUserInDb(sbUser.id, targetProfile.id, true);
      if (error) {
        setSyncBannerError(error);
        setBlockedIds(prevBlocked);
      }
    }
  };

  const handleUnblockUser = async (userId: string) => {
    const prevBlocked = blockedIds;
    setBlockedIds((prev) => prev.filter((id) => id !== userId));
    if (!currentUser.isDemo && sbUser) {
      const { error } = await toggleBlockUserInDb(sbUser.id, userId, false);
      if (error) {
        setSyncBannerError(error);
        setBlockedIds(prevBlocked);
      }
    }
  };

  const handleSubmitReport = async (
    targetType: SafetyReport['targetType'],
    targetId: string,
    targetName: string,
    reason: string,
    details: string
  ) => {
    const newReport: SafetyReport = {
      id: `rep-${Date.now()}`,
      targetType,
      targetId,
      targetName,
      reason,
      details,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    setSafetyReports((prev) => [newReport, ...prev]);
    if (!currentUser.isDemo && sbUser) {
      const { error } = await submitReportInDb(sbUser.id, {
        targetType,
        targetId,
        targetName,
        reason,
        details,
      });
      if (error) setSyncBannerError(error);
    }
  };

  const handleScheduleVisit = async (
    candidateProfile: UserProfile,
    data: { visitMode: 'in-person' | 'virtual'; proposedSlot: string; note: string }
  ) => {
    const visitDraft: VisitRequest = {
      id: `visit-${Date.now()}`,
      listingId: candidateProfile.id,
      listingTitle: candidateProfile.roomInfo?.locality || `${candidateProfile.displayName}'s Room`,
      requesterId: currentUser.id,
      requesterName: currentUser.displayName,
      ownerId: candidateProfile.id,
      ownerName: candidateProfile.displayName,
      visitMode: data.visitMode,
      proposedSlot: data.proposedSlot,
      note: data.note,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    setVisitRequests((prev) => [visitDraft, ...prev]);
    trackListingMetric(visitDraft.listingId, candidateProfile.id, 'inquiry');

    if (!currentUser.isDemo && sbUser) {
      const { id, error } = await createVisitInDb(sbUser.id, {
        listingId: visitDraft.listingId,
        listingTitle: visitDraft.listingTitle,
        requesterId: sbUser.id,
        requesterName: currentUser.displayName,
        ownerId: candidateProfile.id,
        ownerName: candidateProfile.displayName,
        visitMode: data.visitMode,
        proposedSlot: data.proposedSlot,
        note: data.note,
      });
      if (error) {
        setSyncBannerError(error);
      } else if (id) {
        setVisitRequests((prev) => prev.map((v) => (v.id === visitDraft.id ? { ...v, id } : v)));
      }
    }
  };

  const handleUpdateVisitStatus = async (visitId: string, status: VisitRequest['status']) => {
    setVisitRequests((prev) => prev.map((v) => (v.id === visitId ? { ...v, status } : v)));
    if (!currentUser.isDemo && sbUser) {
      const { error } = await updateVisitStatusInDb(visitId, status);
      if (error) setSyncBannerError(error);
    }
  };

  const handleSubmitVerification = async (
    entityType: 'profile' | 'listing',
    targetId: string,
    targetName: string,
    data: { verificationType: string; evidenceUrl: string; notes: string }
  ) => {
    const newVerif: VerificationRequestItem = {
      id: `verif-${Date.now()}`,
      entityType,
      targetId,
      targetName,
      verificationType: data.verificationType,
      evidenceUrl: data.evidenceUrl,
      notes: data.notes,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    const prevUserStatus = currentUser.verificationStatus;
    const prevUserLevel = currentUser.verificationLevel;
    const targetListing = userListings.find((l) => l.id === targetId);

    setVerificationRequests((prev) => [newVerif, ...prev]);

    if (entityType === 'profile') {
      setCurrentUser((prev) => ({
        ...prev,
        verificationStatus: 'pending',
        verificationLevel: `${data.verificationType} (Pending Review)`,
      }));
    } else {
      setUserListings((prev) =>
        prev.map((l) =>
          l.id === targetId
            ? {
                ...l,
                verificationStatus: 'pending',
                verificationLevel: `${data.verificationType} (Pending Review)`,
              }
            : l
        )
      );
    }

    if (!currentUser.isDemo && sbUser) {
      const { error } = await submitVerificationInDb(sbUser.id, {
        entityType,
        targetId,
        targetName,
        verificationType: data.verificationType,
        evidenceUrl: data.evidenceUrl,
        notes: data.notes,
      });
      if (error) {
        setSyncBannerError(error);
        setVerificationRequests((prev) => prev.filter((v) => v.id !== newVerif.id));
        if (entityType === 'profile') {
          setCurrentUser((prev) => ({
            ...prev,
            verificationStatus: prevUserStatus,
            verificationLevel: prevUserLevel,
          }));
        } else if (targetListing) {
          setUserListings((prev) =>
            prev.map((l) =>
              l.id === targetId
                ? {
                    ...l,
                    verificationStatus: targetListing.verificationStatus,
                    verificationLevel: targetListing.verificationLevel,
                  }
                : l
            )
          );
        }
      }
    }
  };

  // ── Phase 3 Handlers (Swipe, Daily Suggestions, Compare) ─────
  const handleSwipeDecision = async (candidate: CandidateCard, decision: SwipeDecision) => {
    const targetId = candidate.profile.id;

    if (decision === 'skip') {
      setSkippedIds((prev) => (prev.includes(targetId) ? prev : [...prev, targetId]));
      setInterestedIds((prev) => prev.filter((id) => id !== targetId));
    } else {
      setInterestedIds((prev) => (prev.includes(targetId) ? prev : [...prev, targetId]));
      setSkippedIds((prev) => prev.filter((id) => id !== targetId));
    }

    if (!currentUser.isDemo && sbUser) {
      const { isMutual, error } = await recordMatchSwipeInDb(sbUser.id, targetId, decision);
      if (error) {
        setSyncBannerError(error);
        return;
      }
      if (isMutual) {
        setMutualMatchProfile(candidate.profile);
        await syncLiveWorkspace(sbUser.id);
      }
      return;
    }

    // Demo Mode: reciprocal interest comes strictly from incoming pending requests / curated mutuals
    const demoIncoming = [
      ...connectionRequests
        .filter((r) => r.direction === 'received')
        .map((r) => r.profile.id),
      ...incomingInterestedIds,
    ];
    const result = evaluateSwipeDecision(decision, targetId, demoIncoming);

    if (decision === 'interested') {
      if (result.isMutual) {
        setMutualMatchProfile(candidate.profile);
        setConnectionRequests((prev) => {
          const exists = prev.some((r) => r.profile.id === targetId);
          if (exists) {
            return prev.map((r) =>
              r.profile.id === targetId ? { ...r, status: 'accepted' } : r
            );
          }
          return [
            {
              id: `req-${Date.now()}`,
              profile: candidate.profile,
              direction: 'received',
              status: 'accepted',
              message: 'Mutual match via Swipe-to-Match!',
              createdAt: new Date().toISOString(),
            },
            ...prev,
          ];
        });
      } else {
        setConnectionRequests((prev) => {
          if (prev.some((r) => r.profile.id === targetId)) return prev;
          return [
            {
              id: `req-${Date.now()}`,
              profile: candidate.profile,
              direction: 'sent',
              status: 'pending',
              message: 'Expressed interest via Swipe-to-Match',
              createdAt: new Date().toISOString(),
            },
            ...prev,
          ];
        });
      }
    }
  };

  const handleUndoSwipe = async (targetId: string) => {
    const wasSkipped = skippedIds.includes(targetId);
    const wasInterested = interestedIds.includes(targetId);
    setSkippedIds((prev) => prev.filter((id) => id !== targetId));
    setInterestedIds((prev) => prev.filter((id) => id !== targetId));
    if (!currentUser.isDemo && sbUser) {
      const { error } = await deleteMatchSwipeInDb(sbUser.id, targetId);
      if (error) {
        setSyncBannerError(error);
        if (wasSkipped) setSkippedIds((prev) => [...prev, targetId]);
        if (wasInterested) setInterestedIds((prev) => [...prev, targetId]);
      }
    }
  };

  const handleResetSkippedSwipes = async () => {
    setSkippedIds([]);
    if (!currentUser.isDemo && sbUser) {
      const { error } = await clearSkippedSwipesInDb(sbUser.id);
      if (error) setSyncBannerError(error);
    }
  };

  const handleDismissDailySuggestion = async (targetId: string) => {
    const todayKey = getTodayDateKey();
    setDismissedDailyByDate((prev) => {
      const current = prev[todayKey] || [];
      if (current.includes(targetId)) return prev;
      return { ...prev, [todayKey]: [...current, targetId] };
    });
    if (!currentUser.isDemo && sbUser) {
      const { error } = await upsertDailySuggestionStateInDb(
        sbUser.id,
        todayKey,
        targetId,
        'dismissed'
      );
      if (error) setSyncBannerError(error);
    }
  };

  const handleToggleCompare = (profileId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(profileId)) return prev.filter((id) => id !== profileId);
      if (prev.length >= 3) {
        return [...prev.slice(1), profileId];
      }
      return [...prev, profileId];
    });
  };

  // ── Phase 4 Handlers (Community Feed, Polls, Events, Reminders, Notifications) ──
  const handleCreateCommunityPost = async (payload: {
    postType: CommunityPostType;
    category: CommunityPostCategory;
    city: string;
    title: string;
    body: string;
    photoUrl?: string;
    pollOptions?: string[];
  }) => {
    const newPost: CommunityPostItem = {
      id: `post-${Date.now()}`,
      authorId: currentUser.id,
      authorName: currentUser.displayName,
      authorCity: payload.city,
      authorAvatar: currentUser.avatarUrl,
      postType: payload.postType,
      category: payload.category,
      city: payload.city,
      title: payload.title,
      body: payload.body,
      photoUrl: payload.photoUrl,
      likesCount: 0,
      isLiked: false,
      isSaved: false,
      comments: [],
      poll:
        payload.postType === 'poll' && payload.pollOptions
          ? {
              id: `poll-${Date.now()}`,
              votedOptionIndex: null,
              options: payload.pollOptions.map((label) => ({ label, votes: 0 })),
            }
          : undefined,
      createdAt: new Date().toISOString(),
    };
    setCommunityPosts((prev) => [newPost, ...prev]);

    if (!currentUser.isDemo && sbUser) {
      const { id, error } = await createCommunityPostInDb(sbUser.id, payload);
      if (error) setSyncBannerError(error);
      else if (id) await syncLiveWorkspace(sbUser.id);
    }
  };

  const handleTogglePostLike = async (postId: string) => {
    const target = communityPosts.find((p) => p.id === postId);
    if (!target) return;
    const shouldLike = !target.isLiked;
    setCommunityPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              isLiked: shouldLike,
              likesCount: Math.max(0, p.likesCount + (shouldLike ? 1 : -1)),
            }
          : p
      )
    );
    if (!currentUser.isDemo && sbUser) {
      const { error } = await togglePostLikeInDb(postId, sbUser.id, shouldLike);
      if (error) setSyncBannerError(error);
    }
  };

  const handleTogglePostSave = async (postId: string) => {
    const target = communityPosts.find((p) => p.id === postId);
    if (!target) return;
    const shouldSave = !target.isSaved;
    setCommunityPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, isSaved: shouldSave } : p))
    );
    if (!currentUser.isDemo && sbUser) {
      const { error } = await togglePostSaveInDb(postId, sbUser.id, shouldSave);
      if (error) setSyncBannerError(error);
    }
  };

  const handleAddPostComment = async (postId: string, body: string) => {
    const newComment = {
      id: `cmt-${Date.now()}`,
      authorId: currentUser.id,
      authorName: currentUser.displayName,
      authorAvatar: currentUser.avatarUrl,
      body,
      createdAt: new Date().toISOString(),
    };
    setCommunityPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, comments: [...p.comments, newComment] } : p))
    );
    if (!currentUser.isDemo && sbUser) {
      const { error } = await addCommunityCommentInDb(postId, sbUser.id, body);
      if (error) setSyncBannerError(error);
    }
  };

  const handleVotePoll = async (postId: string, optionIndex: number) => {
    const target = communityPosts.find((p) => p.id === postId);
    if (!target?.poll || target.poll.votedOptionIndex !== null) return;
    setCommunityPosts((prev) =>
      prev.map((p) => (p.id === postId ? applyPollVote(p, optionIndex) : p))
    );
    if (!currentUser.isDemo && sbUser) {
      const { error } = await voteCommunityPollInDb(target.poll.id, sbUser.id, optionIndex);
      if (error) setSyncBannerError(error);
    }
  };

  const handleCreateCommunityEvent = async (
    payload: Omit<CommunityEvent, 'id' | 'attendeesCount' | 'organizerName' | 'organizerAvatar'>
  ) => {
    const created: CommunityEvent = {
      ...payload,
      id: `event-${Date.now()}`,
      attendeesCount: 1,
      organizerName: currentUser.displayName,
      organizerAvatar: currentUser.avatarUrl,
    };
    if (!currentUser.isDemo && sbUser) {
      const { error } = await createCommunityEventInDb(sbUser.id, payload);
      if (error) setSyncBannerError(error);
      else await syncLiveWorkspace(sbUser.id);
      return;
    }
    setCustomEvents((prev) => [created, ...prev]);
  };

  const handleToggleEventReminder = async (eventId: string) => {
    const shouldRemind = !reminderEventIds.includes(eventId);
    setReminderEventIds((prev) =>
      shouldRemind ? [...prev, eventId] : prev.filter((id) => id !== eventId)
    );
    if (!currentUser.isDemo && sbUser) {
      const { error } = await toggleEventReminderInDb(eventId, sbUser.id, shouldRemind);
      if (error) setSyncBannerError(error);
    }
  };

  const handleUpdateNotificationPrefs = async (next: NotificationPreferences) => {
    setNotificationPrefs(next);
    if (!currentUser.isDemo && sbUser) {
      const { error } = await saveNotificationPrefsInDb(sbUser.id, next);
      if (error) setSyncBannerError(error);
    }
  };

  // ── Phase 5 Handlers (Private Living-Together Ecosystem) ─────
  const handleCreateHousehold = async (data: {
    name: string;
    city: string;
    addressLabel: string;
    moveInDate?: string;
  }) => {
    const newHh: HouseholdSpace = {
      id: `hh-${Date.now()}`,
      name: data.name,
      city: data.city,
      addressLabel: data.addressLabel,
      moveInDate: data.moveInDate,
      createdBy: currentUser.id,
      members: [
        {
          userId: currentUser.id,
          displayName: `${currentUser.displayName} (You)`,
          role: 'owner',
          status: 'active',
        },
      ],
      announcements: [],
      expenses: [],
      chores: [],
      groceries: [],
      checklists: [],
      agreement: {
        rentSchedule: '',
        billsSplitRule: '',
        choreExpectations: '',
        guestPolicy: '',
        quietHours: '',
        sharedSpacesRule: '',
        acknowledgedUserIds: [],
        updatedAt: new Date().toISOString(),
      },
    };
    setHouseholds((prev) => [newHh, ...prev]);

    if (!currentUser.isDemo && sbUser) {
      const { id, error } = await createHouseholdInDb(sbUser.id, currentUser.displayName, data);
      if (error) setSyncBannerError(error);
      else if (id) await syncLiveWorkspace(sbUser.id);
    }
  };

  const handleAddHouseholdMember = async (
    householdId: string,
    memberUserId: string,
    displayName: string
  ) => {
    setHouseholds((prev) =>
      prev.map((hh) => {
        if (hh.id !== householdId) return hh;
        if (hh.members.some((m) => m.userId === memberUserId)) return hh;
        return {
          ...hh,
          members: [...hh.members, { userId: memberUserId, displayName, role: 'member', status: 'active' }],
        };
      })
    );
    if (!currentUser.isDemo && sbUser) {
      const { error } = await addHouseholdMemberInDb(householdId, memberUserId, displayName);
      if (error) setSyncBannerError(error);
    }
  };

  const handleAddHouseholdAnnouncement = async (
    householdId: string,
    payload: Omit<HouseholdAnnouncement, 'id' | 'authorId' | 'authorName' | 'createdAt'>
  ) => {
    const annId =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `ann-${Date.now()}`;
    const ann: HouseholdAnnouncement = {
      ...payload,
      id: annId,
      authorId: currentUser.id,
      authorName: currentUser.displayName,
      createdAt: new Date().toISOString(),
    };
    const prevHouseholds = households;
    setHouseholds((prev) =>
      prev.map((hh) =>
        hh.id === householdId ? { ...hh, announcements: [ann, ...hh.announcements] } : hh
      )
    );
    if (!currentUser.isDemo && sbUser) {
      const { error } = await createHouseholdAnnouncementInDb(householdId, sbUser.id, {
        ...payload,
        id: annId,
      });
      if (error) {
        setSyncBannerError(error);
        setHouseholds(prevHouseholds);
      }
    }
  };

  const handleAddHouseholdExpense = async (
    householdId: string,
    expense: Omit<HouseholdExpense, 'id' | 'createdAt'>
  ) => {
    const created: HouseholdExpense = {
      ...expense,
      id: `exp-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setHouseholds((prev) =>
      prev.map((hh) =>
        hh.id === householdId ? { ...hh, expenses: [created, ...hh.expenses] } : hh
      )
    );
    if (!currentUser.isDemo && sbUser) {
      const { error } = await createHouseholdExpenseInDb(householdId, sbUser.id, expense);
      if (error) setSyncBannerError(error);
      else await syncLiveWorkspace(sbUser.id);
    }
  };

  const handleToggleExpenseSplitSettled = async (
    householdId: string,
    expenseId: string,
    memberUserId: string,
    nextSettled: boolean
  ) => {
    setHouseholds((prev) =>
      prev.map((hh) => {
        if (hh.id !== householdId) return hh;
        return {
          ...hh,
          expenses: hh.expenses.map((exp) =>
            exp.id === expenseId
              ? {
                  ...exp,
                  splits: exp.splits.map((sp) =>
                    sp.memberUserId === memberUserId ? { ...sp, isSettled: nextSettled } : sp
                  ),
                }
              : exp
          ),
        };
      })
    );
    if (!currentUser.isDemo && sbUser) {
      const { error } = await toggleExpenseSplitSettledInDb(expenseId, memberUserId, nextSettled);
      if (error) setSyncBannerError(error);
    }
  };

  const handleAddHouseholdChore = async (
    householdId: string,
    chore: Omit<HouseholdChore, 'id'>
  ) => {
    const choreId =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `ch-${Date.now()}`;
    const item: HouseholdChore = { ...chore, id: choreId };
    const prevHouseholds = households;
    setHouseholds((prev) =>
      prev.map((hh) => (hh.id === householdId ? { ...hh, chores: [item, ...hh.chores] } : hh))
    );
    if (!currentUser.isDemo && sbUser) {
      const { error } = await upsertHouseholdChoreInDb(householdId, sbUser.id, {
        ...chore,
        id: choreId,
      });
      if (error) {
        setSyncBannerError(error);
        setHouseholds(prevHouseholds);
      }
    }
  };

  const handleToggleHouseholdChore = async (
    householdId: string,
    choreId: string,
    nextStatus: 'pending' | 'completed'
  ) => {
    const prevHouseholds = households;
    setHouseholds((prev) =>
      prev.map((hh) =>
        hh.id === householdId
          ? {
              ...hh,
              chores: hh.chores.map((c) => (c.id === choreId ? { ...c, status: nextStatus } : c)),
            }
          : hh
      )
    );
    if (!currentUser.isDemo && sbUser) {
      const { error } = await toggleHouseholdChoreStatusInDb(choreId, nextStatus);
      if (error) {
        setSyncBannerError(error);
        setHouseholds(prevHouseholds);
      }
    }
  };

  const handleAddHouseholdGrocery = async (
    householdId: string,
    item: Omit<HouseholdGroceryItem, 'id'>
  ) => {
    const groceryId =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `gr-${Date.now()}`;
    const created: HouseholdGroceryItem = { ...item, id: groceryId };
    const prevHouseholds = households;
    setHouseholds((prev) =>
      prev.map((hh) =>
        hh.id === householdId ? { ...hh, groceries: [created, ...hh.groceries] } : hh
      )
    );
    if (!currentUser.isDemo && sbUser) {
      const { error } = await addHouseholdGroceryInDb(householdId, sbUser.id, {
        ...item,
        id: groceryId,
      });
      if (error) {
        setSyncBannerError(error);
        setHouseholds(prevHouseholds);
      }
    }
  };

  const handleToggleHouseholdGrocery = async (
    householdId: string,
    itemId: string,
    purchased: boolean
  ) => {
    const prevHouseholds = households;
    setHouseholds((prev) =>
      prev.map((hh) =>
        hh.id === householdId
          ? {
              ...hh,
              groceries: hh.groceries.map((g) => (g.id === itemId ? { ...g, purchased } : g)),
            }
          : hh
      )
    );
    if (!currentUser.isDemo && sbUser) {
      const { error } = await toggleHouseholdGroceryInDb(itemId, purchased);
      if (error) {
        setSyncBannerError(error);
        setHouseholds(prevHouseholds);
      }
    }
  };

  const handleAddHouseholdChecklistItem = async (
    householdId: string,
    item: Omit<HouseholdChecklistItem, 'id'>
  ) => {
    const itemId =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `chk-${Date.now()}`;
    const created: HouseholdChecklistItem = { ...item, id: itemId };
    const prevHouseholds = households;
    setHouseholds((prev) =>
      prev.map((hh) =>
        hh.id === householdId ? { ...hh, checklists: [...hh.checklists, created] } : hh
      )
    );
    if (!currentUser.isDemo && sbUser) {
      const { error } = await addHouseholdChecklistItemInDb(householdId, {
        ...item,
        id: itemId,
      });
      if (error) {
        setSyncBannerError(error);
        setHouseholds(prevHouseholds);
      }
    }
  };

  const handleToggleHouseholdChecklistItem = async (
    householdId: string,
    itemId: string,
    completed: boolean
  ) => {
    const prevHouseholds = households;
    setHouseholds((prev) =>
      prev.map((hh) =>
        hh.id === householdId
          ? {
              ...hh,
              checklists: hh.checklists.map((k) =>
                k.id === itemId ? { ...k, completed } : k
              ),
            }
          : hh
      )
    );
    if (!currentUser.isDemo && sbUser) {
      const { error } = await toggleHouseholdChecklistItemInDb(itemId, completed);
      if (error) {
        setSyncBannerError(error);
        setHouseholds(prevHouseholds);
      }
    }
  };

  const handleDeleteHouseholdExpense = async (householdId: string, expenseId: string) => {
    const prevHouseholds = households;
    setHouseholds((prev) =>
      prev.map((hh) =>
        hh.id === householdId
          ? { ...hh, expenses: hh.expenses.filter((e) => e.id !== expenseId) }
          : hh
      )
    );
    if (!currentUser.isDemo && sbUser) {
      const { error } = await deleteHouseholdExpenseInDb(expenseId);
      if (error) {
        setSyncBannerError(error);
        setHouseholds(prevHouseholds);
      }
    }
  };

  const handleDeleteHouseholdChore = async (householdId: string, choreId: string) => {
    const prevHouseholds = households;
    setHouseholds((prev) =>
      prev.map((hh) =>
        hh.id === householdId
          ? { ...hh, chores: hh.chores.filter((c) => c.id !== choreId) }
          : hh
      )
    );
    if (!currentUser.isDemo && sbUser) {
      const { error } = await deleteHouseholdChoreInDb(choreId);
      if (error) {
        setSyncBannerError(error);
        setHouseholds(prevHouseholds);
      }
    }
  };

  const handleDeleteHouseholdGrocery = async (householdId: string, itemId: string) => {
    const prevHouseholds = households;
    setHouseholds((prev) =>
      prev.map((hh) =>
        hh.id === householdId
          ? { ...hh, groceries: hh.groceries.filter((g) => g.id !== itemId) }
          : hh
      )
    );
    if (!currentUser.isDemo && sbUser) {
      const { error } = await deleteHouseholdGroceryInDb(itemId);
      if (error) {
        setSyncBannerError(error);
        setHouseholds(prevHouseholds);
      }
    }
  };

  const handleDeleteHouseholdChecklistItem = async (householdId: string, itemId: string) => {
    const prevHouseholds = households;
    setHouseholds((prev) =>
      prev.map((hh) =>
        hh.id === householdId
          ? { ...hh, checklists: hh.checklists.filter((k) => k.id !== itemId) }
          : hh
      )
    );
    if (!currentUser.isDemo && sbUser) {
      const { error } = await deleteHouseholdChecklistItemInDb(itemId);
      if (error) {
        setSyncBannerError(error);
        setHouseholds(prevHouseholds);
      }
    }
  };

  const handleSaveHouseholdAgreement = async (
    householdId: string,
    agreement: RoommateAgreementData
  ) => {
    setHouseholds((prev) =>
      prev.map((hh) => (hh.id === householdId ? { ...hh, agreement } : hh))
    );
    if (!currentUser.isDemo && sbUser) {
      const { error } = await saveHouseholdAgreementInDb(householdId, agreement);
      if (error) setSyncBannerError(error);
    }
  };

  // ── Phase 6 Handlers (Ops/Moderation, Feedback, Data Rights, Billing) ─────
  const handleUpdateModerationReport = async (
    reportId: string,
    nextStatus: 'reviewing' | 'resolved' | 'open',
    reason: string
  ) => {
    setSafetyReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status: nextStatus } : r))
    );
    const logEntry: AdminAuditLogEntry = {
      id: `audit-${Date.now()}`,
      actorId: currentUser.id,
      actorRole: currentUser.isDemo ? 'admin' : actorRole,
      action: `report_${nextStatus}`,
      targetType: 'report',
      targetId: reportId,
      reason,
      createdAt: new Date().toISOString(),
    };
    setAuditLogs((prev) => [logEntry, ...prev]);

    if (!currentUser.isDemo && sbUser) {
      const { error } = await resolveReportWithAuditInDb(
        sbUser.id,
        actorRole,
        reportId,
        nextStatus,
        reason
      );
      if (error) setSyncBannerError(error);
    }
  };

  const handleSubmitFeedback = async (
    item: Pick<FeedbackSubmissionItem, 'category' | 'description' | 'attachmentUrl'>
  ) => {
    const fbId =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `fb-${Date.now()}`;
    const newItem: FeedbackSubmissionItem = {
      ...item,
      id: fbId,
      status: 'open',
      teamResponse: '',
      createdAt: new Date().toISOString(),
    };
    const prevItems = feedbackItems;
    setFeedbackItems((prev) => [newItem, ...prev]);
    if (!currentUser.isDemo && sbUser) {
      const { error } = await submitFeedbackInDb(sbUser.id, { ...item, id: fbId });
      if (error) {
        setSyncBannerError(error);
        setFeedbackItems(prevItems);
      }
    }
  };

  const handleUpdateFeedbackStatus = async (
    id: string,
    status: FeedbackSubmissionItem['status'],
    response: string
  ) => {
    setFeedbackItems((prev) =>
      prev.map((f) => (f.id === id ? { ...f, status, teamResponse: response } : f))
    );
    if (!currentUser.isDemo && sbUser) {
      const { error } = await updateFeedbackStatusInDb(id, status, response);
      if (error) setSyncBannerError(error);
    }
  };

  const handleExportMyData = async () => {
    const json = buildUserDataExport({
      currentUser,
      userListings,
      savedIds,
      subscription,
    });
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `livsync-data-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);

    const reqEntry: DataRequestItem = {
      id: `dr-${Date.now()}`,
      requestType: 'export',
      notes: 'JSON account data archive downloaded',
      status: 'completed',
      createdAt: new Date().toISOString(),
    };
    setDataRequests((prev) => [reqEntry, ...prev]);
    if (!currentUser.isDemo && sbUser) {
      await submitDataRequestInDb(sbUser.id, 'export', reqEntry.notes);
    }
  };

  const handleRequestDataDeletion = async () => {
    if (currentUser.isDemo) {
      const reqEntry: DataRequestItem = {
        id: `dr-${Date.now()}`,
        requestType: 'deletion',
        notes: 'Demo deletion request simulated',
        status: 'completed',
        createdAt: new Date().toISOString(),
      };
      setDataRequests((prev) => [reqEntry, ...prev]);
      return;
    }

    if (sbUser) {
      const { error: delErr } = await deleteCurrentAccount();
      if (delErr) {
        setSyncBannerError(delErr);
        return;
      }
      resetWorkspaceSession('welcome');
    }
  };

  const handleUpdateSubscription = async (next: SubscriptionRecord) => {
    setSubscription(next);
    if (!currentUser.isDemo && sbUser) {
      const { error } = await updateSubscriptionInDb(sbUser.id, next);
      if (error) setSyncBannerError(error);
    }
  };

  const enterDemoMode = () => {
    localStorage.setItem('livsync_demo_active', '1');
    setIsUpdatingProfile(false);
    const savedDemoUser = loadStorage<UserProfile>('livsync_current_user', DEMO_USER);
    setCurrentUser({ ...savedDemoUser, isDemo: true });
    setUserListings(loadStorage<UserListingPost[]>('livsync_user_listings', INITIAL_LISTINGS));
    setConnectionRequests(
      loadStorage<UserConnectionRequest[]>('livsync_connection_requests', buildInitialDemoRequests())
    );
    setChatThreads(loadStorage<ChatThread[]>('livsync_chat_threads', buildInitialDemoThreads()));
    setLivingGroups(loadStorage<LivingGroupItem[]>('livsync_living_groups', INITIAL_LIVING_GROUPS));
    setJoinedGroupIds(loadStorage<string[]>('livsync_joined_groups', []));
    setSavedIds(loadStorage<string[]>('livsync_saved_ids', []));
    setRsvpEventIds(loadStorage<string[]>('livsync_rsvp_events', []));
    setBlockedIds(loadStorage<string[]>('livsync_blocked_ids', []));
    setVisitRequests(loadStorage<VisitRequest[]>('livsync_visit_requests', []));
    setSafetyReports(loadStorage<SafetyReport[]>('livsync_reports', []));
    setVerificationRequests(loadStorage<VerificationRequestItem[]>('livsync_verifications', []));
    setInterestedIds(loadStorage<string[]>('livsync_swipe_interested', []));
    setSkippedIds(loadStorage<string[]>('livsync_swipe_skipped', []));
    setIncomingInterestedIds(DEMO_INCOMING_INTERESTED_IDS);
    setDismissedDailyByDate(loadStorage<Record<string, string[]>>('livsync_daily_dismissed', {}));
    setCompareIds(
      loadStorage<string[]>('livsync_compare_ids', []).filter(
        (id) => id !== 'user-post-sample-1' && id !== DEMO_USER.id
      )
    );
    setCommunityPosts(
      loadStorage<CommunityPostItem[]>('livsync_community_posts', SEED_COMMUNITY_POSTS)
    );
    setCustomEvents(loadStorage<CommunityEvent[]>('livsync_custom_events', []));
    setReminderEventIds(loadStorage<string[]>('livsync_event_reminders', []));
    setNotificationPrefs(
      loadStorage<NotificationPreferences>('livsync_notification_prefs', DEFAULT_NOTIFICATION_PREFS)
    );
    setHouseholds(loadStorage<HouseholdSpace[]>('livsync_households', SEED_DEMO_HOUSEHOLDS));
    setActorRole('user');
    setAuditLogs(loadStorage<AdminAuditLogEntry[]>('livsync_audit_logs', []));
    setFeedbackItems(loadStorage<FeedbackSubmissionItem[]>('livsync_feedback', []));
    setDataRequests(loadStorage<DataRequestItem[]>('livsync_data_requests', []));
    setSubscription(
      loadStorage<SubscriptionRecord>('livsync_subscription', {
        planId: 'free',
        status: 'active',
        billingCycle: 'monthly',
        provider: 'none',
        cancelAtPeriodEnd: false,
      })
    );
    setMutualMatchProfile(null);
    setSelectedCandidate(null);
    setSelectedEvent(null);
    setIsAuthenticated(true);
    setMainPage('discover');
  };

  const resetDemoData = useCallback(() => {
    for (const key of DEMO_STORAGE_KEYS) {
      try {
        localStorage.removeItem(key);
      } catch {
        // ignore storage errors
      }
    }
    localStorage.setItem('livsync_demo_active', '1');
    setIsUpdatingProfile(false);
    setCurrentUser({ ...DEMO_USER, isDemo: true });
    setUserListings(INITIAL_LISTINGS);
    setConnectionRequests(buildInitialDemoRequests());
    setChatThreads(buildInitialDemoThreads());
    setLivingGroups(INITIAL_LIVING_GROUPS);
    setJoinedGroupIds([]);
    setSavedIds([]);
    setRsvpEventIds([]);
    setBlockedIds([]);
    setVisitRequests([]);
    setSafetyReports([]);
    setVerificationRequests([]);
    setInterestedIds([]);
    setSkippedIds([]);
    setIncomingInterestedIds(DEMO_INCOMING_INTERESTED_IDS);
    setDismissedDailyByDate({});
    setCompareIds([]);
    setCommunityPosts(SEED_COMMUNITY_POSTS);
    setCustomEvents([]);
    setReminderEventIds([]);
    setNotificationPrefs(DEFAULT_NOTIFICATION_PREFS);
    setHouseholds(SEED_DEMO_HOUSEHOLDS);
    setActorRole('user');
    setAuditLogs([]);
    setFeedbackItems([]);
    setListingMetrics([]);
    setDataRequests([]);
    setSubscription({
      planId: 'free',
      status: 'active',
      billingCycle: 'monthly',
      provider: 'none',
      cancelAtPeriodEnd: false,
    });
    setReadNotificationIds([]);
    setMutualMatchProfile(null);
    setSelectedCandidate(null);
    setSelectedEvent(null);
  }, []);

  const clearTransientWorkspace = useCallback(() => {
    setSelectedCandidate(null);
    setSelectedEvent(null);
    setIsCreatePostOpen(false);
    setEditingPost(null);
    setInitialChatProfile(null);
    setInitialChatPrompt(null);
    setIsCompareOpen(false);
    setIsNotificationCenterOpen(false);
    setIsAIAssistantOpen(false);
    setIsOpsConsoleOpen(false);
    setIsFeedbackOpen(false);
    setIsSubscriptionOpen(false);
    setMutualMatchProfile(null);
    setSyncBannerError(null);
    setLiveError(null);
  }, []);

  const resetWorkspaceSession = useCallback(
    (nextAuthPage: AuthPage = 'welcome') => {
      localStorage.removeItem('livsync_demo_active');
      if (window.location.hash) {
        window.history.replaceState(null, '', window.location.pathname);
      }
      clearTransientWorkspace();
      setCurrentUser({ ...DEMO_USER, isDemo: false });
      setLiveCandidates([]);
      setLiveActiveListings([]);
      setLiveEvents([]);
      setLiveNotifications([]);
      setUserListings([]);
      setConnectionRequests([]);
      setChatThreads([]);
      setLivingGroups([]);
      setJoinedGroupIds([]);
      setSavedIds([]);
      setRsvpEventIds([]);
      setBlockedIds([]);
      setVisitRequests([]);
      setSafetyReports([]);
      setVerificationRequests([]);
      setInterestedIds([]);
      setSkippedIds([]);
      setIncomingInterestedIds([]);
      setDismissedDailyByDate({});
      setCompareIds([]);
      setCommunityPosts([]);
      setCustomEvents([]);
      setReminderEventIds([]);
      setHouseholds([]);
      setAuditLogs([]);
      setFeedbackItems([]);
      setListingMetrics([]);
      setDataRequests([]);
      setActorRole('user');
      setPendingBasic(null);
      setIsUpdatingProfile(false);
      setIsAuthenticated(false);
      setAuthPage(nextAuthPage);
    },
    [clearTransientWorkspace]
  );

  const pendingReceivedCount = connectionRequests.filter(
    (r) => r.direction === 'received' && r.status === 'pending'
  ).length;

  // Keep URL hash in sync with mainPage so refresh & browser Back/Forward work
  useEffect(() => {
    if (!isAuthenticated || isDownloadView || showSplash) return;
    const targetHash = `#${mainPage}`;
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash);
    }
  }, [isAuthenticated, isDownloadView, showSplash, mainPage]);

  useEffect(() => {
    const onHashOrPop = () => {
      const hash = window.location.hash.replace('#', '').toLowerCase();
      const validPages: Page[] = ['discover', 'saved', 'connections', 'groups', 'profile'];
      if (validPages.includes(hash as Page)) {
        setSelectedCandidate(null);
        setMainPage(hash as Page);
      }
    };
    window.addEventListener('hashchange', onHashOrPop);
    window.addEventListener('popstate', onHashOrPop);
    return () => {
      window.removeEventListener('hashchange', onHashOrPop);
      window.removeEventListener('popstate', onHashOrPop);
    };
  }, []);

  // Scroll to top cleanly when switching auth pages, detail pages, or download view
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [authPage, selectedCandidate, isDownloadView]);

  const activeEventsPool = currentUser.isDemo ? [...customEvents, ...SEED_EVENTS] : liveEvents;

  const smartNotifications = buildSmartNotifications({
    currentUser,
    prefs: notificationPrefs,
    readIds: readNotificationIds,
    connectionRequests,
    savedIds,
    reminderEventIds,
    events: activeEventsPool,
    liveNotifications,
  });

  const unreadSmartCount = smartNotifications.filter((n) => !n.isRead).length;

  // Native hardware / gesture back button handler
  const handleBackPress = (): boolean => {
    if (isOpsConsoleOpen) {
      setIsOpsConsoleOpen(false);
      return true;
    }
    if (isAIAssistantOpen) {
      setIsAIAssistantOpen(false);
      return true;
    }
    if (isFeedbackOpen) {
      setIsFeedbackOpen(false);
      return true;
    }
    if (isSubscriptionOpen) {
      setIsSubscriptionOpen(false);
      return true;
    }
    if (isNotificationCenterOpen) {
      setIsNotificationCenterOpen(false);
      return true;
    }
    if (isCompareOpen) {
      setIsCompareOpen(false);
      return true;
    }
    if (selectedEvent) {
      setSelectedEvent(null);
      return true;
    }
    if (isCreatePostOpen) {
      setIsCreatePostOpen(false);
      setEditingPost(null);
      return true;
    }
    if (selectedCandidate) {
      setSelectedCandidate(null);
      return true;
    }
    if (mainPage !== 'discover') {
      setMainPage('discover');
      return true;
    }
    if (!isAuthenticated) {
      if (authPage === 'profile-setup') {
        setAuthPage('intent-select');
        return true;
      }
      if (authPage === 'intent-select') {
        if (isUpdatingProfile) {
          setIsUpdatingProfile(false);
          setIsAuthenticated(true);
          setMainPage('profile');
          return true;
        }
        setAuthPage('register');
        return true;
      }
      if (authPage === 'vibe-quiz') {
        if (isUpdatingProfile) {
          setIsUpdatingProfile(false);
          setIsAuthenticated(true);
          setMainPage('profile');
          return true;
        }
        setAuthPage('profile-setup');
        return true;
      }
      if (authPage === 'register' || authPage === 'login') {
        setAuthPage('welcome');
        return true;
      }
    }
    return false;
  };

  if (legalTab) {
    return (
      <Suspense fallback={<PageSkeleton />}>
        <LegalCenterPage
          initialTab={legalTab}
          onBack={() => {
            setLegalTab(null);
            window.history.pushState({}, '', '/');
          }}
        />
      </Suspense>
    );
  }

  if (isDesignSystemView) {
    return (
      <Suspense fallback={<PageSkeleton />}>
        <DesignSystemPreview
          onBackToApp={() => {
            setIsDesignSystemView(false);
            window.history.pushState({}, '', '/');
          }}
        />
      </Suspense>
    );
  }

  if (isDownloadView) {
    return (
      <Suspense fallback={<PageSkeleton />}>
        <DownloadPage
          onOpenWebApp={() => {
            setIsDownloadView(false);
            window.history.pushState({}, '', '/');
          }}
        />
      </Suspense>
    );
  }

  const renderContent = () => {
    // ── FRESH-LOAD RESPONSIVE SPLASH ────────────────────────────────────
    if (showSplash) {
      return <SplashPage onNavigate={() => setShowSplash(false)} />;
    }

    // ── ONBOARDING / AUTH FLOW ──────────────────────────────────────────
    if (!isAuthenticated) {
      if (authPage === 'splash') {
        return <SplashPage onNavigate={(page) => setAuthPage(page)} />;
      }

      if (authPage === 'welcome') {
        return (
          <WelcomePage
            onNavigate={(page) => {
              setIsUpdatingProfile(false);
              setAuthPage(page);
            }}
            onExploreDemo={enterDemoMode}
          />
        );
      }

      if (authPage === 'login') {
        return (
          <LoginPage
            onNavigate={(page) => setAuthPage(page)}
            onDemoLogin={enterDemoMode}
            onSuccess={async () => {
              try {
                clearTransientWorkspace();
                const {
                  data: { user: activeUser },
                } = await supabase.auth.getUser();
                if (!activeUser) {
                  return 'Signed in session was not found.';
                }
                const [{ data: prof, error: profErr }, { data: pref }] = await Promise.all([
                  supabase.from('profiles').select('*').eq('id', activeUser.id).maybeSingle(),
                  supabase
                    .from('preferences')
                    .select('*')
                    .eq('user_id', activeUser.id)
                    .maybeSingle(),
                ]);

                if (profErr) {
                  return profErr.message;
                }

                if (prof && prof.profile_complete) {
                  setCurrentUser(
                    mapDbToUserProfile(prof, pref, {
                      email: activeUser.email,
                      isDemo: false,
                    })
                  );
                  setIsUpdatingProfile(false);
                  setIsAuthenticated(true);
                  setMainPage('discover');
                } else if (!prof?.auth_setup_complete) {
                  setIsUpdatingProfile(false);
                  setAuthPage('register');
                } else {
                  setCurrentUser({ ...DEMO_USER, id: activeUser.id, email: activeUser.email, isDemo: false });
                  setPendingBasic({
                    displayName: prof?.display_name || activeUser.email?.split('@')[0] || '',
                    age: prof?.age ?? 23,
                    gender: prof?.gender ?? 'male',
                    city: prof?.city || 'Ahmedabad',
                    occupation: prof?.occupation || '',
                    bio: prof?.bio || '',
                    avatarUrl: prof?.avatar_url || '',
                  });
                  setIsUpdatingProfile(false);
                  setAuthPage('intent-select');
                }
              } catch (err) {
                return err instanceof Error ? err.message : 'Unable to load your profile.';
              }
            }}
          />
        );
      }

      if (authPage === 'register') {
        return (
          <RegisterPage
            onNavigate={(page) => setAuthPage(page)}
            onDemoLogin={enterDemoMode}
            onSuccess={(userData) => {
              clearTransientWorkspace();
              setIsUpdatingProfile(false);
              setCurrentUser({ ...DEMO_USER, isDemo: false });
              if (userData && typeof userData === 'object' && 'name' in userData) {
                setPendingBasic({
                  displayName: userData.name,
                  age: 23,
                  gender: 'male',
                  city: 'Ahmedabad',
                  occupation: '',
                  bio: '',
                });
              }
              setAuthPage('intent-select');
            }}
          />
        );
      }

      if (authPage === 'intent-select') {
        return (
          <IntentSelectPage
            onNavigate={(page) => {
              if (isUpdatingProfile && page === 'welcome') {
                setIsUpdatingProfile(false);
                setIsAuthenticated(true);
                setMainPage('profile');
                return;
              }
              setAuthPage(page);
            }}
            onSelectIntent={(intent) => {
              setPendingIntent(intent);
              if (isUpdatingProfile) {
                setCurrentUser((prev) => ({ ...prev, intent }));
              }
              setAuthPage('profile-setup');
            }}
          />
        );
      }

      if (authPage === 'profile-setup') {
        return (
          <ProfileSetupPage
            onNavigate={(page) => setAuthPage(page)}
            initialData={
              pendingBasic ||
              (isUpdatingProfile
                ? {
                    displayName: currentUser.displayName,
                    avatarUrl: currentUser.avatarUrl,
                    age: currentUser.age,
                    gender: currentUser.gender,
                    city: currentUser.city,
                    occupation: currentUser.occupation,
                    bio: currentUser.bio,
                  }
                : undefined)
            }
            onSaveProfile={(data) => {
              setPendingBasic(data);
              setAuthPage('vibe-quiz');
            }}
          />
        );
      }

      if (authPage === 'vibe-quiz') {
        return (
          <VibeQuizPage
            onNavigate={(page) => {
              if (isUpdatingProfile) {
                setIsUpdatingProfile(false);
                setIsAuthenticated(true);
                setMainPage('profile');
                return;
              }
              setAuthPage(page);
            }}
            isHasPlace={pendingIntent === 'has-place'}
            onComplete={async (vibeData: VibeData) => {
              const baseUser = isUpdatingProfile ? currentUser : null;
              const isStillDemo = baseUser ? Boolean(baseUser.isDemo) : !sbUser;

              const newUser: UserProfile = {
                id: sbUser?.id || baseUser?.id || 'user-' + Date.now(),
                isDemo: isStillDemo,
                displayName: pendingBasic?.displayName || baseUser?.displayName || 'User',
                email: sbUser?.email || baseUser?.email,
                age: pendingBasic?.age || baseUser?.age || 23,
                gender: pendingBasic?.gender || baseUser?.gender || 'male',
                avatarUrl: pendingBasic?.avatarUrl ?? baseUser?.avatarUrl ?? '',
                city: pendingBasic?.city || baseUser?.city || 'Ahmedabad',
                occupation: pendingBasic?.occupation || baseUser?.occupation || 'Professional',
                bio: pendingBasic?.bio || baseUser?.bio || 'Looking for great flatmates!',
                intent: pendingIntent,
                createdAt: baseUser?.createdAt || new Date().toISOString(),
                personality: vibeData.personality as PersonalityTrait,
                energyLevel: vibeData.energyLevel as EnergyLevel,
                socialStyle: vibeData.socialStyle as SocialStyle,
                cleanliness: vibeData.cleanliness,
                sleepSchedule: vibeData.sleepSchedule as SleepSchedule,
                foodPreference: vibeData.foodPreference as FoodPreference,
                workStyle: vibeData.workStyle as WorkStyle,
                guestPolicy: vibeData.guestPolicy as GuestPolicy,
                noisePreference: vibeData.noisePreference as NoisePreference,
                smoking: vibeData.smoking,
                drinking: vibeData.drinking,
                pets: vibeData.pets,
                interests: vibeData.interests as Interest[],
                skills: vibeData.skills as Skill[],
                budget: vibeData.budget || 7000,
                preferredGender: vibeData.preferredGender,
                preferredAgeMin: vibeData.preferredAgeMin,
                preferredAgeMax: vibeData.preferredAgeMax,
                ...(pendingIntent === 'has-place'
                  ? {
                      roomInfo: baseUser?.roomInfo || {
                        locality: 'Navrangpura, Ahmedabad',
                        rentPerPerson: vibeData.budget || 8000,
                        totalCapacity: 3,
                        currentOccupants: 1,
                        furnishing: 'fully-furnished',
                        amenities: ['WiFi', 'AC', 'Washing Machine', 'Cook Available'],
                        photoUrls: [
                          'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&auto=format&fit=crop',
                        ],
                        description:
                          'Spacious, sunny room in a 3BHK flat near commerce six roads.',
                      },
                    }
                  : {}),
              };

              if (!isStillDemo && sbUser) {
                const { error } = await saveUserProfileAndPreferences(sbUser.id, newUser, true);
                if (error) {
                  return error;
                }
              }

              setCurrentUser(newUser);
              setIsUpdatingProfile(false);
              setIsAuthenticated(true);
              setMainPage(baseUser ? 'profile' : 'discover');
            }}
          />
        );
      }
    }

    // ── CANDIDATE PROFILE DETAIL MODAL/VIEW ─────────────────────────────
    if (selectedCandidate) {
      const existingReq = connectionRequests.find(
        (r) => r.profile.id === selectedCandidate.profile.id
      );
      const connectionStatus: 'none' | 'sent' | 'received' | 'connected' = existingReq
        ? existingReq.status === 'accepted'
          ? 'connected'
          : existingReq.direction === 'sent'
          ? 'sent'
          : 'received'
        : 'none';

      const pool = (currentUser.isDemo ? SEED_CANDIDATES : liveCandidates).filter(
        (p) => !blockedIds.includes(p.id)
      );
      const allCandidateCards: CandidateCard[] = pool.map((profile) => {
        const { vibeMatch, mutualInterests } = calculateVibeMatch(currentUser, profile);
        return {
          profile,
          vibeMatch,
          isSaved: savedIds.includes(profile.id),
          connectionStatus: 'none',
          mutualInterests,
        };
      });
      const existingVisit =
        visitRequests.find(
          (v) =>
            v.ownerId === selectedCandidate.profile.id || v.listingId === selectedCandidate.profile.id
        ) || null;

      return (
        <div className="w-full">
          <Suspense fallback={<PageSkeleton />}>
            <ProfileDetailPage
            candidate={selectedCandidate}
            currentUser={currentUser}
            allCandidates={allCandidateCards}
            isSaved={savedIds.includes(selectedCandidate.profile.id)}
            connectionStatus={connectionStatus}
            existingVisit={existingVisit}
            onToggleSave={handleToggleSave}
            onConnect={(profile) => handleSendConnectionRequest(profile)}
            onAcceptRequest={() => {
              if (existingReq) handleAcceptRequest(existingReq.id);
            }}
            onCancelRequest={() => {
              if (existingReq) handleCancelOrDeclineRequest(existingReq.id);
            }}
            onScheduleVisit={(data) => handleScheduleVisit(selectedCandidate.profile, data)}
            onReport={(reason, details) =>
              handleSubmitReport(
                selectedCandidate.profile.intent === 'has-place' ? 'listing' : 'profile',
                selectedCandidate.profile.id,
                selectedCandidate.profile.displayName,
                reason,
                details
              )
            }
            onBlock={() => handleBlockUser(selectedCandidate.profile)}
            onSelectSimilar={(nextCandidate) => setSelectedCandidate(nextCandidate)}
            onMessage={handleOpenOrCreateChat}
            onBack={() => setSelectedCandidate(null)}
          />
          </Suspense>
        </div>
      );
    }

    // ── MAIN APPLICATION VIEW ───────────────────────────────────────────
    return (
      <div className="w-full flex flex-col">
        {syncBannerError && (
          <div className="mx-4 mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between gap-2">
            <span>{syncBannerError}</span>
            <button
              type="button"
              onClick={() => setSyncBannerError(null)}
              className="font-bold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {mainPage === 'discover' && (
          <DiscoverPage
            currentUser={currentUser}
            savedIds={savedIds}
            blockedIds={blockedIds}
            rsvpEventIds={rsvpEventIds}
            pendingRequestsCount={pendingReceivedCount}
            interestedIds={interestedIds}
            skippedIds={skippedIds}
            connectedIds={connectionRequests
              .filter((r) => r.status === 'accepted')
              .map((r) => r.profile.id)}
            dismissedDailyIds={dismissedDailyByDate[getTodayDateKey()] || []}
            compareIds={compareIds}
            mutualMatchProfile={mutualMatchProfile}
            liveCandidates={liveCandidates}
            liveActiveListings={liveActiveListings}
            liveEvents={activeEventsPool}
            liveLoading={liveLoading}
            liveError={liveError}
            unreadNotificationCount={unreadSmartCount}
            onRetrySync={() => sbUser && syncLiveWorkspace(sbUser.id)}
            onOpenNotifications={() => setIsNotificationCenterOpen(true)}
            onOpenCommunity={() => setMainPage('groups')}
            onOpenCreatePost={() => {
              setEditingPost(null);
              setIsCreatePostOpen(true);
            }}
            onOpenAIAssistant={() => setIsAIAssistantOpen(true)}
            onToggleSave={handleToggleSave}
            onSwipe={handleSwipeDecision}
            onUndoSwipe={handleUndoSwipe}
            onResetSkipped={handleResetSkippedSwipes}
            onDismissDailySuggestion={handleDismissDailySuggestion}
            onToggleCompare={handleToggleCompare}
            onOpenCompareModal={() => setIsCompareOpen(true)}
            onDismissMutualBanner={() => setMutualMatchProfile(null)}
            onMessageMatch={handleOpenOrCreateChat}
            userListings={userListings}
            onViewProfile={(candidate) => {
              setSelectedCandidate(candidate);
              if (candidate.profile.intent === 'has-place') {
                trackListingMetric(candidate.profile.id, candidate.profile.id, 'view');
              }
            }}
            onViewEvent={(event) => setSelectedEvent(event)}
            onOpenProfile={() => setMainPage('profile')}
            onOpenMyHome={() => {
              setGroupsInitialTab('home');
              setMainPage('groups');
            }}
            selectedCity={selectedCityFilter}
            onSelectCity={setSelectedCityFilter}
            onOpenCityPicker={() => setIsCityPickerOpen(true)}
            activeTab={discoverTab}
            onTabChange={setDiscoverTab}
            activeViewMode={discoverViewMode}
            onViewModeChange={setDiscoverViewMode}
            searchQuery={discoverSearch}
            onSearchChange={setDiscoverSearch}
            hasRealSession={Boolean(sbUser && sbProfile)}
            onResetDemoData={currentUser.isDemo ? resetDemoData : undefined}
            onToggleDemoMode={() => {
              if (!currentUser.isDemo) {
                enterDemoMode();
              } else if (sbUser && sbProfile) {
                localStorage.removeItem('livsync_demo_active');
                setCurrentUser(
                  mapDbToUserProfile(sbProfile, sbPrefs, { email: sbUser.email, isDemo: false })
                );
                setIsAuthenticated(true);
                void syncLiveWorkspace(sbUser.id);
              } else {
                resetWorkspaceSession('register');
              }
            }}
            onNavigateAuth={(page) => {
              resetWorkspaceSession(page);
            }}
          />
        )}

        {mainPage === 'saved' && (
          <Suspense fallback={<PageSkeleton />}>
            <SavedPage
            currentUser={currentUser}
            savedIds={savedIds.filter((id) => !blockedIds.includes(id))}
            compareIds={compareIds}
            userListings={userListings}
            liveCandidates={liveCandidates.filter((p) => !blockedIds.includes(p.id))}
            liveActiveListings={liveActiveListings}
            liveEvents={activeEventsPool}
            onToggleSave={handleToggleSave}
            onToggleCompare={handleToggleCompare}
            onOpenCompareModal={() => setIsCompareOpen(true)}
            onViewProfile={(candidate) => setSelectedCandidate(candidate)}
            onViewEvent={(event) => setSelectedEvent(event)}
            onGoToDiscover={() => setMainPage('discover')}
          />
          </Suspense>
        )}

        {mainPage === 'connections' && (
          <Suspense fallback={<PageSkeleton />}>
            <ConnectionsPage
            currentUser={currentUser}
            threads={chatThreads
              .filter((t) => !blockedIds.includes(t.profile.id))
              .map((t) => {
                const srv = serverPresenceMap[t.profile.id];
                return {
                  ...t,
                  online: currentUser.isDemo
                    ? t.online
                    : Boolean(srv?.isOnline || onlineUserIds.includes(t.profile.id)),
                  lastSeenAt: srv?.lastSeenAt ?? t.lastSeenAt,
                };
              })}
            requests={connectionRequests.filter((r) => !blockedIds.includes(r.profile.id))}
            initialChatProfile={initialChatProfile}
            initialChatPrompt={initialChatPrompt}
            typingProfileIds={typingProfileIds}
            myE2eeFingerprint={myE2eeFingerprint}
            onClearInitialChat={() => setInitialChatProfile(null)}
            onClearInitialPrompt={() => setInitialChatPrompt(null)}
            onSendMessage={handleSendMessage}
            onRetryMessage={(profileId, msg) =>
              handleSendMessage(profileId, msg.text, msg.imageUrl, {
                attachmentType: msg.attachmentType,
                attachmentMime: msg.attachmentMime,
                attachmentSize: msg.attachmentSize,
                encryptedAttachmentMeta: msg.encryptedAttachmentMeta,
                retryClientMessageId: msg.clientMessageId || msg.id,
              })
            }
            onTyping={(recipientId) => {
              if (!currentUser.isDemo && sbUser && realtimeChannelRef.current) {
                void realtimeChannelRef.current.send({
                  type: 'broadcast',
                  event: 'typing',
                  payload: { senderId: sbUser.id, recipientId },
                });
              }
            }}
            onMarkThreadRead={async (conversationId, profileId) => {
              setChatThreads((prev) =>
                prev.map((t) =>
                  t.profile.id === profileId ? { ...t, unreadCount: 0 } : t
                )
              );
              if (!currentUser.isDemo && conversationId) {
                await markConversationReadInDb(conversationId);
              }
            }}
            onLoadOlderMessages={async (conversationId, peerId, beforeCreatedAt) => {
              if (currentUser.isDemo || !sbUser || !conversationId) return;
              const { messages: older, hasMore } = await fetchOlderMessagesFromDb(
                conversationId,
                sbUser.id,
                peerId,
                beforeCreatedAt
              );
              setChatThreads((prev) =>
                prev.map((t) =>
                  t.conversationId === conversationId
                    ? {
                        ...t,
                        hasOlderMessages: hasMore,
                        messages: [...older, ...t.messages],
                      }
                    : t
                )
              );
            }}
            onDeleteConversation={async (conversationId, profileId) => {
              setChatThreads((prev) => prev.filter((t) => t.profile.id !== profileId));
              if (!currentUser.isDemo && conversationId) {
                await deleteConversationForUserInDb(conversationId);
              }
            }}
            onBlockUser={handleBlockUser}
            onReportUser={(profile, reason, details) =>
              handleSubmitReport('profile', profile.id, profile.displayName, reason, details)
            }
            onRotateE2eeKey={async () => {
              if (currentUser.isDemo || !sbUser) return null;
              const rotated = await rotateAndPublishDeviceKey(sbUser.id);
              if (rotated?.fingerprint) setMyE2eeFingerprint(rotated.fingerprint);
              return rotated?.fingerprint ?? null;
            }}
            onStartCall={async (peer, callType) => {
              if (currentUser.isDemo || !sbUser) {
                setActiveCall({
                  callId: `demo-call-${Date.now()}`,
                  direction: 'outgoing',
                  callType,
                  peer,
                  initialStatus: 'ringing',
                });
                return;
              }
              const res = await initiateCallSessionInDb(peer.id, callType);
              if (res.error) {
                setSyncBannerError(res.error);
                return;
              }
              if (res.status === 'busy') {
                setSyncBannerError(`${peer.displayName} is currently on another call.`);
                return;
              }
              if (res.callId) {
                setActiveCall({
                  callId: res.callId,
                  direction: 'outgoing',
                  callType,
                  peer,
                  initialStatus: 'ringing',
                });
              }
            }}
            onOpenChat={handleOpenOrCreateChat}
            onAcceptRequest={handleAcceptRequest}
            onDeclineOrCancelRequest={handleCancelOrDeclineRequest}
            onGoToDiscover={() => setMainPage('discover')}
          />
          </Suspense>
        )}

        {mainPage === 'groups' && (
          <Suspense fallback={<PageSkeleton />}>
            <GroupsPage
            currentUser={currentUser}
            groups={livingGroups}
            initialHubTab={groupsInitialTab}
            joinedGroupIds={joinedGroupIds}
            communityPosts={communityPosts.filter((p) => !blockedIds.includes(p.authorId))}
            events={activeEventsPool}
            rsvpEventIds={rsvpEventIds}
            reminderEventIds={reminderEventIds}
            households={households}
            connectedProfiles={connectionRequests
              .filter((r) => r.status === 'accepted')
              .map((r) => r.profile)}
            onToggleJoinGroup={handleToggleJoinGroup}
            onCreateGroup={handleCreateGroup}
            onCreateCommunityPost={handleCreateCommunityPost}
            onTogglePostLike={handleTogglePostLike}
            onTogglePostSave={handleTogglePostSave}
            onAddPostComment={handleAddPostComment}
            onVotePoll={handleVotePoll}
            onReportPost={(post, reason) =>
              handleSubmitReport('community_post', post.id, post.title, reason, post.body.slice(0, 120))
            }
            onCreateEvent={handleCreateCommunityEvent}
            onViewEvent={(ev) => setSelectedEvent(ev)}
            onToggleEventRsvp={handleToggleRsvp}
            onToggleEventReminder={handleToggleEventReminder}
            onCreateHousehold={handleCreateHousehold}
            onAddHouseholdMember={handleAddHouseholdMember}
            onAddHouseholdAnnouncement={handleAddHouseholdAnnouncement}
            onAddHouseholdExpense={handleAddHouseholdExpense}
            onDeleteHouseholdExpense={handleDeleteHouseholdExpense}
            onToggleExpenseSplitSettled={handleToggleExpenseSplitSettled}
            onAddHouseholdChore={handleAddHouseholdChore}
            onToggleHouseholdChore={handleToggleHouseholdChore}
            onDeleteHouseholdChore={handleDeleteHouseholdChore}
            onAddHouseholdGrocery={handleAddHouseholdGrocery}
            onToggleHouseholdGrocery={handleToggleHouseholdGrocery}
            onDeleteHouseholdGrocery={handleDeleteHouseholdGrocery}
            onAddHouseholdChecklistItem={handleAddHouseholdChecklistItem}
            onToggleHouseholdChecklistItem={handleToggleHouseholdChecklistItem}
            onDeleteHouseholdChecklistItem={handleDeleteHouseholdChecklistItem}
            onSaveHouseholdAgreement={handleSaveHouseholdAgreement}
            onGoToDiscover={() => setMainPage('discover')}
          />
          </Suspense>
        )}

        {mainPage === 'profile' && (
          <Suspense fallback={<PageSkeleton />}>
            <ProfilePage
            currentUser={currentUser}
            userListings={userListings}
            visitRequests={visitRequests}
            unreadNotificationCount={unreadSmartCount}
            listingMetrics={listingMetrics}
            subscription={subscription}
            actorRole={actorRole}
            dataRequests={dataRequests}
            blockedUsers={blockedIds.map((bid) => {
              const candidatePool = currentUser.isDemo
                ? [...liveCandidates, ...SEED_CANDIDATES]
                : liveCandidates;
              const found =
                candidatePool.find((p) => p.id === bid) ||
                chatThreads.find((t) => t.profile.id === bid)?.profile ||
                connectionRequests.find((r) => r.profile.id === bid)?.profile;
              return { id: bid, name: found?.displayName || `Member (${bid.slice(0, 6)})` };
            })}
            onToggleListingStatus={handleToggleListingStatus}
            onEditListing={(post) => {
              setEditingPost(post);
              setIsCreatePostOpen(true);
            }}
            onDeleteListing={handleDeleteListing}
            onOpenCreatePost={() => {
              setEditingPost(null);
              setIsCreatePostOpen(true);
            }}
            onOpenNotifications={() => setIsNotificationCenterOpen(true)}
            onOpenAIAssistant={() => setIsAIAssistantOpen(true)}
            onOpenOperationsConsole={() => setIsOpsConsoleOpen(true)}
            onOpenFeedback={() => setIsFeedbackOpen(true)}
            onOpenSubscriptions={() => setIsSubscriptionOpen(true)}
            onExportMyData={handleExportMyData}
            onRequestDataDeletion={handleRequestDataDeletion}
            onUpdateVisitStatus={handleUpdateVisitStatus}
            onSubmitVerification={handleSubmitVerification}
            onUnblockUser={handleUnblockUser}
            onUpdateUser={(updated) => setCurrentUser(updated)}
            onResetDemoData={currentUser.isDemo ? resetDemoData : undefined}
            onOpenMyHome={() => {
              setGroupsInitialTab('home');
              setMainPage('groups');
            }}
            onNavigatePage={(page) => {
              if (page === 'groups') setGroupsInitialTab('feed');
              setMainPage(page);
            }}
            onLogout={async () => {
              await signOut();
              resetWorkspaceSession('welcome');
            }}
            onNavigateAuth={(page) => {
              if (page === 'vibe-quiz' || page === 'intent-select') {
                setIsUpdatingProfile(true);
                setPendingIntent(currentUser.intent);
                setPendingBasic({
                  displayName: currentUser.displayName,
                  avatarUrl: currentUser.avatarUrl,
                  age: currentUser.age,
                  gender: currentUser.gender,
                  city: currentUser.city,
                  occupation: currentUser.occupation,
                  bio: currentUser.bio,
                });
              } else {
                resetWorkspaceSession(page);
                return;
              }
              setIsAuthenticated(false);
              setAuthPage(page);
            }}
          />
          </Suspense>
        )}
      </div>
    );
  };

  return (
    <AppLayout
      activePage={mainPage}
      onPageChange={(page) => {
        setSelectedCandidate(null);
        if (page === 'groups') setGroupsInitialTab('feed');
        setMainPage(page);
      }}
      onOpenCreatePost={() => {
        setEditingPost(null);
        setIsCreatePostOpen(true);
      }}
      onBackPress={handleBackPress}
      pendingRequestsCount={pendingReceivedCount}
      savedCount={savedIds.length}
      unreadNotificationCount={unreadSmartCount}
      onOpenNotifications={() => setIsNotificationCenterOpen(true)}
      isAuthenticated={isAuthenticated && !showSplash}
      selectedCity={selectedCityFilter}
      onOpenCityPicker={() => setIsCityPickerOpen(true)}
      discoverTab={discoverTab}
      discoverViewMode={discoverViewMode}
      onSelectDiscoverMode={(nextTab, nextView) => {
        setDiscoverTab(nextTab);
        if (nextView) setDiscoverViewMode(nextView);
      }}
      searchQuery={discoverSearch}
      onSearchChange={setDiscoverSearch}
      onOpenMyHome={() => {
        setSelectedCandidate(null);
        setGroupsInitialTab('home');
        setMainPage('groups');
      }}
      isMyHomeActive={mainPage === 'groups' && groupsInitialTab === 'home'}
      userAvatarUrl={currentUser.avatarUrl}
      userName={currentUser.displayName}
      isDemo={currentUser.isDemo}
      onResetDemoData={currentUser.isDemo ? resetDemoData : undefined}
    >
      {renderContent()}

      <CityPickerModal
        isOpen={isCityPickerOpen}
        selectedCity={selectedCityFilter}
        onSelectCity={(city) => {
          setSelectedCityFilter(city);
          setMainPage('discover');
        }}
        onClose={() => setIsCityPickerOpen(false)}
      />

      <CreatePostModal
        isOpen={isCreatePostOpen}
        editingPost={editingPost}
        userId={currentUser.id}
        isDemo={currentUser.isDemo}
        defaultCity={currentUser.city}
        onClose={() => {
          setIsCreatePostOpen(false);
          setEditingPost(null);
        }}
        onPublish={handleSaveOrPublishListing}
      />

      <EventDetailModal
        event={selectedEvent}
        isSaved={selectedEvent ? savedIds.includes(selectedEvent.id) : false}
        isRsvped={selectedEvent ? rsvpEventIds.includes(selectedEvent.id) : false}
        isReminded={selectedEvent ? reminderEventIds.includes(selectedEvent.id) : false}
        onToggleSave={handleToggleSave}
        onToggleRsvp={handleToggleRsvp}
        onToggleReminder={handleToggleEventReminder}
        onClose={() => setSelectedEvent(null)}
      />

      <NotificationCenterModal
        isOpen={isNotificationCenterOpen}
        notifications={smartNotifications}
        prefs={notificationPrefs}
        onClose={() => setIsNotificationCenterOpen(false)}
        onMarkRead={async (ids) => {
          setReadNotificationIds((prev) => [...new Set([...prev, ...ids])]);
          if (!currentUser.isDemo) {
            await markNotificationsReadInDb(ids);
          }
        }}
        onNavigateNotification={(item) => {
          if (item.eventId) {
            const ev = activeEventsPool.find((e) => e.id === item.eventId);
            if (ev) {
              setSelectedEvent(ev);
              return;
            }
          }
          setMainPage(item.linkPage);
        }}
        onUpdatePrefs={handleUpdateNotificationPrefs}
      />

      <CompareRoommatesModal
        isOpen={isCompareOpen}
        candidates={compareIds
          .filter((cid) => !blockedIds.includes(cid))
          .map((cid) => {
            const candidatePool = currentUser.isDemo
              ? [...liveCandidates, ...SEED_CANDIDATES]
              : liveCandidates;
            const prof =
              candidatePool.find((p) => p.id === cid) ||
              (() => {
                const post = [...userListings, ...liveActiveListings].find((l) => l.id === cid);
                if (!post) return undefined;
                return {
                  ...currentUser,
                  id: post.id,
                  displayName: post.type === 'room' ? currentUser.displayName : post.title,
                  city: post.city,
                  budget: post.price,
                } as UserProfile;
              })();
            if (!prof) return null;
            const { vibeMatch, mutualInterests } = calculateVibeMatch(currentUser, prof);
            return {
              profile: prof,
              vibeMatch,
              isSaved: savedIds.includes(prof.id),
              connectionStatus: 'none' as const,
              mutualInterests,
            };
          })
          .filter(Boolean) as CandidateCard[]}
        onClose={() => setIsCompareOpen(false)}
        onRemoveCandidate={(id) => setCompareIds((prev) => prev.filter((x) => x !== id))}
        onClearAll={() => {
          setCompareIds([]);
          setIsCompareOpen(false);
        }}
        onViewProfile={(candidate) => setSelectedCandidate(candidate)}
      />

      <Suspense fallback={null}>
        <AIAssistantModal
          isOpen={isAIAssistantOpen}
          currentUser={currentUser}
          savedCount={savedIds.length}
          pendingRequestsCount={pendingReceivedCount}
          householdsCount={households.length}
          onClose={() => setIsAIAssistantOpen(false)}
          onNavigatePage={(page) => {
            if (page === 'groups') setGroupsInitialTab('home');
            setMainPage(page);
          }}
        />

        <OperationsConsoleModal
        isOpen={isOpsConsoleOpen}
        isDemo={Boolean(currentUser.isDemo)}
        actorRole={actorRole}
        analytics={computeAggregatedAnalytics({
          profilesCount: (currentUser.isDemo ? SEED_CANDIDATES.length : liveCandidates.length) + 1,
          completedProfilesCount:
            (currentUser.isDemo ? SEED_CANDIDATES.length : liveCandidates.length) +
            (calculateProfileCompletion(currentUser).percent >= 70 ? 1 : 0),
          listingsCount: currentUser.isDemo
            ? userListings.filter((l) => l.status === 'active').length +
              SEED_CANDIDATES.filter((c) => c.intent === 'has-place').length
            : liveActiveListings.length,
          requests: connectionRequests,
          posts: communityPosts,
          events: activeEventsPool,
          households,
        })}
        reports={safetyReports}
        auditLogs={auditLogs}
        feedbackItems={feedbackItems}
        onClose={() => setIsOpsConsoleOpen(false)}
        onUpdateReportStatus={handleUpdateModerationReport}
        onUpdateFeedbackStatus={handleUpdateFeedbackStatus}
      />
      </Suspense>

      <FeedbackModal
        isOpen={isFeedbackOpen}
        userId={currentUser.id}
        isDemo={Boolean(currentUser.isDemo)}
        previousSubmissions={feedbackItems}
        onClose={() => setIsFeedbackOpen(false)}
        onSubmit={handleSubmitFeedback}
      />

      <SubscriptionModal
        isOpen={isSubscriptionOpen}
        isDemo={Boolean(currentUser.isDemo)}
        subscription={subscription}
        onClose={() => setIsSubscriptionOpen(false)}
        onUpdateSubscription={handleUpdateSubscription}
      />

      {isPasswordRecovery && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Reset Password"
          className="fixed inset-0 z-[130] bg-[#0F172A]/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (recoveryPassword.length < 6) {
                setRecoveryStatus('Password must be at least 6 characters.');
                return;
              }
              if (recoveryPassword !== recoveryConfirm) {
                setRecoveryStatus('Passwords do not match.');
                return;
              }
              setRecoverySaving(true);
              setRecoveryStatus('');
              const { error } = await supabase.auth.updateUser({ password: recoveryPassword });
              setRecoverySaving(false);
              if (error) {
                setRecoveryStatus(error.message);
              } else {
                setRecoveryPassword('');
                setRecoveryConfirm('');
                clearPasswordRecovery();
              }
            }}
            className="w-full max-w-sm bg-white rounded-[28px] p-6 shadow-2xl space-y-4 animate-fade-in"
          >
            <div>
              <h2 className="text-lg font-extrabold text-[#181614]">Set New Password</h2>
              <p className="text-xs text-[#646561] mt-0.5">
                Enter your new LivSync password below to complete recovery.
              </p>
            </div>
            <div className="space-y-2.5">
              <input
                type="password"
                aria-label="New password"
                placeholder="New password (min 6 chars)"
                value={recoveryPassword}
                onChange={(e) => setRecoveryPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAE8E3] text-sm outline-none focus:border-[#FAA75B]"
              />
              <input
                type="password"
                aria-label="Confirm new password"
                placeholder="Confirm new password"
                value={recoveryConfirm}
                onChange={(e) => setRecoveryConfirm(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAE8E3] text-sm outline-none focus:border-[#FAA75B]"
              />
            </div>
            {recoveryStatus && (
              <p className="text-xs text-rose-600 font-medium">{recoveryStatus}</p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={clearPasswordRecovery}
                className="flex-1 py-2.5 rounded-xl bg-[#F5F4F2] hover:bg-[#EAE8E3] text-xs font-bold text-[#181614]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={recoverySaving}
                className="flex-1 py-2.5 rounded-xl bg-[#FAA75B] hover:bg-[#F2923E] text-[#181614] text-xs font-bold disabled:opacity-50"
              >
                {recoverySaving ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>
      )}
      <CallModal
        call={activeCall}
        currentUserId={currentUser.id}
        isDemo={Boolean(currentUser.isDemo)}
        onClose={() => setActiveCall(null)}
      />

      <CookieConsentBanner
        onOpenLegal={(tab) => {
          setLegalTab(tab);
          window.location.hash = `#${tab}`;
        }}
      />
    </AppLayout>
  );
}
