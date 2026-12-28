import { useState, useMemo, useEffect, lazy, Suspense } from 'react';
import {
  MapPin,
  Users,
  Heart,
  Map as MapIcon,
  List,
  Columns2,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  X,
  Clock,
  Users2,
  Flame,
  Scale,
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
import { SwipeDeck } from '@/components/discovery/SwipeDeck';
import { DailySuggestionsStrip } from '@/components/discovery/DailySuggestionsStrip';

const RealMapView = lazy(() =>
  import('@/components/map/RealMapView').then((m) => ({ default: m.RealMapView }))
);
import { ListingCard } from '@/components/discovery/ListingCard';
import { HomeHeroSearch, type SearchPanelMode } from '@/components/home/HomeHeroSearch';
import { HomeCategoryStrip, type HomeCategoryId } from '@/components/home/HomeCategoryStrip';
import { HomeCuratedSections } from '@/components/home/HomeCuratedSections';
import { CityLandmarkIcon } from '@/components/modals/CityLandmarkIcon';
import { POPULAR_CITIES } from '@/utils/popularCities';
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
  onOpenCreatePost?: () => void;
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
  onResetDemoData?: () => void;
  hasRealSession?: boolean;
  onNavigateAuth?: (page: 'welcome' | 'register' | 'login') => void;
  onOpenProfile?: () => void;
  onOpenMyHome?: () => void;
  selectedCity?: string;
  onSelectCity?: (city: string) => void;
  onOpenCityPicker?: () => void;
  activeTab?: 'all' | 'room' | 'roommate' | 'events';
  onTabChange?: (tab: 'all' | 'room' | 'roommate' | 'events') => void;
  activeViewMode?: 'list' | 'swipe' | 'map';
  onViewModeChange?: (mode: 'list' | 'swipe' | 'map') => void;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
}

const DEFAULT_ROOM_IMG =
  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=900&auto=format&fit=crop&q=80';

const ROOM_AMENITY_FILTERS = ['Wi-Fi', 'AC', 'Parking', 'Kitchen', 'Washing Machine'];

