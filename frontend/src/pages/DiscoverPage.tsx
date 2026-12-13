import { useState, useMemo } from 'react';
import {
  Search,
  SlidersHorizontal,
  MapPin,
  Home,
  Users,
  Calendar,
  Heart,
  Bell,
  Map as MapIcon,
  List,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  X,
  Clock,
  Users2,
  AlertTriangle,
  Flame,
  Scale,
  Bot,
} from 'lucide-react';
import type {
  UserProfile,
  CandidateCard,
  CommunityEvent,
  UserListingPost,
  SwipeDecision,
} from '@/types';
import { SEED_CANDIDATES } from '@/data/mockCandidates';
import { SEED_EVENTS } from '@/data/mockEvents';
import { calculateVibeMatch } from '@/utils/vibeEngine';
import {
  buildSwipeDeck,
  getDailyMatchSuggestions,
  getTodayDateKey,
} from '@/utils/matchingPhase3';
import { parseNaturalLanguageSearch } from '@/utils/aiPhase6';
import { Avatar } from '@/components/ui/Avatar';
import { RealMapView } from '@/components/map/RealMapView';
import { SwipeDeck } from '@/components/discovery/SwipeDeck';
import { DailySuggestionsStrip } from '@/components/discovery/DailySuggestionsStrip';
import type { AppNotification } from '@/services/liveDataService';

interface Props {
  currentUser: UserProfile;
  savedIds: string[];
  blockedIds?: string[];
  rsvpEventIds?: string[];
  pendingRequestsCount?: number;
  readNotificationIds?: string[];
  interestedIds?: string[];
  skippedIds?: string[];
  connectedIds?: string[];
  dismissedDailyIds?: string[];
  compareIds?: string[];
  mutualMatchProfile?: UserProfile | null;
  liveCandidates?: UserProfile[];
  liveActiveListings?: (UserListingPost & { userId?: string })[];
  liveEvents?: CommunityEvent[];
  liveNotifications?: AppNotification[];
  liveLoading?: boolean;
  liveError?: string | null;
  unreadNotificationCount?: number;
  onRetrySync?: () => void;
  onMarkNotificationsRead?: (ids: string[]) => void;
  onOpenNotifications?: () => void;
  onOpenCommunity?: () => void;
  onOpenAIAssistant?: () => void;
  onToggleSave: (id: string) => void;
  onSwipe?: (candidate: CandidateCard, decision: SwipeDecision) => void;
  onResetSkipped?: () => void;
  onDismissDailySuggestion?: (targetId: string) => void;
  onToggleCompare?: (profileId: string) => void;
  onOpenCompareModal?: () => void;
  onDismissMutualBanner?: () => void;
  onMessageMatch?: (profile: UserProfile) => void;
  userListings?: UserListingPost[];
  onViewProfile: (candidate: CandidateCard) => void;
  onViewEvent?: (event: CommunityEvent) => void;
  onToggleDemoMode?: () => void;
  onNavigateAuth?: (page: 'welcome' | 'register' | 'login') => void;
  onOpenProfile?: () => void;
  onOpenRequests?: () => void;
}

const DEFAULT_ROOM_IMG =
  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=900&auto=format&fit=crop&q=80';

const ROOM_AMENITY_FILTERS = ['Wi-Fi', 'AC', 'Parking', 'Kitchen', 'Washing Machine'];

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning!';
  if (hour < 17) return 'Good afternoon!';
  return 'Good evening!';
}

