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
import { EmptyState } from '@/components/ui/EmptyState';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { useModalA11y } from '@/hooks/useModalA11y';

interface Props {
  currentUser: UserProfile;
  savedIds: string[];
  blockedIds?: string[];
  rsvpEventIds?: string[];
  pendingRequestsCount?: number;
  interestedIds?: string[];
  skippedIds?: string[];
  connectedIds?: string[];
  dismissedDailyIds?: string[];
  compareIds?: string[];
  mutualMatchProfile?: UserProfile | null;
  liveCandidates?: UserProfile[];
  liveActiveListings?: (UserListingPost & { userId?: string })[];
  liveEvents?: CommunityEvent[];
  liveLoading?: boolean;
  liveError?: string | null;
  unreadNotificationCount?: number;
  onRetrySync?: () => void;
  onOpenNotifications?: () => void;
  onOpenCommunity?: () => void;
  onOpenAIAssistant?: () => void;
  onToggleSave: (id: string) => void;
  onSwipe?: (candidate: CandidateCard, decision: SwipeDecision) => void;
  onUndoSwipe?: (profileId: string) => void;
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
}

const DEFAULT_ROOM_IMG =
  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=900&auto=format&fit=crop&q=80';

const CITY_THUMBNAILS: Record<string, string> = {
  Ahmedabad:
    'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=300&auto=format&fit=crop&q=80',
  Bengaluru:
    'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?w=300&auto=format&fit=crop&q=80',
  Bangalore:
    'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?w=300&auto=format&fit=crop&q=80',
  Mumbai:
    'https://images.unsplash.com/photo-1566552881560-0be862a7c445?w=300&auto=format&fit=crop&q=80',
  Pune:
    'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=300&auto=format&fit=crop&q=80',
  Delhi:
    'https://images.unsplash.com/photo-1587474260584-136574528ed5?w=300&auto=format&fit=crop&q=80',
  'Delhi NCR':
    'https://images.unsplash.com/photo-1587474260584-136574528ed5?w=300&auto=format&fit=crop&q=80',
  Hyderabad:
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=300&auto=format&fit=crop&q=80',
};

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
  interestedIds = [],
  skippedIds = [],
  connectedIds = [],
  dismissedDailyIds = [],
  compareIds = [],
  mutualMatchProfile = null,
  liveCandidates = [],
  liveActiveListings = [],
  liveEvents = [],
  liveLoading = false,
  liveError = null,
  unreadNotificationCount,
  onRetrySync,
  onOpenNotifications,
  onOpenCommunity,
  onOpenAIAssistant,
  onToggleSave,
  onSwipe,
  onUndoSwipe,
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
}: Props) {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'all' | 'room' | 'roommate' | 'events'>('all');
  const [viewMode, setViewMode] = useState<'list' | 'swipe' | 'map'>('list');
  const [showFilters, setShowFilters] = useState(false);

  useModalA11y(showFilters, () => setShowFilters(false));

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
      .filter(
        (post) =>
          post.status === 'active' &&
          (post.type === 'room' || post.type === 'roommate') &&
          post.id !== 'user-post-sample-1'
      )
      .filter((post) => {
        const ownerId = (post as { userId?: string }).userId;
        return !ownerId || (ownerId !== currentUser.id && !blockedIds.includes(ownerId));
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

  const badgeUnreadCount = unreadNotificationCount ?? pendingRequestsCount;

  return (
    <div className="min-h-screen bg-[#FAFAFB] pb-36 md:pb-24 text-[#181614] relative overflow-x-clip">
      {/* Subtle warm ambient corner glow matching the Dribbble concept */}
      <div className="pointer-events-none fixed top-0 left-0 right-0 h-72 bg-gradient-to-b from-[#FCEAD7]/45 via-[#FAFAFB]/80 to-transparent z-0" />

      {/* ── TOP HEADER & HERO ── */}
      <div className="relative z-10 px-4 sm:px-6 pt-5 pb-3">
        <div className="flex items-center justify-between gap-2 mb-4 relative">
          <button
            type="button"
            onClick={onOpenProfile}
            className="flex items-center gap-2 sm:gap-3 text-left group min-w-0 flex-1"
          >
            <Avatar
              src={currentUser.avatarUrl || undefined}
              name={currentUser.displayName}
              size="md"
              className="rounded-full ring-2 ring-white shadow-[0_6px_18px_rgba(24,22,20,0.08)] shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-[15px] sm:text-2xl font-extrabold text-[#181614] tracking-tight leading-tight group-hover:text-[#F2923E] transition-colors truncate">
                {getGreeting()}
              </h1>
              <p className="text-[11px] font-medium text-[#646561] flex items-center gap-1 mt-0.5 truncate">
                <span className="truncate">{currentUser.city || 'Ahmedabad'}</span>
                <span className="shrink-0">•</span>
                <span
                  className={
                    currentUser.isDemo
                      ? 'text-[#DD6F2E] font-semibold whitespace-nowrap shrink-0'
                      : 'text-emerald-600 font-semibold whitespace-nowrap shrink-0'
                  }
                >
                  {currentUser.isDemo ? (
                    <>
                      <span className="sm:hidden">Demo</span>
                      <span className="hidden sm:inline">Demo Preview</span>
                    </>
                  ) : (
                    <>
                      <span className="sm:hidden">Live</span>
                      <span className="hidden sm:inline">Live Network</span>
                    </>
                  )}
                </span>
              </p>
            </div>
          </button>

          {/* AI Assistant, Community Shortcut + Notification Bell */}
          <div className="flex items-center gap-1.5 sm:gap-2 relative shrink-0">
            {onOpenAIAssistant && (
              <button
                type="button"
                onClick={onOpenAIAssistant}
                aria-label="Open LivSync AI Assistant"
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#FDF1E4] text-[#9A471A] flex items-center justify-center shadow-[0_4px_14px_rgba(24,22,20,0.05)] hover:bg-[#FAD8B5]/60 transition"
                title="LivSync AI Assistant"
              >
                <Bot className="w-4 h-4" />
              </button>
            )}
            {onOpenCommunity && (
              <button
                type="button"
                onClick={onOpenCommunity}
                className="px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-full bg-white text-[#181614] hover:text-[#DD6F2E] text-[11px] font-bold shadow-[0_4px_14px_rgba(24,22,20,0.05)] transition whitespace-nowrap"
              >
                Community
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenNotifications?.()}
              aria-label="Notifications"
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white flex items-center justify-center text-[#181614] hover:text-[#F2923E] shadow-[0_4px_14px_rgba(24,22,20,0.05)] transition-all relative"
            >
              <Bell className="w-[18px] h-[18px]" />
              {badgeUnreadCount > 0 && (
                <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-[#FAA75B] ring-2 ring-white" />
              )}
            </button>
          </div>
        </div>

        {/* Account Mode Pill Banner */}
        {currentUser.isDemo ? (
          <div className="mb-3.5 px-4 py-2.5 rounded-2xl bg-[#FDF1E4]/85 text-[#9A471A] flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-3.5 h-3.5 text-[#F2923E] shrink-0" />
              <span className="truncate">
                <strong>Demo Mode:</strong>{' '}
                <span className="hidden sm:inline">Exploring curated profiles &amp; smart matches.</span>
                <span className="sm:hidden">Curated profiles preview</span>
              </span>
            </div>
            {onNavigateAuth && (
              <button
                onClick={() => onNavigateAuth('register')}
                className="font-bold text-[#DD6F2E] hover:underline shrink-0 ml-2"
              >
                Sign up
              </button>
            )}
          </div>
        ) : (
          <div className="mb-3.5 px-4 py-2.5 rounded-2xl bg-emerald-50/90 text-emerald-900 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="truncate">
                <strong>Live Account:</strong> Connected to Supabase. Only verified visible users shown.
              </span>
            </div>
            {onToggleDemoMode && (
              <button
                onClick={onToggleDemoMode}
                className="font-bold text-emerald-700 hover:underline shrink-0 ml-2"
              >
                Demo mode
              </button>
            )}
          </div>
        )}

        {/* ── SEARCH & CITY HUB (Elevated website card on desktop, compact app layout on mobile) ── */}
        <div className="md:bg-white md:rounded-[28px] md:p-5 md:shadow-[0_14px_38px_rgba(24,22,20,0.06)] md:border md:border-[#EFECE8]">
        {/* ── SEARCH BAR + ADVANCED FILTER TOGGLE ── */}
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#FAA75B]" />
            <input
              id="discover-search"
              name="search"
              type="text"
              aria-label="Search rooms, roommates, or cities"
              placeholder="Search city, room, or roommate..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-9 py-3 rounded-[18px] bg-white text-[#181614] placeholder:text-[#8E8F8B] text-sm focus:ring-4 focus:ring-[#FDF1E4] outline-none transition shadow-[0_8px_24px_rgba(24,22,20,0.05)]"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8E8F8B] hover:text-[#181614]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            onClick={() => setShowFilters((v) => !v)}
            aria-label="Toggle Advanced Filters"
            className={`w-12 h-12 rounded-[18px] flex items-center justify-center transition shadow-[0_8px_24px_rgba(24,22,20,0.05)] shrink-0 relative ${
              showFilters || activeFilterChips.length > 0
                ? 'bg-[#FAA75B] text-[#181614] shadow-[0_8px_20px_rgba(250,167,91,0.38)]'
                : 'bg-white text-[#181614] hover:bg-[#FDF1E4]'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            {activeFilterChips.length > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#363E47] text-white text-[9px] font-bold flex items-center justify-center">
                {activeFilterChips.length}
              </span>
            )}
          </button>
        </div>

        {/* ── CIRCULAR DESTINATION / CITY QUICK FILTER STRIP ── */}
        {cities.length > 0 && (
          <div className="mt-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#8E8F8B]">
                Explore by city
              </span>
              {cityFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setCityFilter('all')}
                  className="text-[11px] font-bold text-[#DD6F2E] hover:underline"
                >
                  Show all cities
                </button>
              )}
            </div>
            <div className="flex items-center gap-3.5 overflow-x-auto pb-1 scrollbar-none">
              <button
                type="button"
                onClick={() => setCityFilter('all')}
                className="flex flex-col items-center gap-1.5 shrink-0 group"
              >
                <div
                  className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
                    cityFilter === 'all'
                      ? 'bg-[#363E47] text-white ring-2 ring-[#FAA75B] ring-offset-2 ring-offset-[#FAFAFB] shadow-[0_8px_18px_rgba(54,62,71,0.25)]'
                      : 'bg-white text-[#646561] shadow-[0_6px_16px_rgba(24,22,20,0.05)] group-hover:scale-105'
                  }`}
                >
                  <Sparkles className="w-5 h-5" />
                </div>
                <span
                  className={`text-[11px] font-semibold ${
                    cityFilter === 'all' ? 'text-[#181614] font-bold' : 'text-[#646561]'
                  }`}
                >
                  All
                </span>
              </button>

              {cities.map((city) => {
                const isSelected = cityFilter === city;
                const cityImg = CITY_THUMBNAILS[city];
                return (
                  <button
                    key={city}
                    type="button"
                    onClick={() => setCityFilter(isSelected ? 'all' : city)}
                    className="flex flex-col items-center gap-1.5 shrink-0 group"
                  >
                    <div
                      className={`w-14 h-14 rounded-full overflow-hidden flex items-center justify-center transition-all ${
                        isSelected
                          ? 'ring-2 ring-[#FAA75B] ring-offset-2 ring-offset-[#FAFAFB] shadow-[0_8px_20px_rgba(250,167,91,0.35)] scale-105'
                          : 'ring-2 ring-white shadow-[0_6px_16px_rgba(24,22,20,0.06)] group-hover:scale-105'
                      }`}
                    >
                      {cityImg ? (
                        <img
                          src={cityImg}
                          alt={city}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#FDF1E4] to-[#FAD8B5] flex items-center justify-center text-[#DD6F2E] font-extrabold text-sm">
                          {city.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <span
                      className={`text-[11px] max-w-[68px] truncate ${
                        isSelected ? 'text-[#DD6F2E] font-bold' : 'text-[#646561] font-medium'
                      }`}
                    >
                      {city}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        </div>

        {/* Natural Language Search Interpretation Confirmation (Feature 56) */}
        {parsedNl.interpretedSummary.length > 0 && (
          <div className="mt-2.5 p-3 rounded-2xl bg-[#FDF1E4] text-xs flex items-center justify-between gap-2 animate-fade-in">
            <div className="min-w-0">
              <span className="font-bold text-[#9A471A]">Interpreted filters: </span>
              <span className="text-[#181614]">{parsedNl.interpretedSummary.join(' • ')}</span>
            </div>
            <button
              type="button"
              onClick={applyInterpretedNlFilters}
              className="px-3 py-1.5 rounded-xl bg-[#FAA75B] hover:bg-[#F2923E] text-white text-[11px] font-bold shrink-0"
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
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FDF1E4] text-[#DD6F2E] text-[11px] font-semibold shrink-0 capitalize hover:bg-[#FAD8B5]/60 transition"
              >
                <span>{chip.label}</span>
                <X className="w-3 h-3" />
              </button>
            ))}
            <button
              type="button"
              onClick={clearAllFilters}
              className="px-2.5 py-1 text-[11px] font-bold text-[#646561] hover:text-[#181614] shrink-0"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Filters drawer moved outside z-10 wrapper to root z-[120] */}

        {/* ── CATEGORY TABS ── */}
        <div className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none sm:grid sm:grid-cols-4 sm:gap-2.5 sm:overflow-visible">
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
                className={`flex items-center justify-center gap-1 sm:gap-1.5 py-2.5 px-1.5 sm:px-4 rounded-2xl text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-[#FAA75B] text-[#181614] shadow-[0_8px_18px_rgba(250,167,91,0.32)]'
                    : 'bg-white text-[#646561] hover:text-[#181614] shadow-[0_4px_14px_rgba(24,22,20,0.04)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* ── PHASE 3 DISCOVERY MODE SWITCHER (List / Swipe / Map) ── */}
        {tab !== 'events' && (
          <div className="mt-3 flex items-center justify-between gap-2">
            <div className="inline-flex items-center bg-white rounded-2xl p-1 gap-1 shadow-[0_4px_14px_rgba(24,22,20,0.04)]">
              {[
                { id: 'list' as const, label: 'List', Icon: List },
                { id: 'swipe' as const, label: 'Swipe', Icon: Flame },
                { id: 'map' as const, label: 'Map', Icon: MapIcon },
              ].map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setViewMode(id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[11px] font-bold transition ${
                    viewMode === id
                      ? 'bg-[#363E47] text-white shadow-xs'
                      : 'text-[#646561] hover:bg-[#F5F4F2]'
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
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap shrink-0 transition ${
                  compareIds.length >= 2
                    ? 'bg-[#363E47] text-white hover:bg-[#282E35] shadow-[0_6px_16px_rgba(54,62,71,0.22)]'
                    : 'bg-white text-[#646561] shadow-[0_4px_12px_rgba(24,22,20,0.04)]'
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
            onUndoSwipe={(id) => onUndoSwipe?.(id)}
            onResetSkipped={() => onResetSkipped?.()}
            onViewProfile={onViewProfile}
            onToggleCompare={(id) => onToggleCompare?.(id)}
            onSwitchToList={() => setViewMode('list')}
          />
        </div>
      ) : viewMode === 'map' ? (
        <div className="px-4 sm:px-6 mt-2 relative z-10">
          <div className="relative z-0 h-[540px] sm:h-[580px] rounded-[28px] overflow-hidden shadow-[0_12px_32px_rgba(24,22,20,0.08)] bg-[#EEEDE9]">
            <RealMapView
              candidates={filteredCandidates}
              selectedId={activeMapCandidate?.profile.id || null}
              onSelectPin={(id) => {
                setSelectedMapId(id);
                setShowMapSheet(true);
              }}
            />

            {showMapSheet && filteredCandidates.length > 0 && (
              <div className="absolute inset-x-0 bottom-0 bg-white rounded-t-[28px] shadow-[0_-10px_30px_rgba(24,22,20,0.12)] max-h-[45%] flex flex-col z-[450] animate-fade-in">
                <div className="px-4 pt-3 pb-2 flex items-center justify-between border-b border-[#F1EFEA]">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#646561]">
                    Recommended {tab === 'roommate' ? 'Roommates' : 'Rooms'} ({filteredCandidates.length})
                  </span>
                  <button
                    type="button"
                    aria-label="Close recommended map list"
                    onClick={() => setShowMapSheet(false)}
                    className="p-1 rounded-lg text-[#8E8F8B] hover:text-[#181614] hover:bg-[#F5F4F2]"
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
                        className={`flex items-center gap-3 p-2.5 rounded-[18px] cursor-pointer transition-all ${
                          activeMapCandidate?.profile.id === candidate.profile.id
                            ? 'bg-[#FDF1E4]/75 ring-1 ring-[#FAA75B]'
                            : 'bg-[#FAFAFB] hover:bg-white hover:shadow-sm'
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
                            <h4 className="text-xs font-bold text-[#181614] truncate">
                              {isHasPlace
                                ? candidate.profile.roomInfo?.title ||
                                  `Private room in ${candidate.profile.roomInfo?.locality.split(',')[0]}`
                                : `${candidate.profile.displayName}, ${candidate.profile.age}`}
                            </h4>
                            <button
                              type="button"
                              aria-label={isSaved ? 'Remove from saved' : 'Save pick'}
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleSave(candidate.profile.id);
                              }}
                              className="text-[#8E8F8B] hover:text-[#FAA75B] shrink-0"
                            >
                              <Heart
                                className={`w-4 h-4 ${isSaved ? 'fill-[#FAA75B] text-[#FAA75B]' : ''}`}
                              />
                            </button>
                          </div>
                          <p className="text-[11px] text-[#646561] flex items-center gap-1 mt-0.5 truncate">
                            <MapPin className="w-3 h-3 text-[#FAA75B] shrink-0" />
                            <span>
                              {isHasPlace
                                ? candidate.profile.roomInfo?.locality
                                : `${candidate.profile.city} • ${candidate.profile.occupation}`}
                            </span>
                          </p>
                          <div className="flex items-center justify-between mt-1">
                            <span className="text-xs font-extrabold text-[#DD6F2E]">
                              {isHasPlace ? 'Rent: ' : 'Budget: '}₹{price.toLocaleString()}
                              <span className="text-[10px] font-normal text-[#8E8F8B]"> /month</span>
                            </span>
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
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
                className="absolute top-3 left-14 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md text-[#181614] text-xs font-bold shadow-[0_6px_18px_rgba(24,22,20,0.12)] z-[450] hover:bg-white transition"
              >
                Show {filteredCandidates.length} results
              </button>
            )}
          </div>
        </div>
      ) : (
        /* ── LIST FEED MODE ── */
        <div className="px-4 sm:px-6 mt-3 space-y-4 relative z-10">
          {/* Section Label + Smart Match Sort Selector */}
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#646561]">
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
                id="discover-sort"
                name="sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'smart' | 'budget-asc' | 'availability')}
                className="text-[11px] font-bold text-[#181614] bg-white border border-[#EAE8E3] rounded-xl pl-3 pr-7 py-1.5 outline-none shadow-2xs cursor-pointer"
                aria-label="Sort results"
              >
                <option value="smart">Smart Match</option>
                <option value="budget-asc">Lowest Rent</option>
                <option value="availability">Move-in Match</option>
              </select>
            ) : (
              <span className="text-[11px] font-semibold text-[#8E8F8B]">
                {filteredEvents.length} events
              </span>
            )}
          </div>

          {liveLoading && !currentUser.isDemo && (
            <CardSkeleton count={2} />
          )}

          {liveError && !currentUser.isDemo && (
            <div className="p-4 rounded-2xl bg-rose-50 text-rose-900 flex items-center justify-between gap-3 text-xs">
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
            <div className="text-center py-10 px-6 bg-white rounded-[24px] shadow-[0_10px_28px_rgba(24,22,20,0.05)] space-y-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#FDF1E4] text-[#F2923E] flex items-center justify-center mx-auto">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-[#181614] font-bold text-base">Your Verified Profile is Live</h3>
                <p className="text-[#646561] text-xs mt-1 max-w-sm mx-auto leading-relaxed">
                  No matching registered members found for your active filters in {currentUser.city || 'your city'} yet.
                </p>
              </div>
              <div className="p-3 bg-[#FAFAFB] rounded-xl max-w-sm mx-auto text-left text-[11px] text-[#646561] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Post a listing via the + button or explore Demo Mode to test smart matching.</span>
              </div>
              {onToggleDemoMode && (
                <button
                  onClick={onToggleDemoMode}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FAA75B] hover:bg-[#F2923E] text-white text-xs font-bold shadow-[0_6px_16px_rgba(250,167,91,0.3)] transition active:scale-95"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Explore Demo Listings</span>
                </button>
              )}
            </div>
          )}

          {currentUser.isDemo && tab !== 'events' && filteredCandidates.length === 0 && (
            <EmptyState
              icon={<Users className="w-6 h-6" />}
              title="No matches found"
              description="Try clearing some filters or adjusting your monthly budget range."
              actionLabel={activeFilterChips.length > 0 ? 'Clear all filters' : undefined}
              onAction={activeFilterChips.length > 0 ? clearAllFilters : undefined}
            />
          )}

          {/* ── ROOM & ROOMMATE FEED CARDS (1-col mobile app, 2-3 col desktop website) ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
                  className="bg-white rounded-[26px] shadow-[0_10px_28px_rgba(24,22,20,0.06)] hover:shadow-[0_16px_36px_rgba(24,22,20,0.1)] overflow-hidden cursor-pointer transition-all duration-200 group flex flex-col justify-between"
                >
                  <div className="relative h-56 sm:h-60 bg-[#F5F4F2] overflow-hidden">
                    {cardPhoto ? (
                      <img
                        src={cardPhoto}
                        alt={cardTitle}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#FAA75B] to-[#F2923E] flex items-center justify-center text-white text-4xl font-extrabold">
                        {profile.displayName.charAt(0).toUpperCase()}
                      </div>
                    )}

                    {/* Bottom Dark Gradient Scrim for Crisp Headline Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#181614]/85 via-[#181614]/20 to-transparent" />

                    <div className="absolute top-3.5 left-3.5 flex flex-wrap items-center gap-1.5 pr-12">
                      <span className="px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-md text-[11px] font-bold text-[#181614] shadow-sm flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            vibeMatch.dealbreakerConflicts.length > 0
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                          }`}
                        />
                        {vibeMatch.overallScore}% Match
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-[#363E47]/80 backdrop-blur-md text-[10px] font-semibold text-white">
                        {isHasPlace
                          ? `${profile.roomInfo?.roomType === 'shared' ? 'Shared' : 'Private'} Room`
                          : 'Roommate'}
                      </span>
                      {isVerified && (
                        <span className="px-2 py-1 rounded-full bg-emerald-600/95 backdrop-blur-md text-[10px] font-bold text-white flex items-center gap-1">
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
                      className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-white/90 backdrop-blur-md flex items-center justify-center shadow-md hover:scale-105 active:scale-95 transition-all"
                    >
                      <Heart
                        className={`w-[18px] h-[18px] transition-colors ${
                          isSaved ? 'fill-[#FAA75B] text-[#FAA75B]' : 'text-[#181614]'
                        }`}
                      />
                    </button>

                    {/* Title & Location cleanly overlaid on scrim */}
                    <div className="absolute bottom-3.5 left-4 right-4 text-white">
                      <h3 className="text-[16px] sm:text-lg font-extrabold leading-snug line-clamp-1">
                        {cardTitle}
                      </h3>
                      <p className="text-xs text-white/90 flex items-center gap-1 mt-0.5 truncate">
                        <MapPin className="w-3.5 h-3.5 text-[#FAA75B] shrink-0" />
                        <span className="truncate">{cardLocation}</span>
                      </p>
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between">
                    {/* Smart Match Reason / Dealbreaker Pill */}
                    {vibeMatch.dealbreakerConflicts.length > 0 ? (
                      <p className="text-[11px] text-amber-800 bg-amber-50 rounded-xl px-2.5 py-1.5 flex items-center gap-1.5 truncate">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                        <span className="truncate">{vibeMatch.dealbreakerConflicts[0]}</span>
                      </p>
                    ) : (
                      <p className="text-[11px] text-[#9A471A] bg-[#FDF1E4]/80 rounded-xl px-2.5 py-1.5 truncate font-medium">
                        Why it fits: {vibeMatch.recommendationReasons.slice(0, 2).join(' • ')}
                      </p>
                    )}

                    <div className="mt-3 pt-2.5 border-t border-[#F1EFEA] flex items-center justify-between gap-2">
                      <div>
                        {showBudget || isHasPlace ? (
                          <>
                            <span className="text-xs text-[#646561] font-medium">
                              {isHasPlace ? 'Rent: ' : 'Budget: '}
                            </span>
                            <span className="text-sm font-extrabold text-[#DD6F2E]">
                              ₹{price.toLocaleString()}
                            </span>
                            <span className="text-[11px] text-[#8E8F8B]"> /month</span>
                          </>
                        ) : (
                          <span className="text-xs text-[#8E8F8B]">Budget private</span>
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
                            className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition ${
                              compareIds.includes(profile.id)
                                ? 'bg-[#363E47] text-white'
                                : 'bg-[#F5F4F2] text-[#646561] hover:bg-[#EAE8E3]'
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
                          <span className="text-[11px] font-semibold text-[#181614]">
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
                  className="bg-white rounded-[26px] shadow-[0_10px_28px_rgba(24,22,20,0.06)] hover:shadow-[0_16px_36px_rgba(24,22,20,0.1)] overflow-hidden cursor-pointer transition-all duration-200 group flex flex-col justify-between"
                >
                  <div className="relative h-52 bg-[#F5F4F2] overflow-hidden">
                    <img
                      src={event.photoUrl}
                      alt={event.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#181614]/85 via-[#181614]/20 to-transparent" />
                    <div className="absolute top-3.5 left-3.5 flex items-center gap-1.5">
                      <span className="px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-md text-[11px] font-bold text-[#DD6F2E] shadow-sm">
                        {event.category}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-[#363E47]/80 backdrop-blur-md text-[10px] font-semibold text-white flex items-center gap-1">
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
                      className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-white/90 backdrop-blur-md flex items-center justify-center shadow-md hover:scale-105 active:scale-95 transition-all"
                    >
                      <Heart
                        className={`w-[18px] h-[18px] ${
                          isSaved ? 'fill-[#FAA75B] text-[#FAA75B]' : 'text-[#181614]'
                        }`}
                      />
                    </button>

                    <div className="absolute bottom-3.5 left-4 right-4 text-white">
                      <h3 className="text-[16px] sm:text-lg font-extrabold leading-snug line-clamp-1">
                        {event.title}
                      </h3>
                      <p className="text-xs text-white/90 flex items-center gap-1 mt-0.5 truncate">
                        <MapPin className="w-3.5 h-3.5 text-[#FAA75B] shrink-0" />
                        <span className="truncate">{event.locality}</span>
                      </p>
                    </div>
                  </div>

                  <div className="p-4">
                    <p className="text-xs text-[#646561] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#8E8F8B] shrink-0" />
                      <span>
                        {event.dateLabel}, {event.timeLabel}
                      </span>
                    </p>
                    <div className="mt-3 pt-2.5 border-t border-[#F1EFEA] flex items-center justify-between">
                      <div>
                        <span className="text-xs text-[#646561] font-medium">Price: </span>
                        <span className="text-sm font-extrabold text-[#DD6F2E]">
                          {event.price === 0 ? 'Free' : `₹${event.price}`}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-[#181614] group-hover:text-[#F2923E]">
                        View event →
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── ADVANCED FILTER DRAWER / MOBILE SHEET (Root z-[120] above sticky header/bottom nav) ── */}
      {showFilters && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Advanced Filters"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowFilters(false);
          }}
          className="fixed inset-0 z-[120] bg-[#181614]/50 backdrop-blur-xs flex items-end sm:items-stretch sm:justify-end animate-fade-in"
        >
          <div className="w-full sm:max-w-md bg-white rounded-t-[28px] sm:rounded-l-[28px] sm:rounded-tr-none shadow-2xl max-h-[92vh] sm:max-h-full flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-[#F1EFEA] flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-base font-extrabold text-[#181614]">Filter Rooms &amp; Roommates</h2>
                <p className="text-[11px] text-[#646561]">
                  {filteredCandidates.length} matching result{filteredCandidates.length === 1 ? '' : 's'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFilters(false)}
                aria-label="Close filters"
                className="w-8 h-8 rounded-full bg-[#F5F4F2] hover:bg-[#EAE8E3] text-[#181614] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              {/* City */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[11px] font-bold text-[#8E8F8B] uppercase tracking-wider">City</p>
                  {activeFilterChips.length > 0 && (
                    <button
                      onClick={clearAllFilters}
                      className="text-[11px] font-semibold text-[#DD6F2E] hover:underline"
                    >
                      Clear all filters
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => setCityFilter('all')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      cityFilter === 'all'
                        ? 'bg-[#FAA75B] text-[#181614] shadow-[0_4px_12px_rgba(250,167,91,0.3)]'
                        : 'bg-[#F5F4F2] text-[#646561] hover:bg-[#EAE8E3]'
                    }`}
                  >
                    All Cities
                  </button>
                  {cities.map((city) => (
                    <button
                      key={city}
                      onClick={() => setCityFilter(city)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                        cityFilter === city
                          ? 'bg-[#FAA75B] text-[#181614] shadow-[0_4px_12px_rgba(250,167,91,0.3)]'
                          : 'bg-[#F5F4F2] text-[#646561] hover:bg-[#EAE8E3]'
                      }`}
                    >
                      {city}
                    </button>
                  ))}
                </div>
              </div>

              {/* Max Budget */}
              <div className="pt-2 border-t border-[#F1EFEA]">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-bold text-[#8E8F8B] uppercase tracking-wider text-[11px]">
                    Max Monthly Rent / Budget
                  </span>
                  <span className="font-bold text-[#DD6F2E]">
                    {maxBudgetFilter >= 25000 ? 'Any' : `Up to ₹${maxBudgetFilter.toLocaleString()}`}
                  </span>
                </div>
                <input
                  type="range"
                  min={5000}
                  max={25000}
                  step={1000}
                  value={maxBudgetFilter}
                  aria-label="Maximum monthly rent or budget"
                  onChange={(e) => setMaxBudgetFilter(Number(e.target.value))}
                  className="w-full accent-[#FAA75B]"
                />
              </div>

              {/* Room Specs: Furnishing, Room Type, Bathroom */}
              <div className="pt-2 border-t border-[#F1EFEA] grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="filter-furnishing" className="text-[10px] font-bold uppercase text-[#8E8F8B] block mb-1">
                    Furnishing
                  </label>
                  <select
                    id="filter-furnishing"
                    value={furnishingFilter}
                    onChange={(e) => setFurnishingFilter(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-[#EAE8E3] text-xs bg-white outline-none focus:border-[#FAA75B]"
                  >
                    <option value="all">Any furnishing</option>
                    <option value="fully-furnished">Fully Furnished</option>
                    <option value="semi-furnished">Semi Furnished</option>
                    <option value="unfurnished">Unfurnished</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="filter-room-type" className="text-[10px] font-bold uppercase text-[#8E8F8B] block mb-1">
                    Room Type
                  </label>
                  <select
                    id="filter-room-type"
                    value={roomTypeFilter}
                    onChange={(e) => setRoomTypeFilter(e.target.value as 'all' | 'private' | 'shared')}
                    className="w-full px-2.5 py-2 rounded-xl border border-[#EAE8E3] text-xs bg-white outline-none focus:border-[#FAA75B]"
                  >
                    <option value="all">Private or Shared</option>
                    <option value="private">Private Room</option>
                    <option value="shared">Shared Room</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="filter-bathroom" className="text-[10px] font-bold uppercase text-[#8E8F8B] block mb-1">
                    Bathroom
                  </label>
                  <select
                    id="filter-bathroom"
                    value={bathroomFilter}
                    onChange={(e) =>
                      setBathroomFilter(e.target.value as 'all' | 'attached' | 'shared')
                    }
                    className="w-full px-2.5 py-2 rounded-xl border border-[#EAE8E3] text-xs bg-white outline-none focus:border-[#FAA75B]"
                  >
                    <option value="all">Any Bathroom</option>
                    <option value="attached">Attached</option>
                    <option value="shared">Shared</option>
                  </select>
                </div>
              </div>

              {/* Amenities */}
              <div className="pt-2 border-t border-[#F1EFEA]">
                <p className="text-[10px] font-bold uppercase text-[#8E8F8B] mb-1.5">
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
                            ? 'bg-[#FDF1E4] border-[#FAA75B] text-[#9A471A]'
                            : 'bg-[#FAFAFB] border-[#EAE8E3] text-[#646561]'
                        }`}
                      >
                        {am}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Move-in Date, Gender & Dealbreakers */}
              <div className="pt-2 border-t border-[#F1EFEA] grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="filter-movein" className="text-[10px] font-bold uppercase text-[#8E8F8B] block mb-1">
                    Move-in By
                  </label>
                  <input
                    id="filter-movein"
                    type="date"
                    value={moveInFilter}
                    onChange={(e) => setMoveInFilter(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-xl border border-[#EAE8E3] text-xs outline-none focus:border-[#FAA75B]"
                  />
                </div>
                <div>
                  <label htmlFor="filter-gender" className="text-[10px] font-bold uppercase text-[#8E8F8B] block mb-1">
                    Gender Preference
                  </label>
                  <select
                    id="filter-gender"
                    value={genderFilter}
                    onChange={(e) => setGenderFilter(e.target.value as 'any' | 'male' | 'female')}
                    className="w-full px-2.5 py-1.5 rounded-xl border border-[#EAE8E3] text-xs bg-white outline-none focus:border-[#FAA75B]"
                  >
                    <option value="any">Any</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 border-t border-[#F1EFEA] flex items-center justify-between">
                <span className="text-xs font-semibold text-[#181614]">
                  Hide profiles with dealbreaker conflicts
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={hideDealbreakers}
                  aria-label="Hide profiles with dealbreaker conflicts"
                  onClick={() => setHideDealbreakers((v) => !v)}
                  className={`w-10 h-5 rounded-full transition-colors relative ${
                    hideDealbreakers ? 'bg-[#FAA75B]' : 'bg-[#E5E3DD]'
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

            <div className="px-5 py-4 border-t border-[#F1EFEA] bg-white flex items-center gap-2.5 shrink-0 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={clearAllFilters}
                className="px-4 py-2.5 rounded-xl border border-[#EAE8E3] text-xs font-bold text-[#181614] hover:bg-[#F5F4F2]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setShowFilters(false)}
                className="flex-1 py-2.5 rounded-xl bg-[#FAA75B] hover:bg-[#F2923E] text-[#181614] text-xs font-bold shadow-[0_6px_16px_rgba(250,167,91,0.3)]"
              >
                Show {filteredCandidates.length} result{filteredCandidates.length === 1 ? '' : 's'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