export function DiscoverPage({
  currentUser,
  savedIds,
  blockedIds = [],
  rsvpEventIds = [],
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
  onRetrySync,
  onOpenCommunity,
  onOpenCreatePost,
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
  onResetDemoData,
  hasRealSession = false,
  onNavigateAuth,
  selectedCity,
  onSelectCity,
  onOpenCityPicker,
  activeTab,
  onTabChange,
  activeViewMode,
  onViewModeChange,
  searchQuery,
  onSearchChange,
}: Props) {
  const [localSearch, setLocalSearch] = useState('');
  const [localTab, setLocalTab] = useState<'all' | 'room' | 'roommate' | 'events'>('all');
  const [localViewMode, setLocalViewMode] = useState<'list' | 'swipe' | 'map'>('list');
  const search = searchQuery ?? localSearch;
  const setSearch = onSearchChange ?? setLocalSearch;
  const [debouncedSearch, setDebouncedSearch] = useState(search);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 220);
    return () => clearTimeout(timer);
  }, [search]);
  const tab = activeTab ?? localTab;
  const setTab = onTabChange ?? setLocalTab;
  const viewMode = activeViewMode ?? localViewMode;
  const setViewMode = onViewModeChange ?? setLocalViewMode;
  const [showFilters, setShowFilters] = useState(false);
  const [homeCategory, setHomeCategory] = useState<HomeCategoryId>('all');

  useModalA11y(showFilters, () => setShowFilters(false));

  // Advanced Filters (Features 25, 30, 34)
  const [localCityFilter, setLocalCityFilter] = useState('all');
  const cityFilter = selectedCity ?? localCityFilter;
  const setCityFilter = onSelectCity ?? setLocalCityFilter;
  const [maxBudgetFilter, setMaxBudgetFilter] = useState<number>(25000);
  const [furnishingFilter, setFurnishingFilter] = useState<
    'all' | 'fully-furnished' | 'semi-furnished' | 'unfurnished'
  >('all');
  const [roomTypeFilter, setRoomTypeFilter] = useState<'all' | 'private' | 'shared'>('all');
  const [bathroomFilter, setBathroomFilter] = useState<'all' | 'attached' | 'shared'>('all');
  const [amenityFilters, setAmenityFilters] = useState<string[]>([]);
  const [genderFilter, setGenderFilter] = useState<'any' | 'male' | 'female'>('any');
  const [moveInFilter, setMoveInFilter] = useState<string>('');
  const [hideDealbreakers, setHideDealbreakers] = useState<boolean>(false);
  const [petFriendlyFilter, setPetFriendlyFilter] = useState<boolean>(false);
  const [nonSmokingFilter, setNonSmokingFilter] = useState<boolean>(false);
  const [verifiedOnlyFilter, setVerifiedOnlyFilter] = useState<boolean>(false);
  const [splitMap, setSplitMap] = useState<boolean>(false);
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

    if (petFriendlyFilter) {
      list = list.filter((c) => c.profile.pets);
    }

    if (nonSmokingFilter) {
      list = list.filter((c) => !c.profile.smoking);
    }

    if (verifiedOnlyFilter) {
      list = list.filter(
        (c) =>
          c.profile.verificationStatus === 'approved' ||
          c.profile.roomInfo?.verificationStatus === 'approved'
      );
    }

    if (homeCategory !== 'all') {
      list = list.filter((c) => {
        const price = c.profile.roomInfo?.rentPerPerson ?? c.profile.budget;
        switch (homeCategory) {
          case 'popular-homes':
            return c.profile.intent === 'has-place';
          case 'private-rooms':
            return c.profile.roomInfo?.roomType === 'private';
          case 'shared-rooms':
            return c.profile.roomInfo?.roomType === 'shared';
          case 'student-living':
            return c.profile.workStyle === 'student';
          case 'working-professionals':
            return (
              c.profile.workStyle === 'working-professional' ||
              c.profile.workStyle === 'hybrid'
            );
          case 'pet-friendly':
            return c.profile.pets;
          case 'furnished':
            return c.profile.roomInfo?.furnishing === 'fully-furnished';
          case 'budget-friendly':
            return price <= 10000;
          case 'premium-living':
            return price >= 15000;
          case 'community-living':
            return (
              c.profile.socialStyle === 'social-butterfly' ||
              c.profile.socialStyle === 'balanced'
            );
          default:
            return true;
        }
      });
    }

    if (debouncedSearch.trim()) {
      const q = debouncedSearch.toLowerCase();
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
    petFriendlyFilter,
    nonSmokingFilter,
    verifiedOnlyFilter,
    homeCategory,
    debouncedSearch,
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
    if (debouncedSearch.trim()) {
      const q = debouncedSearch.toLowerCase();
      list = list.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.city.toLowerCase().includes(q) ||
          e.locality.toLowerCase().includes(q) ||
          e.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    return list;
  }, [activeEventsList, tab, cityFilter, debouncedSearch]);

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
    if (petFriendlyFilter) {
      chips.push({
        key: 'pets',
        label: 'Pet friendly',
        clear: () => setPetFriendlyFilter(false),
      });
    }
    if (nonSmokingFilter) {
      chips.push({
        key: 'smoking',
        label: 'Non-smoking',
        clear: () => setNonSmokingFilter(false),
      });
    }
    if (verifiedOnlyFilter) {
      chips.push({
        key: 'verified',
        label: 'Verified only',
        clear: () => setVerifiedOnlyFilter(false),
      });
    }
    if (homeCategory !== 'all') {
      chips.push({
        key: 'homeCategory',
        label: homeCategory.replace('-', ' '),
        clear: () => setHomeCategory('all'),
      });
    }
    return chips;
  }, [
    cityFilter,
    setCityFilter,
    maxBudgetFilter,
    furnishingFilter,
    roomTypeFilter,
    bathroomFilter,
    genderFilter,
    moveInFilter,
    amenityFilters,
    hideDealbreakers,
    petFriendlyFilter,
    nonSmokingFilter,
    verifiedOnlyFilter,
    homeCategory,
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
    setPetFriendlyFilter(false);
    setNonSmokingFilter(false);
    setVerifiedOnlyFilter(false);
    setHomeCategory('all');
  };

  const activeMapCandidate = useMemo(() => {
    if (!selectedMapId) return filteredCandidates[0] || null;
    return (
      filteredCandidates.find((c) => c.profile.id === selectedMapId) ||
      filteredCandidates[0] ||
      null
    );
  }, [selectedMapId, filteredCandidates]);

  const handleHeroSearchSubmit = (mode: SearchPanelMode) => {
    if (mode === 'home') {
      setTab('room');
      setViewMode('list');
    } else if (mode === 'roommate') {
      setTab('roommate');
      setViewMode('list');
    } else if (mode === 'together') {
      setTab('all');
      setViewMode('list');
      setHomeCategory('community-living');
    }
    const el = document.getElementById('discover-results-section');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-36 md:pb-24 text-[#222222] relative overflow-x-clip">
      {/* ── PHASE 3 HERO & 3-MODE SEARCH PANEL ── */}
      <HomeHeroSearch
        currentUser={currentUser}
        cityFilter={cityFilter}
        search={search}
        maxBudgetFilter={maxBudgetFilter}
        roomTypeFilter={roomTypeFilter}
        furnishingFilter={furnishingFilter}
        moveInFilter={moveInFilter}
        hideDealbreakers={hideDealbreakers}
        activeFilterCount={activeFilterChips.length}
        hasRealSession={hasRealSession}
        onSearchChange={setSearch}
        onMaxBudgetChange={setMaxBudgetFilter}
        onRoomTypeChange={setRoomTypeFilter}
        onFurnishingChange={setFurnishingFilter}
        onMoveInChange={setMoveInFilter}
        onHideDealbreakersChange={setHideDealbreakers}
        onOpenCityPicker={onOpenCityPicker}
        onOpenFilters={() => setShowFilters(true)}
        onSubmitSearch={handleHeroSearchSubmit}
        onOpenAIAssistant={onOpenAIAssistant}
        onToggleDemoMode={onToggleDemoMode}
        onResetDemoData={onResetDemoData}
        onNavigateAuth={onNavigateAuth}
      />

      {/* ── BOOKMYSHOW-INSPIRED CATEGORY NAVIGATION ── */}
      <HomeCategoryStrip
        activeCategory={homeCategory}
        onSelectCategory={(cat) => {
          setHomeCategory(cat);
          setViewMode('list');
          if (tab === 'events') setTab('all');
        }}
      />

      {/* ── MAIN CONTENT CONTAINER ── */}
      <div id="discover-results-section" className="max-w-6xl mx-auto px-3 sm:px-6 pt-5">
        {/* BookMyShow-style Popular Cities Quick Strip */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-[0_2px_14px_rgba(15,23,42,0.04)] border border-[#EBEBEB] mb-4">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-sm sm:text-base font-extrabold text-[#222222]">
              Popular Cities
            </h2>
            <button
              type="button"
              onClick={() => onOpenCityPicker?.()}
              className="text-xs font-bold text-[#FF385C] hover:underline"
            >
              View All Cities →
            </button>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-11 gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setCityFilter('all')}
              className={`flex flex-col items-center justify-center gap-1.5 p-2 rounded-xl border transition group ${
                cityFilter === 'all'
                  ? 'border-[#38BDF8] bg-[#E0F2FE]/70'
                  : 'border-transparent hover:border-[#EBEBEB] hover:bg-[#F8FAFC]'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
                  cityFilter === 'all'
                    ? 'bg-[#FF385C] text-white'
                    : 'bg-[#F8FAFC] text-[#3F3F3F] group-hover:text-[#FF385C]'
                }`}
              >
                <Sparkles className="w-4 h-4" />
              </div>
              <span
                className={`text-[11px] text-center leading-tight ${
                  cityFilter === 'all'
                    ? 'font-bold text-[#0369A1]'
                    : 'font-medium text-[#3F3F3F] group-hover:text-[#FF385C]'
                }`}
              >
                All Cities
              </span>
            </button>

            {POPULAR_CITIES.map((city) => {
              const isSelected =
                cityFilter.toLowerCase() === city.matchValue.toLowerCase() ||
                cityFilter.toLowerCase() === city.name.toLowerCase();
              return (
                <button
                  key={city.name}
                  type="button"
                  onClick={() => setCityFilter(isSelected ? 'all' : city.matchValue)}
                  className={`flex flex-col items-center justify-center gap-1.5 p-2 rounded-xl border transition group ${
                    isSelected
                      ? 'border-[#38BDF8] bg-[#E0F2FE]/70'
                      : 'border-transparent hover:border-[#EBEBEB] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <CityLandmarkIcon city={city.name} active={isSelected} />
                  <span
                    className={`text-[11px] text-center leading-tight truncate max-w-full ${
                      isSelected
                        ? 'font-bold text-[#0369A1]'
                        : 'font-medium text-[#3F3F3F] group-hover:text-[#FF385C]'
                    }`}
                  >
                    {city.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Natural Language Search Interpretation Confirmation (Feature 56) */}
        {parsedNl.interpretedSummary.length > 0 && (
          <div className="mb-3 p-3 rounded-xl bg-[#EBF5FF] border border-[#BFDBFE] text-xs flex items-center justify-between gap-2 animate-fade-in">
            <div className="min-w-0">
              <span className="font-bold text-[#065AF3]">Interpreted filters: </span>
              <span className="text-[#111827]">{parsedNl.interpretedSummary.join(' • ')}</span>
            </div>
            <button
              type="button"
              onClick={applyInterpretedNlFilters}
              className="px-3 py-1.5 rounded-lg bg-[#008CFF] hover:bg-[#065AF3] text-white text-[11px] font-bold shrink-0"
            >
              Apply Filters
            </button>
          </div>
        )}

        {/* Active Filter Chips */}
        {activeFilterChips.length > 0 && (
          <div className="mb-3 flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {activeFilterChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.clear}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#E0F2FE] border border-[#38BDF8]/60 text-[#0369A1] text-[11px] font-bold shrink-0 capitalize hover:bg-[#BAE6FD] transition"
              >
                <span>{chip.label}</span>
                <X className="w-3 h-3" />
              </button>
            ))}
            <button
              type="button"
              onClick={clearAllFilters}
              className="px-2.5 py-1 text-[11px] font-bold text-[#FF385C] hover:underline shrink-0"
            >
              Clear all
            </button>
          </div>
        )}

        {/* ── DISCOVERY RESULTS HEADER BAR ── */}
        <div className="bg-white rounded-2xl px-4 sm:px-6 pt-4 pb-3.5 border border-[#E2E8F0] shadow-[0_2px_12px_rgba(15,23,42,0.04)] flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-base sm:text-xl font-extrabold text-[#222222]">
                {tab === 'events'
                  ? 'Coliving Events'
                  : cityFilter === 'all'
                  ? 'Discover Across India'
                  : `Discover in ${cityFilter}`}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-[#FFF1F3] text-[#E00B41] text-xs font-bold">
                {tab === 'events' ? `${filteredEvents.length} events` : `${filteredCandidates.length} results`}
              </span>
            </div>
            <div className="flex items-center gap-3 sm:gap-5 overflow-x-auto scrollbar-none">
              {[
                { key: 'all' as const, label: 'All' },
                { key: 'room' as const, label: 'Homes' },
                { key: 'roommate' as const, label: 'Roommates' },
                { key: 'events' as const, label: 'Events' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={`py-1 text-xs sm:text-sm font-bold border-b-2 transition whitespace-nowrap ${
                    tab === t.key
                      ? 'border-[#FF385C] text-[#FF385C]'
                      : 'border-transparent text-[#6A6A6A] hover:text-[#222222]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {tab !== 'events' && (
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-0.5 gap-0.5">
                {[
                  { id: 'list' as const, label: 'Grid', Icon: List },
                  { id: 'split' as const, label: 'Split', Icon: Columns2 },
                  { id: 'swipe' as const, label: 'Swipe', Icon: Flame },
                  { id: 'map' as const, label: 'Map', Icon: MapIcon },
                ].map(({ id, label, Icon }) => {
                  const isActive =
                    id === 'split'
                      ? viewMode === 'list' && splitMap
                      : id === 'list'
                      ? viewMode === 'list' && !splitMap
                      : viewMode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        if (id === 'split') {
                          setViewMode('list');
                          setSplitMap(true);
                        } else if (id === 'list') {
                          setViewMode('list');
                          setSplitMap(false);
                        } else {
                          setSplitMap(false);
                          setViewMode(id);
                        }
                      }}
                      className={`${
                        id === 'split' ? 'hidden lg:inline-flex' : 'inline-flex'
                      } items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition ${
                        isActive
                          ? 'bg-[#FF385C] text-white shadow-xs'
                          : 'text-[#6A6A6A] hover:text-[#222222]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              {compareIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => onOpenCompareModal?.()}
                  disabled={compareIds.length < 2}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap transition ${
                    compareIds.length >= 2
                      ? 'bg-[#008CFF] text-white hover:bg-[#065AF3]'
                      : 'bg-[#F3F4F6] text-[#6B7280]'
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
            <Suspense fallback={<div className="w-full h-full bg-[#F8FAFC] animate-pulse" />}>
              <RealMapView
                candidates={filteredCandidates}
                selectedId={activeMapCandidate?.profile.id || null}
                onSelectPin={(id) => {
                  setSelectedMapId(id);
                  setShowMapSheet(true);
                }}
              />
            </Suspense>

            {showMapSheet && filteredCandidates.length > 0 && (
              <div className="absolute inset-x-0 bottom-0 bg-white rounded-t-[28px] shadow-[0_-10px_30px_rgba(24,22,20,0.12)] max-h-[45%] flex flex-col z-[450] animate-fade-in">
                <div className="px-4 pt-3 pb-2 flex items-center justify-between border-b border-[#EBEBEB]">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6A6A6A]">
                    Recommended {tab === 'roommate' ? 'Roommates' : 'Rooms'} ({filteredCandidates.length})
                  </span>
                  <button
                    type="button"
                    aria-label="Close recommended map list"
                    onClick={() => setShowMapSheet(false)}
                    className="p-1 rounded-lg text-[#6A6A6A] hover:text-[#222222] hover:bg-[#F7F7F7]"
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
                            ? 'bg-[#FFF1F3]/75 ring-1 ring-[#FF385C]'
                            : 'bg-[#F7F7F7] hover:bg-white hover:shadow-sm'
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
                            <h4 className="text-xs font-bold text-[#222222] truncate">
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
                              className="text-[#6A6A6A] hover:text-[#FF385C] shrink-0"
                            >
                              <Heart
                                className={`w-4 h-4 ${isSaved ? 'fill-[#FF385C] text-[#FF385C]' : ''}`}
                              />
                            </button>
                          </div>
                          <p className="text-[11px] text-[#6A6A6A] flex items-center gap-1 mt-0.5 truncate">
                            <MapPin className="w-3 h-3 text-[#FF385C] shrink-0" />
                            <span>
                              {isHasPlace
                                ? candidate.profile.roomInfo?.locality
                                : `${candidate.profile.city} • ${candidate.profile.occupation}`}
                            </span>
                          </p>
                          <div className="flex items-center justify-between mt-1">
                            <span className="text-xs font-extrabold text-[#FF385C]">
                              {isHasPlace ? 'Rent: ' : 'Budget: '}₹{price.toLocaleString()}
                              <span className="text-[10px] font-normal text-[#6A6A6A]"> /month</span>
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
                className="absolute top-3 left-14 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md text-[#222222] text-xs font-bold shadow-[0_6px_18px_rgba(24,22,20,0.12)] z-[450] hover:bg-white transition"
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
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#6A6A6A]">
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
                className="text-[11px] font-bold text-[#222222] bg-white border border-[#EBEBEB] rounded-xl pl-3 pr-7 py-1.5 outline-none shadow-2xs cursor-pointer"
                aria-label="Sort results"
              >
                <option value="smart">Smart Match</option>
                <option value="budget-asc">Lowest Rent</option>
                <option value="availability">Move-in Match</option>
              </select>
            ) : (
              <span className="text-[11px] font-semibold text-[#6A6A6A]">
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
              <div className="w-12 h-12 rounded-2xl bg-[#FFF1F3] text-[#E00B41] flex items-center justify-center mx-auto">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-[#222222] font-bold text-base">Your Verified Profile is Live</h3>
                <p className="text-[#6A6A6A] text-xs mt-1 max-w-sm mx-auto leading-relaxed">
                  No matching registered members found for your active filters in {currentUser.city || 'your city'} yet.
                </p>
              </div>
              <div className="p-3 bg-[#F7F7F7] rounded-xl max-w-sm mx-auto text-left text-[11px] text-[#6A6A6A] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Post a listing via the + button or explore Demo Mode to test smart matching.</span>
              </div>
              {onToggleDemoMode && (
                <button
                  onClick={onToggleDemoMode}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF385C] hover:bg-[#E00B41] text-white text-xs font-bold shadow-[0_6px_16px_rgba(250,167,91,0.3)] transition active:scale-95"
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

          {/* ── AIRBNB-STYLE PHOTO-LED LISTING GRID (+ OPTIONAL DESKTOP SPLIT MAP) ── */}
          <div className={splitMap && tab !== 'events' ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pt-2' : 'pt-2'}>
            <div
              className={
                splitMap && tab !== 'events'
                  ? 'lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5'
                  : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5'
              }
            >
              {filteredCandidates.map((candidate) => (
                <ListingCard
                  key={candidate.profile.id}
                  candidate={candidate}
                  isSaved={savedIds.includes(candidate.profile.id)}
                  isCompared={compareIds.includes(candidate.profile.id)}
                  onToggleSave={onToggleSave}
                  onToggleCompare={onToggleCompare}
                  onViewProfile={onViewProfile}
                />
              ))}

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
                  <div className="relative h-52 bg-[#F7F7F7] overflow-hidden">
                    <img
                      src={event.photoUrl}
                      alt={event.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#222222]/85 via-[#222222]/20 to-transparent" />
                    <div className="absolute top-3.5 left-3.5 flex items-center gap-1.5">
                      <span className="px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-md text-[11px] font-bold text-[#FF385C] shadow-sm">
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
                          isSaved ? 'fill-[#FF385C] text-[#FF385C]' : 'text-[#222222]'
                        }`}
                      />
                    </button>

                    <div className="absolute bottom-3.5 left-4 right-4 text-white">
                      <h3 className="text-[16px] sm:text-lg font-extrabold leading-snug line-clamp-1">
                        {event.title}
                      </h3>
                      <p className="text-xs text-white/90 flex items-center gap-1 mt-0.5 truncate">
                        <MapPin className="w-3.5 h-3.5 text-[#FF385C] shrink-0" />
                        <span className="truncate">{event.locality}</span>
                      </p>
                    </div>
                  </div>

                  <div className="p-4">
                    <p className="text-xs text-[#6A6A6A] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#6A6A6A] shrink-0" />
                      <span>
                        {event.dateLabel}, {event.timeLabel}
                      </span>
                    </p>
                    <div className="mt-3 pt-2.5 border-t border-[#EBEBEB] flex items-center justify-between">
                      <div>
                        <span className="text-xs text-[#6A6A6A] font-medium">Price: </span>
                        <span className="text-sm font-extrabold text-[#FF385C]">
                          {event.price === 0 ? 'Free' : `₹${event.price}`}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-[#222222] group-hover:text-[#E00B41]">
                        View event →
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
            </div>

            {splitMap && tab !== 'events' && (
              <div className="hidden lg:block lg:col-span-5 sticky top-28 h-[600px] rounded-2xl overflow-hidden border border-[#E2E8F0] shadow-[0_6px_24px_rgba(15,23,42,0.08)]">
                <Suspense fallback={<div className="w-full h-full bg-[#F8FAFC] animate-pulse" />}>
                  <RealMapView
                    candidates={filteredCandidates}
                    selectedId={activeMapCandidate?.profile.id || null}
                    onSelectPin={(id) => {
                      setSelectedMapId(id);
                      const match = filteredCandidates.find((c) => c.profile.id === id);
                      if (match) onViewProfile(match);
                    }}
                  />
                </Suspense>
              </div>
            )}
          </div>
        </div>
      )}

      {viewMode === 'list' && (
        <HomeCuratedSections
          allCandidates={activeCandidateList}
          selectedCity={cityFilter}
          savedIds={savedIds}
          onToggleSave={onToggleSave}
          onViewProfile={onViewProfile}
          onSelectCity={setCityFilter}
          onOpenCommunity={onOpenCommunity}
          onOpenCreatePost={onOpenCreatePost}
        />
      )}
        </div>

      {/* ── ADVANCED FILTER DRAWER / MOBILE SHEET (Root z-[120] above sticky header/bottom nav) ── */}
      {showFilters && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Advanced Filters"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowFilters(false);
          }}
          className="fixed inset-0 z-[120] bg-[#222222]/50 backdrop-blur-xs flex items-end sm:items-stretch sm:justify-end animate-fade-in"
        >
          <div className="w-full sm:max-w-md bg-white rounded-t-[28px] sm:rounded-l-[28px] sm:rounded-tr-none shadow-2xl max-h-[92vh] sm:max-h-full flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EBEBEB] flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-base font-extrabold text-[#222222]">Filter Rooms &amp; Roommates</h2>
                <p className="text-[11px] text-[#6A6A6A]">
                  {filteredCandidates.length} matching result{filteredCandidates.length === 1 ? '' : 's'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFilters(false)}
                aria-label="Close filters"
                className="w-8 h-8 rounded-full bg-[#F7F7F7] hover:bg-[#EBEBEB] text-[#222222] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              {/* City */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[11px] font-bold text-[#6A6A6A] uppercase tracking-wider">City</p>
                  {activeFilterChips.length > 0 && (
                    <button
                      onClick={clearAllFilters}
                      className="text-[11px] font-semibold text-[#FF385C] hover:underline"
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
                        ? 'bg-[#FF385C] text-white shadow-[0_4px_12px_rgba(250,167,91,0.3)]'
                        : 'bg-[#F7F7F7] text-[#6A6A6A] hover:bg-[#EBEBEB]'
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
                          ? 'bg-[#FF385C] text-white shadow-[0_4px_12px_rgba(250,167,91,0.3)]'
                          : 'bg-[#F7F7F7] text-[#6A6A6A] hover:bg-[#EBEBEB]'
                      }`}
                    >
                      {city}
                    </button>
                  ))}
                </div>
              </div>

              {/* Max Budget */}
              <div className="pt-2 border-t border-[#EBEBEB]">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-bold text-[#6A6A6A] uppercase tracking-wider text-[11px]">
                    Max Monthly Rent / Budget
                  </span>
                  <span className="font-bold text-[#FF385C]">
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
                  className="w-full accent-[#FF385C]"
                />
              </div>

              {/* Room Specs: Furnishing, Room Type, Bathroom */}
              <div className="pt-2 border-t border-[#EBEBEB] grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="filter-furnishing" className="text-[10px] font-bold uppercase text-[#6A6A6A] block mb-1">
                    Furnishing
                  </label>
                  <select
                    id="filter-furnishing"
                    value={furnishingFilter}
                    onChange={(e) =>
                      setFurnishingFilter(
                        e.target.value as
                          | 'all'
                          | 'fully-furnished'
                          | 'semi-furnished'
                          | 'unfurnished'
                      )
                    }
                    className="w-full px-2.5 py-2 rounded-xl border border-[#EBEBEB] text-xs bg-white outline-none focus:border-[#FF385C]"
                  >
                    <option value="all">Any furnishing</option>
                    <option value="fully-furnished">Fully Furnished</option>
                    <option value="semi-furnished">Semi Furnished</option>
                    <option value="unfurnished">Unfurnished</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="filter-room-type" className="text-[10px] font-bold uppercase text-[#6A6A6A] block mb-1">
                    Room Type
                  </label>
                  <select
                    id="filter-room-type"
                    value={roomTypeFilter}
                    onChange={(e) => setRoomTypeFilter(e.target.value as 'all' | 'private' | 'shared')}
                    className="w-full px-2.5 py-2 rounded-xl border border-[#EBEBEB] text-xs bg-white outline-none focus:border-[#FF385C]"
                  >
                    <option value="all">Private or Shared</option>
                    <option value="private">Private Room</option>
                    <option value="shared">Shared Room</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="filter-bathroom" className="text-[10px] font-bold uppercase text-[#6A6A6A] block mb-1">
                    Bathroom
                  </label>
                  <select
                    id="filter-bathroom"
                    value={bathroomFilter}
                    onChange={(e) =>
                      setBathroomFilter(e.target.value as 'all' | 'attached' | 'shared')
                    }
                    className="w-full px-2.5 py-2 rounded-xl border border-[#EBEBEB] text-xs bg-white outline-none focus:border-[#FF385C]"
                  >
                    <option value="all">Any Bathroom</option>
                    <option value="attached">Attached</option>
                    <option value="shared">Shared</option>
                  </select>
                </div>
              </div>

              {/* Amenities */}
              <div className="pt-2 border-t border-[#EBEBEB]">
                <p className="text-[10px] font-bold uppercase text-[#6A6A6A] mb-1.5">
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
                            ? 'bg-[#FFF1F3] border-[#FF385C] text-[#C81E45]'
                            : 'bg-[#F7F7F7] border-[#EBEBEB] text-[#6A6A6A]'
                        }`}
                      >
                        {am}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Move-in Date, Gender & Dealbreakers */}
              <div className="pt-2 border-t border-[#EBEBEB] grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="filter-movein" className="text-[10px] font-bold uppercase text-[#6A6A6A] block mb-1">
                    Move-in By
                  </label>
                  <input
                    id="filter-movein"
                    type="date"
                    value={moveInFilter}
                    onChange={(e) => setMoveInFilter(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-xl border border-[#EBEBEB] text-xs outline-none focus:border-[#FF385C]"
                  />
                </div>
                <div>
                  <label htmlFor="filter-gender" className="text-[10px] font-bold uppercase text-[#6A6A6A] block mb-1">
                    Gender Preference
                  </label>
                  <select
                    id="filter-gender"
                    value={genderFilter}
                    onChange={(e) => setGenderFilter(e.target.value as 'any' | 'male' | 'female')}
                    className="w-full px-2.5 py-1.5 rounded-xl border border-[#EBEBEB] text-xs bg-white outline-none focus:border-[#FF385C]"
                  >
                    <option value="any">Any</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 border-t border-[#E2E8F0] space-y-3">
                {[
                  {
                    label: 'Hide profiles with dealbreaker conflicts',
                    checked: hideDealbreakers,
                    toggle: () => setHideDealbreakers((v) => !v),
                  },
                  {
                    label: 'Pet-friendly only',
                    checked: petFriendlyFilter,
                    toggle: () => setPetFriendlyFilter((v) => !v),
                  },
                  {
                    label: 'Non-smoking only',
                    checked: nonSmokingFilter,
                    toggle: () => setNonSmokingFilter((v) => !v),
                  },
                  {
                    label: 'Verified profiles & spaces only',
                    checked: verifiedOnlyFilter,
                    toggle: () => setVerifiedOnlyFilter((v) => !v),
                  },
                ].map((item) => (
                  <div key={item.label} className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#222222]">{item.label}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={item.checked}
                      aria-label={item.label}
                      onClick={item.toggle}
                      className={`w-10 h-5 rounded-full transition-colors relative ${
                        item.checked ? 'bg-[#FF385C]' : 'bg-[#CBD5E1]'
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-0.5 ${
                          item.checked ? 'translate-x-5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="px-5 py-4 border-t border-[#E2E8F0] bg-white flex items-center gap-2.5 shrink-0 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={clearAllFilters}
                className="px-4 py-2.5 rounded-xl border border-[#CBD5E1] text-xs font-bold text-[#222222] hover:bg-[#F8FAFC]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setShowFilters(false)}
                className="flex-1 py-2.5 rounded-xl bg-[#FF385C] hover:bg-[#E00B41] text-white text-xs font-bold shadow-[0_6px_16px_rgba(255,56,92,0.24)]"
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