export function DiscoverPage({
  currentUser,
  savedIds,
  blockedIds = [],
  rsvpEventIds = [],
  pendingRequestsCount = 0,
  readNotificationIds = [],
  interestedIds = [],
  skippedIds = [],
  connectedIds = [],
  dismissedDailyIds = [],
  compareIds = [],
  mutualMatchProfile = null,
  liveCandidates = [],
  liveActiveListings = [],
  liveEvents = [],
  liveNotifications = [],
  liveLoading = false,
  liveError = null,
  unreadNotificationCount,
  onRetrySync,
  onMarkNotificationsRead,
  onOpenNotifications,
  onOpenCommunity,
  onOpenAIAssistant,
  onToggleSave,
  onSwipe,
  onResetSkipped,
  onDismissDailySuggestion,
  onToggleCompare,
  onOpenCompareModal,
  onDismissMutualBanner,
  onMessageMatch,
  userListings = [],
  onViewProfile,
  onViewEvent,
  onToggleDemoMode,
  onNavigateAuth,
  onOpenProfile,
  onOpenRequests,
}: Props) {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'all' | 'room' | 'roommate' | 'events'>('all');
  const [viewMode, setViewMode] = useState<'list' | 'swipe' | 'map'>('list');
  const [showFilters, setShowFilters] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  // Advanced Filters (Features 25, 30, 34)
  const [cityFilter, setCityFilter] = useState('all');
  const [maxBudgetFilter, setMaxBudgetFilter] = useState<number>(25000);
  const [furnishingFilter, setFurnishingFilter] = useState<string>('all');
  const [roomTypeFilter, setRoomTypeFilter] = useState<'all' | 'private' | 'shared'>('all');
  const [bathroomFilter, setBathroomFilter] = useState<'all' | 'attached' | 'shared'>('all');
  const [amenityFilters, setAmenityFilters] = useState<string[]>([]);
  const [genderFilter, setGenderFilter] = useState<'any' | 'male' | 'female'>('any');
  const [moveInFilter, setMoveInFilter] = useState<string>('');
  const [hideDealbreakers, setHideDealbreakers] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'smart' | 'budget-asc' | 'availability'>('smart');

  const [selectedMapId, setSelectedMapId] = useState<string | null>(null);
  const [showMapSheet, setShowMapSheet] = useState(true);

  const realCandidates: CandidateCard[] = useMemo(() => {
    if (currentUser.isDemo) return [];
    return liveCandidates
      .filter((c) => c.id !== currentUser.id && !blockedIds.includes(c.id))
      .map((candidateProfile) => {
        const { vibeMatch, mutualInterests } = calculateVibeMatch(currentUser, candidateProfile);
        return {
          profile: candidateProfile,
          vibeMatch,
          isSaved: savedIds.includes(candidateProfile.id),
          connectionStatus: 'none' as const,
          mutualInterests,
        };
      });
  }, [currentUser, liveCandidates, blockedIds, savedIds]);

  const listingSource = currentUser.isDemo ? userListings : liveActiveListings;

  const customCandidateCards: CandidateCard[] = useMemo(() => {
    const profileLookup = new Map(liveCandidates.map((p) => [p.id, p]));
    return listingSource
      .filter((post) => post.status === 'active' && (post.type === 'room' || post.type === 'roommate'))
      .filter((post) => {
        const ownerId = (post as { userId?: string }).userId;
        return !ownerId || !blockedIds.includes(ownerId);
      })
      .map((post) => {
        const ownerId = (post as { userId?: string }).userId;
        const ownerProfile =
          ownerId && profileLookup.get(ownerId) ? profileLookup.get(ownerId)! : currentUser;
        const profile: UserProfile = {
          ...ownerProfile,
          id: post.id,
          displayName: post.type === 'room' ? ownerProfile.displayName : post.title,
          city: post.city || ownerProfile.city,
          bio: post.description || ownerProfile.bio,
          intent: post.type === 'room' ? 'has-place' : 'seeking-room',
          budget: post.price,
          avatarUrl:
            post.type === 'roommate'
              ? post.photoUrl || ownerProfile.avatarUrl
              : ownerProfile.avatarUrl,
          roomInfo:
            post.type === 'room'
              ? {
                  title: post.title,
                  locality: post.locality || post.city,
                  rentPerPerson: post.price,
                  deposit: post.deposit,
                  maintenanceFee: post.maintenanceFee,
                  utilitiesFee: post.utilitiesFee,
                  internetFee: post.internetFee,
                  otherCharges: post.otherCharges,
                  roomType: post.roomType || 'private',
                  bathroomType: post.bathroomType || 'attached',
                  totalCapacity: post.bedrooms ? post.bedrooms + 1 : 2,
                  currentOccupants: 1,
                  furnishing: post.furnishing || 'fully-furnished',
                  amenities:
                    post.amenities && post.amenities.length > 0 ? post.amenities : ['Wi-Fi', 'AC'],
                  photoUrls: [post.photoUrl || DEFAULT_ROOM_IMG],
                  description: post.description,
                  availableFrom: post.availableFrom,
                  availableFromDate: post.availableFromDate,
                  occupiedUntilDate: post.occupiedUntilDate,
                  minimumStay: post.minimumStay,
                  minStayMonths: post.minStayMonths,
                  approxLat: post.approxLat,
                  approxLng: post.approxLng,
                  privateAddress: post.privateAddress,
                  visitSlots: post.visitSlots,
                  verificationStatus: post.verificationStatus,
                  verificationLevel: post.verificationLevel,
                }
              : undefined,
        };
        const { vibeMatch, mutualInterests } = calculateVibeMatch(currentUser, profile);
        return {
          profile,
          vibeMatch,
          isSaved: savedIds.includes(profile.id),
          connectionStatus: 'none' as const,
          mutualInterests,
        };
      });
  }, [listingSource, liveCandidates, blockedIds, currentUser, savedIds]);

  const customEvents: CommunityEvent[] = useMemo(() => {
    return listingSource
      .filter((post) => post.status === 'active' && post.type === 'event')
      .map((post) => ({
        id: post.id,
        title: post.title,
        city: post.city || currentUser.city,
        locality: post.locality || post.city,
        dateLabel: post.availableFrom || 'This Weekend',
        timeLabel: '6:00 PM',
        price: post.price,
        category: 'Mixer',
        attendeesCount: 1,
        photoUrl:
          post.photoUrl ||
          'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?w=900&auto=format&fit=crop&q=80',
        organizerName: currentUser.displayName,
        organizerAvatar: currentUser.avatarUrl,
        description: post.description,
        tags: ['Community Hosted', post.city],
      }));
  }, [listingSource, currentUser]);

  const demoCandidates = useMemo(() => {
    if (!currentUser.isDemo) return [];
    return SEED_CANDIDATES.filter(
      (c) => c.id !== currentUser.id && !blockedIds.includes(c.id)
    ).map((candidate) => {
      const { vibeMatch, mutualInterests } = calculateVibeMatch(currentUser, candidate);
      return {
        profile: candidate,
        vibeMatch,
        isSaved: savedIds.includes(candidate.id),
        connectionStatus: 'none' as const,
        mutualInterests,
      };
    });
  }, [currentUser, blockedIds, savedIds]);

  const activeCandidateList = useMemo(
    () => [...customCandidateCards, ...(currentUser.isDemo ? demoCandidates : realCandidates)],
    [customCandidateCards, currentUser.isDemo, demoCandidates, realCandidates]
  );

  const todayKey = useMemo(() => getTodayDateKey(), []);
  const parsedNl = useMemo(() => parseNaturalLanguageSearch(search), [search]);

  const applyInterpretedNlFilters = () => {
    if (parsedNl.tab) setTab(parsedNl.tab);
    if (parsedNl.city) setCityFilter(parsedNl.city);
    if (parsedNl.maxBudget) setMaxBudgetFilter(parsedNl.maxBudget);
    if (parsedNl.roomType) setRoomTypeFilter(parsedNl.roomType);
    if (parsedNl.bathroomType) setBathroomFilter(parsedNl.bathroomType);
    if (parsedNl.furnishing) setFurnishingFilter(parsedNl.furnishing);
    if (parsedNl.gender) setGenderFilter(parsedNl.gender);
    if (parsedNl.amenities.length > 0) setAmenityFilters(parsedNl.amenities);
    setSearch('');
  };

  const dailySuggestions = useMemo(
    () =>
      getDailyMatchSuggestions(activeCandidateList, {
        dateKey: todayKey,
        blockedIds,
        skippedIds,
        dismissedIds: dismissedDailyIds,
        connectedIds,
        maxItems: 4,
      }),
    [activeCandidateList, todayKey, blockedIds, skippedIds, dismissedDailyIds, connectedIds]
  );

  const activeEventsList = useMemo(
    () =>
      currentUser.isDemo ? [...customEvents, ...SEED_EVENTS] : [...customEvents, ...liveEvents],
    [currentUser.isDemo, customEvents, liveEvents]
  );

  // Filter & Smart Rank candidates
  const filteredCandidates = useMemo(() => {
    let list = activeCandidateList;
    if (tab === 'room') list = list.filter((c) => c.profile.intent === 'has-place');
    if (tab === 'roommate') list = list.filter((c) => c.profile.intent === 'seeking-room');
    if (tab === 'events') return [];

    if (cityFilter !== 'all') list = list.filter((c) => c.profile.city === cityFilter);
    list = list.filter((c) => {
      const price = c.profile.roomInfo?.rentPerPerson ?? c.profile.budget;
      return price <= maxBudgetFilter;
    });

    if (genderFilter !== 'any') {
      list = list.filter((c) => c.profile.gender === genderFilter);
    }

    if (furnishingFilter !== 'all') {
      list = list.filter((c) => c.profile.roomInfo?.furnishing === furnishingFilter);
    }

    if (roomTypeFilter !== 'all') {
      list = list.filter((c) => (c.profile.roomInfo?.roomType || 'private') === roomTypeFilter);
    }

    if (bathroomFilter !== 'all') {
      list = list.filter(
        (c) => (c.profile.roomInfo?.bathroomType || 'attached') === bathroomFilter
      );
    }

    if (amenityFilters.length > 0) {
      list = list.filter((c) => {
        const am = (c.profile.roomInfo?.amenities || []).map((a) => a.toLowerCase());
        return amenityFilters.every((req) =>
          am.some((item) => item.includes(req.toLowerCase().replace('-', ''))) ||
          am.some((item) => item.includes(req.toLowerCase()))
        );
      });
    }

    if (moveInFilter) {
      const targetMs = new Date(moveInFilter).getTime();
      list = list.filter((c) => {
        const avail = c.profile.roomInfo?.availableFromDate || c.profile.moveInDate;
        if (!avail) return true;
        return new Date(avail).getTime() <= targetMs + 1000 * 60 * 60 * 24 * 14;
      });
    }

    if (hideDealbreakers) {
      list = list.filter((c) => c.vibeMatch.dealbreakerConflicts.length === 0);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (c) =>
          c.profile.displayName.toLowerCase().includes(q) ||
          c.profile.occupation.toLowerCase().includes(q) ||
          c.profile.city.toLowerCase().includes(q) ||
          c.profile.roomInfo?.locality.toLowerCase().includes(q) ||
          c.profile.roomInfo?.title?.toLowerCase().includes(q) ||
          c.profile.interests.some((i) => i.toLowerCase().includes(q))
      );
    }

    return [...list].sort((a, b) => {
      if (sortBy === 'budget-asc') {
        const pa = a.profile.roomInfo?.rentPerPerson ?? a.profile.budget;
        const pb = b.profile.roomInfo?.rentPerPerson ?? b.profile.budget;
        return pa - pb;
      }
      if (sortBy === 'availability') {
        return b.vibeMatch.availabilityMatchScore - a.vibeMatch.availabilityMatchScore;
      }
      // Smart Match: prioritize dealbreaker-free + city match + vibe score
      const scoreA =
        a.vibeMatch.overallScore +
        (a.profile.city === currentUser.city ? 6 : 0) -
        a.vibeMatch.dealbreakerConflicts.length * 20;
      const scoreB =
        b.vibeMatch.overallScore +
        (b.profile.city === currentUser.city ? 6 : 0) -
        b.vibeMatch.dealbreakerConflicts.length * 20;
      return scoreB - scoreA;
    });
  }, [
    activeCandidateList,
    tab,
    cityFilter,
    maxBudgetFilter,
    genderFilter,
    furnishingFilter,
    roomTypeFilter,
    bathroomFilter,
    amenityFilters,
    moveInFilter,
    hideDealbreakers,
    search,
    sortBy,
    currentUser.city,
  ]);

  const swipeDeck = useMemo(
    () =>
      buildSwipeDeck(
        tab === 'events' ? activeCandidateList : filteredCandidates,
        {
          interestedIds,
          skippedIds,
          blockedIds,
          connectedIds,
        }
      ),
    [
      tab,
      activeCandidateList,
      filteredCandidates,
      interestedIds,
      skippedIds,
      blockedIds,
      connectedIds,
    ]
  );

  const filteredEvents = useMemo(() => {
    if (tab !== 'events' && tab !== 'all') return [];
    let list = activeEventsList;
    if (cityFilter !== 'all') list = list.filter((e) => e.city === cityFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.city.toLowerCase().includes(q) ||
          e.locality.toLowerCase().includes(q) ||
          e.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    return list;
  }, [activeEventsList, tab, cityFilter, search]);

  const cities = useMemo(() => {
    const all = [
      ...(currentUser.isDemo
        ? SEED_CANDIDATES.map((c) => c.city)
        : activeCandidateList.map((c) => c.profile.city)),
      ...activeEventsList.map((e) => e.city),
    ].filter(Boolean);
    return [...new Set(all)];
  }, [currentUser.isDemo, activeCandidateList, activeEventsList]);

  const activeFilterChips = useMemo(() => {
    const chips: { key: string; label: string; clear: () => void }[] = [];
    if (cityFilter !== 'all') {
      chips.push({ key: 'city', label: `City: ${cityFilter}`, clear: () => setCityFilter('all') });
    }
    if (maxBudgetFilter < 25000) {
      chips.push({
        key: 'budget',
        label: `Max ₹${maxBudgetFilter.toLocaleString()}`,
        clear: () => setMaxBudgetFilter(25000),
      });
    }
    if (furnishingFilter !== 'all') {
      chips.push({
        key: 'furnishing',
        label: furnishingFilter.replace('-', ' '),
        clear: () => setFurnishingFilter('all'),
      });
    }
    if (roomTypeFilter !== 'all') {
      chips.push({
        key: 'roomType',
        label: `${roomTypeFilter} room`,
        clear: () => setRoomTypeFilter('all'),
      });
    }
    if (bathroomFilter !== 'all') {
      chips.push({
        key: 'bath',
        label: `${bathroomFilter} bath`,
        clear: () => setBathroomFilter('all'),
      });
    }
    if (genderFilter !== 'any') {
      chips.push({
        key: 'gender',
        label: `Gender: ${genderFilter}`,
        clear: () => setGenderFilter('any'),
      });
    }
    if (moveInFilter) {
      chips.push({
        key: 'moveIn',
        label: `Move-in: ${moveInFilter}`,
        clear: () => setMoveInFilter(''),
      });
    }
    amenityFilters.forEach((am) => {
      chips.push({
        key: `am-${am}`,
        label: am,
        clear: () => setAmenityFilters((prev) => prev.filter((x) => x !== am)),
      });
    });
    if (hideDealbreakers) {
      chips.push({
        key: 'dealbreakers',
        label: 'No dealbreaker conflicts',
        clear: () => setHideDealbreakers(false),
      });
    }
    return chips;
  }, [
    cityFilter,
    maxBudgetFilter,
    furnishingFilter,
    roomTypeFilter,
    bathroomFilter,
    genderFilter,
    moveInFilter,
    amenityFilters,
    hideDealbreakers,
  ]);

  const clearAllFilters = () => {
    setCityFilter('all');
    setMaxBudgetFilter(25000);
    setFurnishingFilter('all');
    setRoomTypeFilter('all');
    setBathroomFilter('all');
    setAmenityFilters([]);
    setGenderFilter('any');
    setMoveInFilter('');
    setHideDealbreakers(false);
  };

  const activeMapCandidate = useMemo(() => {
    if (!selectedMapId) return filteredCandidates[0] || null;
    return (
      filteredCandidates.find((c) => c.profile.id === selectedMapId) ||
      filteredCandidates[0] ||
      null
    );
  }, [selectedMapId, filteredCandidates]);

  const notifications = useMemo(() => {
    if (!currentUser.isDemo && liveNotifications.length > 0) {
      return liveNotifications.map((n) => ({
        id: n.id,
        title: n.title,
        subtitle: n.body,
        isReadFromDb: n.isRead,
        action: () => {
          setShowNotifications(false);
          if (n.linkPage === 'connections') onOpenRequests?.();
        },
      }));
    }
    const items: {
      id: string;
      title: string;
      subtitle: string;
      isReadFromDb?: boolean;
      action?: () => void;
    }[] = [
      {
        id: 'notif-vibe',
        title: `Smart Matches ready in ${currentUser.city || 'your city'}`,
        subtitle: 'Ranked by lifestyle compatibility, budget, and move-in timing.',
        action: () => setShowNotifications(false),
      },
      {
        id: 'notif-events',
        title: 'Weekend Flatmate Mixer',
        subtitle: 'Check the Events tab to RSVP for local meetups.',
        action: () => {
          setTab('events');
          setShowNotifications(false);
        },
      },
    ];
    if (pendingRequestsCount > 0) {
      items.unshift({
        id: 'notif-requests',
        title: `${pendingRequestsCount} pending roommate request${pendingRequestsCount > 1 ? 's' : ''}`,
        subtitle: 'Tap to review and accept incoming match requests.',
        action: () => {
          setShowNotifications(false);
          onOpenRequests?.();
        },
      });
    }
    return items;
  }, [currentUser.isDemo, currentUser.city, liveNotifications, pendingRequestsCount, onOpenRequests]);

  const unreadCount = notifications.filter(
    (n) => !n.isReadFromDb && !readNotificationIds.includes(n.id)
  ).length;

  return (
    <div className="min-h-screen bg-[#F4F7FA] pb-28 text-slate-900">
      {/* ── TOP HEADER ── */}
      <div className="px-4 sm:px-6 pt-5 pb-3 bg-[#F4F7FA]">
        <div className="flex items-center justify-between mb-4 relative">
          <button
            type="button"
            onClick={onOpenProfile}
            className="flex items-center gap-3 text-left group"
          >
            <Avatar
              src={currentUser.avatarUrl || undefined}
              name={currentUser.displayName}
              size="md"
              className="rounded-full ring-2 ring-white shadow-sm"
            />
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight leading-tight group-hover:text-blue-600 transition-colors">
                {getGreeting()}
              </h1>
              <p className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
                <span>{currentUser.city || 'Ahmedabad'}</span>
                <span>•</span>
                <span
                  className={
                    currentUser.isDemo
                      ? 'text-blue-600 font-semibold'
                      : 'text-emerald-600 font-semibold'
                  }
                >
                  {currentUser.isDemo ? 'Demo Preview' : 'Live Network'}
                </span>
              </p>
            </div>
          </button>

          {/* AI Assistant, Community Shortcut + Notification Bell */}
          <div className="flex items-center gap-2 relative">
            {onOpenAIAssistant && (
              <button
                type="button"
                onClick={onOpenAIAssistant}
                aria-label="Open LivSync AI Assistant"
                className="w-9 h-9 rounded-full bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center shadow-xs hover:bg-blue-100 transition"
                title="LivSync AI Assistant"
              >
                <Bot className="w-4 h-4" />
              </button>
            )}
            {onOpenCommunity && (
              <button
                type="button"
                onClick={onOpenCommunity}
                className="px-3 py-1.5 rounded-full bg-white border border-slate-200/80 text-slate-700 hover:text-blue-600 text-[11px] font-bold shadow-xs transition"
              >
                Community
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (onOpenNotifications) onOpenNotifications();
                else setShowNotifications((v) => !v);
              }}
              aria-label="Notifications"
              className="w-10 h-10 rounded-full bg-white border border-slate-200/80 flex items-center justify-center text-slate-700 hover:text-blue-600 shadow-xs transition-all relative"
            >
              <Bell className="w-[18px] h-[18px]" />
              {(unreadNotificationCount ?? unreadCount) > 0 && (
                <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-blue-600 ring-2 ring-white" />
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl border border-slate-200 shadow-xl p-3 z-50 animate-fade-in">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                  <span className="text-xs font-bold text-slate-900">
                    Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
                  </span>
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && onMarkNotificationsRead && (
                      <button
                        type="button"
                        onClick={() => onMarkNotificationsRead(notifications.map((n) => n.id))}
                        className="text-[11px] font-semibold text-blue-600 hover:underline"
                      >
                        Mark read
                      </button>
                    )}
                    <button
                      onClick={() => setShowNotifications(false)}
                      className="text-slate-400 hover:text-slate-700"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="space-y-2 text-xs">
                  {notifications.map((n) => {
                    const isRead = n.isReadFromDb || readNotificationIds.includes(n.id);
                    return (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          onMarkNotificationsRead?.([n.id]);
                          n.action?.();
                        }}
                        className={`w-full text-left p-2.5 rounded-xl border transition ${
                          isRead
                            ? 'bg-slate-50 border-slate-100'
                            : 'bg-blue-50/70 border-blue-100 hover:bg-blue-50'
                        }`}
                      >
                        <p className="font-semibold text-slate-900">{n.title}</p>
                        <p className="text-slate-500 text-[11px] mt-0.5">{n.subtitle}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Account Mode Pill Banner */}
        {currentUser.isDemo ? (
          <div className="mb-3.5 px-3.5 py-2 rounded-xl bg-blue-50/90 border border-blue-200/70 text-blue-900 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="truncate">
                <strong>Demo Mode:</strong> Exploring 20 curated profiles &amp; smart recommendations.
              </span>
            </div>
            {onNavigateAuth && (
              <button
                onClick={() => onNavigateAuth('register')}
                className="font-bold text-blue-600 hover:underline shrink-0 ml-2"
              >
                Sign up
              </button>
            )}
          </div>
        ) : (
          <div className="mb-3.5 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-900 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="truncate">
                <strong>Live Account:</strong> Connected to Supabase. Only verified visible users shown.
              </span>
            </div>
            {onToggleDemoMode && (
              <button
                onClick={onToggleDemoMode}
                className="font-bold text-blue-600 hover:underline shrink-0 ml-2"
              >
                Demo mode
              </button>
            )}
          </div>
        )}

        {/* ── SEARCH BAR + ADVANCED FILTER TOGGLE ── */}
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search neighborhood, room, roommate, interest..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white border border-slate-200/90 text-slate-900 placeholder:text-slate-400 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition shadow-[0_1px_4px_rgba(15,23,42,0.03)]"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            onClick={() => setShowFilters((v) => !v)}
            aria-label="Toggle Advanced Filters"
            className={`w-11 h-[42px] rounded-xl border flex items-center justify-center transition shadow-[0_1px_4px_rgba(15,23,42,0.03)] shrink-0 relative ${
              showFilters || activeFilterChips.length > 0
                ? 'bg-blue-600 border-blue-600 text-white'
                : 'bg-white border-slate-200/90 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            {activeFilterChips.length > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                {activeFilterChips.length}
              </span>
            )}
          </button>
        </div>

        {/* Natural Language Search Interpretation Confirmation (Feature 56) */}
        {parsedNl.interpretedSummary.length > 0 && (
          <div className="mt-2 p-2.5 rounded-xl bg-blue-50/90 border border-blue-200 text-xs flex items-center justify-between gap-2 animate-fade-in">
            <div className="min-w-0">
              <span className="font-bold text-blue-900">Interpreted filters: </span>
              <span className="text-blue-800">{parsedNl.interpretedSummary.join(' • ')}</span>
            </div>
            <button
              type="button"
              onClick={applyInterpretedNlFilters}
              className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold shrink-0"
            >
              Apply Filters
            </button>
          </div>
        )}

        {/* Active Filter Chips */}
        {activeFilterChips.length > 0 && (
          <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {activeFilterChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.clear}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[11px] font-semibold shrink-0 capitalize hover:bg-blue-100 transition"
              >
                <span>{chip.label}</span>
                <X className="w-3 h-3" />
              </button>
            ))}
            <button
              type="button"
              onClick={clearAllFilters}
              className="px-2.5 py-1 text-[11px] font-bold text-slate-500 hover:text-slate-900 shrink-0"
            >
              Clear all
            </button>
          </div>
        )}

        {/* ── ADVANCED FILTER DRAWER (Features 25, 30, 34) ── */}
        {showFilters && (
          <div className="mt-3 p-4 rounded-2xl bg-white border border-slate-200/90 space-y-4 shadow-sm animate-fade-in">
            {/* City */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">City</p>
                {activeFilterChips.length > 0 && (
                  <button
                    onClick={clearAllFilters}
                    className="text-[11px] font-semibold text-blue-600 hover:underline"
                  >
                    Clear all filters
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setCityFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    cityFilter === 'all'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  All Cities
                </button>
                {cities.map((city) => (
                  <button
                    key={city}
                    onClick={() => setCityFilter(city)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      cityFilter === city
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {city}
                  </button>
                ))}
              </div>
            </div>

            {/* Max Budget */}
            <div className="pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-bold text-slate-500 uppercase tracking-wider text-[11px]">
                  Max Monthly Rent / Budget
                </span>
                <span className="font-bold text-blue-600">
                  {maxBudgetFilter >= 25000 ? 'Any' : `Up to ₹${maxBudgetFilter.toLocaleString()}`}
                </span>
              </div>
              <input
                type="range"
                min={5000}
                max={25000}
                step={1000}
                value={maxBudgetFilter}
                onChange={(e) => setMaxBudgetFilter(Number(e.target.value))}
                className="w-full"
              />
            </div>

            {/* Room Specs: Furnishing, Room Type, Bathroom */}
            <div className="pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  Furnishing
                </label>
                <select
                  value={furnishingFilter}
                  onChange={(e) => setFurnishingFilter(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs bg-white outline-none"
                >
                  <option value="all">Any furnishing</option>
                  <option value="fully-furnished">Fully Furnished</option>
                  <option value="semi-furnished">Semi Furnished</option>
                  <option value="unfurnished">Unfurnished</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  Room Type
                </label>
                <select
                  value={roomTypeFilter}
                  onChange={(e) => setRoomTypeFilter(e.target.value as 'all' | 'private' | 'shared')}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs bg-white outline-none"
                >
                  <option value="all">Private or Shared</option>
                  <option value="private">Private Room</option>
                  <option value="shared">Shared Room</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  Bathroom
                </label>
                <select
                  value={bathroomFilter}
                  onChange={(e) =>
                    setBathroomFilter(e.target.value as 'all' | 'attached' | 'shared')
                  }
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs bg-white outline-none"
                >
                  <option value="all">Any Bathroom</option>
                  <option value="attached">Attached</option>
                  <option value="shared">Shared</option>
                </select>
              </div>
            </div>

            {/* Amenities */}
            <div className="pt-2 border-t border-slate-100">
              <p className="text-[10px] font-bold uppercase text-slate-500 mb-1.5">
                Required Amenities
              </p>
              <div className="flex flex-wrap gap-1.5">
                {ROOM_AMENITY_FILTERS.map((am) => {
                  const active = amenityFilters.includes(am);
                  return (
                    <button
                      key={am}
                      type="button"
                      onClick={() =>
                        setAmenityFilters((prev) =>
                          prev.includes(am) ? prev.filter((x) => x !== am) : [...prev, am]
                        )
                      }
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                        active
                          ? 'bg-blue-50 border-blue-500 text-blue-700'
                          : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      {am}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Move-in Date, Gender & Dealbreakers */}
            <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  Move-in By
                </label>
                <input
                  type="date"
                  value={moveInFilter}
                  onChange={(e) => setMoveInFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-500 block mb-1">
                  Gender Preference
                </label>
                <select
                  value={genderFilter}
                  onChange={(e) => setGenderFilter(e.target.value as 'any' | 'male' | 'female')}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs bg-white outline-none"
                >
                  <option value="any">Any</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                Hide profiles with dealbreaker conflicts
              </span>
              <button
                type="button"
                onClick={() => setHideDealbreakers((v) => !v)}
                className={`w-10 h-5 rounded-full transition-colors relative ${
                  hideDealbreakers ? 'bg-[#1D7AFC]' : 'bg-slate-200'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-0.5 ${
                    hideDealbreakers ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          </div>
        )}

        {/* ── CATEGORY TABS ── */}
        <div className="mt-3.5 grid grid-cols-4 gap-2">
          {[
            { key: 'all' as const, label: 'All', icon: Sparkles },
            { key: 'room' as const, label: 'Room', icon: Home },
            { key: 'roommate' as const, label: 'Roommate', icon: Users },
            { key: 'events' as const, label: 'Events', icon: Calendar },
          ].map((t) => {
            const Icon = t.icon;
            const isActive = tab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-semibold transition-all border ${
                  isActive
                    ? 'bg-blue-50 border-blue-500 text-blue-600 shadow-[0_1px_6px_rgba(29,122,252,0.12)]'
                    : 'bg-white border-slate-200/90 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* ── PHASE 3 DISCOVERY MODE SWITCHER (List / Swipe / Map) ── */}
        {tab !== 'events' && (
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <div className="inline-flex items-center bg-white border border-slate-200/90 rounded-xl p-1 gap-1 shadow-2xs">
              {[
                { id: 'list' as const, label: 'List', Icon: List },
                { id: 'swipe' as const, label: 'Swipe', Icon: Flame },
                { id: 'map' as const, label: 'Map', Icon: MapIcon },
              ].map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setViewMode(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition ${
                    viewMode === id
                      ? 'bg-[#1D7AFC] text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {compareIds.length > 0 && (
              <button
                type="button"
                onClick={() => onOpenCompareModal?.()}
                disabled={compareIds.length < 2}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                  compareIds.length >= 2
                    ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                <Scale className="w-3.5 h-3.5" />
                <span>Compare ({compareIds.length}/3)</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── PHASE 3 DAILY MATCH SUGGESTIONS (Feature 28) ── */}
      {tab !== 'events' && viewMode === 'list' && (
        <DailySuggestionsStrip
          dateKey={todayKey}
          suggestions={dailySuggestions}
          savedIds={savedIds}
          compareIds={compareIds}
          onViewProfile={onViewProfile}
          onSaveOrInterested={(cand) => {
            if (!savedIds.includes(cand.profile.id)) onToggleSave(cand.profile.id);
          }}
          onDismiss={(id) => onDismissDailySuggestion?.(id)}
          onToggleCompare={(id) => onToggleCompare?.(id)}
        />
      )}

      {/* ── PHASE 3 SWIPE-TO-MATCH VIEW (Feature 26) ── */}
      {viewMode === 'swipe' && tab !== 'events' ? (
        <div className="px-4 sm:px-6 mt-2">
          <SwipeDeck
            deck={swipeDeck}
            skippedCount={skippedIds.length}
            compareIds={compareIds}
            mutualMatchProfile={mutualMatchProfile}
            onDismissMutualBanner={() => onDismissMutualBanner?.()}
            onMessageMatch={(prof) => onMessageMatch?.(prof)}
            onSwipe={(cand, decision) => onSwipe?.(cand, decision)}
            onResetSkipped={() => onResetSkipped?.()}
            onViewProfile={onViewProfile}
            onToggleCompare={(id) => onToggleCompare?.(id)}
            onSwitchToList={() => setViewMode('list')}
          />
        </div>
      ) : viewMode === 'map' ? (
        <div className="px-4 sm:px-6 mt-1">
          <div className="relative h-[540px] sm:h-[580px] rounded-3xl overflow-hidden border border-slate-200 shadow-sm bg-[#E8EEF4]">
            <RealMapView
              candidates={filteredCandidates}
              selectedId={activeMapCandidate?.profile.id || null}
              onSelectPin={(id) => {
                setSelectedMapId(id);
                setShowMapSheet(true);
              }}
            />

            {showMapSheet && filteredCandidates.length > 0 && (
              <div className="absolute inset-x-0 bottom-0 bg-white rounded-t-3xl shadow-[0_-8px_30px_rgba(15,23,42,0.12)] border-t border-slate-200/80 max-h-[45%] flex flex-col z-[450] animate-fade-in">
                <div className="px-4 pt-3 pb-2 flex items-center justify-between border-b border-slate-100">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                    Recommended {tab === 'roommate' ? 'Roommates' : 'Rooms'} ({filteredCandidates.length})
                  </span>
                  <button
                    onClick={() => setShowMapSheet(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="overflow-y-auto p-3 space-y-2.5">
                  {filteredCandidates.slice(0, 8).map((candidate) => {
                    const isHasPlace = candidate.profile.intent === 'has-place';
                    const photo = isHasPlace
                      ? candidate.profile.roomInfo?.photoUrls?.[0] || DEFAULT_ROOM_IMG
                      : candidate.profile.avatarUrl;
                    const price = isHasPlace
                      ? candidate.profile.roomInfo?.rentPerPerson ?? candidate.profile.budget
                      : candidate.profile.budget;
                    const isSaved = savedIds.includes(candidate.profile.id);

                    return (
                      <div
                        key={candidate.profile.id}
                        onClick={() => onViewProfile(candidate)}
                        className={`flex items-center gap-3 p-2.5 rounded-2xl border cursor-pointer transition-all ${
                          activeMapCandidate?.profile.id === candidate.profile.id
                            ? 'bg-blue-50/60 border-blue-300'
                            : 'bg-white border-slate-200/80 hover:border-blue-200'
                        }`}
                      >
                        {photo ? (
                          <img
                            src={photo}
                            alt={candidate.profile.displayName}
                            className="w-20 h-16 rounded-xl object-cover shrink-0"
                          />
                        ) : (
                          <Avatar
                            name={candidate.profile.displayName}
                            size="lg"
                            className="w-20 h-16 rounded-xl shrink-0"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-xs font-bold text-slate-900 truncate">
                              {isHasPlace
                                ? candidate.profile.roomInfo?.title ||
                                  `Private room in ${candidate.profile.roomInfo?.locality.split(',')[0]}`
                                : `${candidate.profile.displayName}, ${candidate.profile.age}`}
                            </h4>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleSave(candidate.profile.id);
                              }}
                              className="text-slate-400 hover:text-blue-600 shrink-0"
                            >
                              <Heart
                                className={`w-4 h-4 ${isSaved ? 'fill-blue-600 text-blue-600' : ''}`}
                              />
                            </button>
                          </div>
                          <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                            <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>
                              {isHasPlace
                                ? candidate.profile.roomInfo?.locality
                                : `${candidate.profile.city} • ${candidate.profile.occupation}`}
                            </span>
                          </p>
                          <div className="flex items-center justify-between mt-1">
                            <span className="text-xs font-bold text-blue-600">
                              {isHasPlace ? 'Rent: ' : 'Budget: '}₹{price.toLocaleString()}
                              <span className="text-[10px] font-normal text-slate-400"> /month</span>
                            </span>
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md">
                              {candidate.vibeMatch.overallScore}% Match
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {!showMapSheet && activeMapCandidate && (
              <button
                onClick={() => setShowMapSheet(true)}
                className="absolute top-3 left-14 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md text-slate-800 text-xs font-bold shadow-md border border-slate-200 z-[450] hover:bg-white transition"
              >
                Show {filteredCandidates.length} results
              </button>
            )}
          </div>
        </div>
      ) : (
        /* ── LIST FEED MODE ── */
        <div className="px-4 sm:px-6 mt-2 space-y-4">
          {/* Section Label + Smart Match Sort Selector */}
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              {tab === 'events'
                ? 'Recommended Events'
                : sortBy === 'smart'
                ? 'Smart Match Recommendations'
                : tab === 'room'
                ? 'Rooms Available'
                : 'Roommates'}
            </h2>
            {tab !== 'events' ? (
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'smart' | 'budget-asc' | 'availability')}
                className="text-[11px] font-bold text-blue-600 bg-white border border-slate-200 rounded-lg px-2 py-1 outline-none"
                aria-label="Sort results"
              >
                <option value="smart">Smart Match</option>
                <option value="budget-asc">Lowest Rent</option>
                <option value="availability">Move-in Match</option>
              </select>
            ) : (
              <span className="text-[11px] font-semibold text-slate-400">
                {filteredEvents.length} events
              </span>
            )}
          </div>

          {liveLoading && !currentUser.isDemo && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-xs text-slate-500">
              Loading verified profiles &amp; listings...
            </div>
          )}

          {liveError && !currentUser.isDemo && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 flex items-center justify-between gap-3 text-xs">
              <span>{liveError}</span>
              {onRetrySync && (
                <button
                  type="button"
                  onClick={onRetrySync}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold shrink-0"
                >
                  Retry
                </button>
              )}
            </div>
          )}

          {!currentUser.isDemo && !liveLoading && tab !== 'events' && filteredCandidates.length === 0 && (
            <div className="text-center py-10 px-6 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-3.5">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center mx-auto">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-slate-900 font-bold text-base">Your Verified Profile is Live</h3>
                <p className="text-slate-500 text-xs mt-1 max-w-sm mx-auto leading-relaxed">
                  No matching registered members found for your active filters in {currentUser.city || 'your city'} yet.
                </p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 max-w-sm mx-auto text-left text-[11px] text-slate-600 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Post a listing via the + button or explore Demo Mode to test smart matching.</span>
              </div>
              {onToggleDemoMode && (
                <button
                  onClick={onToggleDemoMode}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition active:scale-95"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Explore Demo Listings</span>
                </button>
              )}
            </div>
          )}

          {currentUser.isDemo && tab !== 'events' && filteredCandidates.length === 0 && (
            <div className="text-center py-14 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-2">
              <Users className="w-9 h-9 text-slate-300 mx-auto" />
              <p className="text-slate-800 font-bold text-sm">No matches found</p>
              <p className="text-slate-500 text-xs">Try clearing some filters or adjusting your budget</p>
              {activeFilterChips.length > 0 && (
                <button
                  onClick={clearAllFilters}
                  className="mt-2 px-4 py-1.5 rounded-lg bg-blue-50 text-blue-600 text-xs font-bold"
                >
                  Clear all filters
                </button>
              )}
            </div>
          )}

          {/* ── ROOM & ROOMMATE FEED CARDS ── */}
          {filteredCandidates.map((candidate) => {
            const { profile, vibeMatch } = candidate;
            const isHasPlace = profile.intent === 'has-place';
            const cardPhoto = isHasPlace
              ? profile.roomInfo?.photoUrls?.[0] || DEFAULT_ROOM_IMG
              : profile.avatarUrl;
            const isSaved = savedIds.includes(profile.id);
            const price = isHasPlace
              ? profile.roomInfo?.rentPerPerson ?? profile.budget
              : profile.budget;

            const showAge = profile.privacySettings?.showExactAge ?? true;
            const showOcc = profile.privacySettings?.showOccupation ?? true;
            const showBudget = profile.privacySettings?.showBudget ?? true;

            const cardTitle = isHasPlace
              ? profile.roomInfo?.title ||
                `Single private room in ${profile.roomInfo?.locality.split(',')[0] || profile.city}`
              : showAge
              ? `${profile.displayName}, ${profile.age}`
              : profile.displayName;

            const cardLocation = isHasPlace
              ? profile.roomInfo?.locality || profile.city
              : showOcc
              ? `${profile.city} • ${profile.occupation}`
              : profile.city;

            const isVerified =
              profile.verificationStatus === 'approved' ||
              profile.roomInfo?.verificationStatus === 'approved';

            return (
              <div
                key={profile.id}
                onClick={() => onViewProfile(candidate)}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.04)] hover:shadow-[0_8px_24px_rgba(15,23,42,0.08)] overflow-hidden cursor-pointer transition-all duration-200 group"
              >
                <div className="relative h-52 sm:h-56 bg-slate-100 overflow-hidden">
                  {cardPhoto ? (
                    <img
                      src={cardPhoto}
                      alt={cardTitle}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-blue-600 to-sky-500 flex items-center justify-center text-white text-4xl font-extrabold">
                      {profile.displayName.charAt(0).toUpperCase()}
                    </div>
                  )}

                  <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 pr-12">
                    <span className="px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-md text-[11px] font-bold text-slate-900 shadow-sm flex items-center gap-1">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          vibeMatch.dealbreakerConflicts.length > 0
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                      />
                      {vibeMatch.overallScore}% Match
                    </span>
                    <span className="px-2 py-1 rounded-full bg-slate-900/65 backdrop-blur-md text-[10px] font-semibold text-white">
                      {isHasPlace
                        ? `${profile.roomInfo?.roomType === 'shared' ? 'Shared' : 'Private'} Room`
                        : 'Roommate'}
                    </span>
                    {isVerified && (
                      <span className="px-2 py-1 rounded-full bg-emerald-600/90 backdrop-blur-md text-[10px] font-bold text-white flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" />
                        Verified
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    aria-label={isSaved ? 'Unsave' : 'Save'}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSave(profile.id);
                    }}
                    className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 backdrop-blur-md flex items-center justify-center shadow-md hover:scale-105 active:scale-95 transition-all"
                  >
                    <Heart
                      className={`w-[18px] h-[18px] transition-colors ${
                        isSaved ? 'fill-blue-600 text-blue-600' : 'text-slate-600'
                      }`}
                    />
                  </button>
                </div>

                <div className="p-4">
                  <h3 className="text-[15px] sm:text-base font-bold text-slate-900 leading-snug line-clamp-1">
                    {cardTitle}
                  </h3>

                  <p className="text-xs text-slate-500 flex items-center gap-1 mt-1 truncate">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{cardLocation}</span>
                  </p>

                  {/* Smart Match Reason / Dealbreaker Pill */}
                  {vibeMatch.dealbreakerConflicts.length > 0 ? (
                    <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200/70 rounded-lg px-2 py-1 mt-2 flex items-center gap-1 truncate">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      <span className="truncate">{vibeMatch.dealbreakerConflicts[0]}</span>
                    </p>
                  ) : (
                    <p className="text-[11px] text-blue-700 bg-blue-50/70 rounded-lg px-2 py-1 mt-2 truncate font-medium">
                      Why it fits: {vibeMatch.recommendationReasons.slice(0, 2).join(' • ')}
                    </p>
                  )}

                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      {showBudget || isHasPlace ? (
                        <>
                          <span className="text-xs text-slate-500 font-medium">
                            {isHasPlace ? 'Rent: ' : 'Budget: '}
                          </span>
                          <span className="text-sm font-extrabold text-blue-600">
                            ₹{price.toLocaleString()}
                          </span>
                          <span className="text-[11px] text-slate-400"> /month</span>
                        </>
                      ) : (
                        <span className="text-xs text-slate-400">Budget private</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {onToggleCompare && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleCompare(profile.id);
                          }}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition ${
                            compareIds.includes(profile.id)
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {compareIds.includes(profile.id) ? 'Compared ✓' : '+ Compare'}
                        </button>
                      )}
                      <div className="flex items-center gap-1.5">
                        <Avatar
                          src={profile.avatarUrl || undefined}
                          name={profile.displayName}
                          size="sm"
                          className="w-6 h-6 rounded-full"
                        />
                        <span className="text-[11px] font-semibold text-slate-600">
                          {profile.displayName.split(' ')[0]}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {/* ── EVENTS FEED CARDS ── */}
          {filteredEvents.map((event) => {
            const isSaved = savedIds.includes(event.id);
            const isRsvped = rsvpEventIds.includes(event.id);
            return (
              <div
                key={event.id}
                onClick={() => onViewEvent?.(event)}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.04)] hover:shadow-[0_8px_24px_rgba(15,23,42,0.08)] overflow-hidden cursor-pointer transition-all duration-200 group"
              >
                <div className="relative h-48 sm:h-52 bg-slate-100 overflow-hidden">
                  <img
                    src={event.photoUrl}
                    alt={event.title}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span className="px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-md text-[11px] font-bold text-blue-600 shadow-sm">
                      {event.category}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-slate-900/65 backdrop-blur-md text-[10px] font-semibold text-white flex items-center gap-1">
                      <Users2 className="w-3 h-3" />
                      {event.attendeesCount + (isRsvped ? 1 : 0)} going
                    </span>
                    {isRsvped && (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-[10px] font-bold text-white shadow-sm">
                        RSVP&apos;d
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label={isSaved ? 'Unsave event' : 'Save event'}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSave(event.id);
                    }}
                    className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 backdrop-blur-md flex items-center justify-center shadow-md hover:scale-105 active:scale-95 transition-all"
                  >
                    <Heart
                      className={`w-[18px] h-[18px] ${
                        isSaved ? 'fill-blue-600 text-blue-600' : 'text-slate-600'
                      }`}
                    />
                  </button>
                </div>

                <div className="p-4">
                  <h3 className="text-[15px] sm:text-base font-bold text-slate-900 leading-snug">
                    {event.title}
                  </h3>
                  <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{event.locality}</span>
                  </p>
                  <p className="text-xs text-slate-400 flex items-center gap-1 mt-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>
                      {event.dateLabel}, {event.timeLabel}
                    </span>
                  </p>
                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-xs text-slate-500 font-medium">Price: </span>
                      <span className="text-sm font-extrabold text-blue-600">
                        {event.price === 0 ? 'Free' : `₹${event.price}`}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-blue-600 group-hover:underline">
                      View event →
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── FLOATING "Map view" / "List view" PILL BUTTON ── */}
      {tab !== 'events' && viewMode !== 'swipe' && (
        <div className="fixed bottom-20 md:bottom-7 left-1/2 -translate-x-1/2 z-[460]">
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === 'list' ? 'map' : 'list'))}
            className="px-5 py-2.5 rounded-full bg-[#1D7AFC] hover:bg-blue-700 text-white text-xs font-bold shadow-[0_8px_24px_rgba(29,122,252,0.38)] flex items-center gap-2 transition-all active:scale-95"
          >
            {viewMode === 'list' ? (
              <>
                <MapIcon className="w-4 h-4" />
                <span>Map view</span>
              </>
            ) : (
              <>
                <List className="w-4 h-4" />
                <span>List view</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
