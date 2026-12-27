import { useMemo, useState } from 'react';
import { Heart, MapPin, Compass, Clock, Scale } from 'lucide-react';
import type { CandidateCard, CommunityEvent, UserProfile, UserListingPost } from '@/types';
import { SEED_CANDIDATES } from '@/data/mockCandidates';
import { SEED_EVENTS } from '@/data/mockEvents';
import { calculateVibeMatch } from '@/utils/vibeEngine';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';

interface Props {
  currentUser: UserProfile;
  savedIds: string[];
  compareIds?: string[];
  userListings?: UserListingPost[];
  liveCandidates?: UserProfile[];
  liveActiveListings?: (UserListingPost & { userId?: string })[];
  liveEvents?: CommunityEvent[];
  onToggleSave: (id: string) => void;
  onToggleCompare?: (profileId: string) => void;
  onOpenCompareModal?: () => void;
  onViewProfile: (candidate: CandidateCard) => void;
  onViewEvent?: (event: CommunityEvent) => void;
  onGoToDiscover: () => void;
}

const DEFAULT_ROOM_IMG =
  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=900&auto=format&fit=crop&q=80';

export function SavedPage({
  currentUser,
  savedIds,
  compareIds = [],
  userListings = [],
  liveCandidates = [],
  liveActiveListings = [],
  liveEvents = [],
  onToggleSave,
  onToggleCompare,
  onOpenCompareModal,
  onViewProfile,
  onViewEvent,
  onGoToDiscover,
}: Props) {
  const savedCandidates = useMemo(() => {
    const listingSource = currentUser.isDemo ? userListings : liveActiveListings;
    const customProfiles: UserProfile[] = listingSource
      .filter((p) => p.type === 'room' || p.type === 'roommate')
      .map((post) => ({
        ...currentUser,
        id: post.id,
        displayName: post.type === 'room' ? currentUser.displayName : post.title,
        city: post.city,
        bio: post.description,
        intent: post.type === 'room' ? 'has-place' : 'seeking-room',
        budget: post.price,
        avatarUrl: post.type === 'roommate' ? post.photoUrl : currentUser.avatarUrl,
        roomInfo:
          post.type === 'room'
            ? {
                title: post.title,
                locality: post.locality,
                rentPerPerson: post.price,
                totalCapacity: 2,
                currentOccupants: 1,
                furnishing: post.furnishing || 'fully-furnished',
                amenities: post.amenities || ['WiFi'],
                photoUrls: [post.photoUrl || DEFAULT_ROOM_IMG],
                description: post.description,
              }
            : undefined,
      }));

    const pool = [
      ...customProfiles,
      ...(currentUser.isDemo ? SEED_CANDIDATES : liveCandidates),
    ];

    return pool
      .filter((p) => savedIds.includes(p.id))
      .map((profile) => {
        const { vibeMatch, mutualInterests } = calculateVibeMatch(currentUser, profile);
        return {
          profile,
          vibeMatch,
          isSaved: true,
          connectionStatus: 'none' as const,
          mutualInterests,
        };
      });
  }, [savedIds, currentUser, userListings, liveCandidates, liveActiveListings]);

  const savedEvents = useMemo(() => {
    const pool = currentUser.isDemo ? SEED_EVENTS : liveEvents;
    return pool.filter((ev) => savedIds.includes(ev.id));
  }, [savedIds, currentUser.isDemo, liveEvents]);

  const [savedTab, setSavedTab] = useState<'all' | 'room' | 'roommate' | 'event'>('all');

  const savedRooms = useMemo(
    () => savedCandidates.filter((c) => c.profile.intent === 'has-place'),
    [savedCandidates]
  );
  const savedRoommates = useMemo(
    () => savedCandidates.filter((c) => c.profile.intent !== 'has-place'),
    [savedCandidates]
  );

  const visibleCandidates = useMemo(() => {
    if (savedTab === 'room') return savedRooms;
    if (savedTab === 'roommate') return savedRoommates;
    if (savedTab === 'event') return [];
    return savedCandidates;
  }, [savedTab, savedRooms, savedRoommates, savedCandidates]);

  const visibleEvents = useMemo(() => {
    if (savedTab === 'room' || savedTab === 'roommate') return [];
    return savedEvents;
  }, [savedTab, savedEvents]);

  const totalSaved = savedCandidates.length + savedEvents.length;

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24 text-[#222222]">
      <div className="px-4 sm:px-6 pt-6 pb-3 max-w-6xl mx-auto">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#222222] tracking-tight">
              Saved
            </h1>
            <p className="text-[#6A6A6A] text-xs mt-0.5">
              {totalSaved > 0
                ? `${totalSaved} saved room, roommate & event${totalSaved > 1 ? 's' : ''}`
                : 'Your bookmarked rooms, roommates & events'}
            </p>
          </div>
          {compareIds.length > 0 && (
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onOpenCompareModal?.()}
                disabled={compareIds.length < 2}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap transition ${
                  compareIds.length >= 2
                    ? 'bg-[#FF385C] text-white shadow-[0_6px_16px_rgba(255,56,92,0.22)]'
                    : 'bg-white border border-[#E2E8F0] text-[#6A6A6A]'
                }`}
              >
                <Scale className="w-3.5 h-3.5 shrink-0" />
                <span>Compare ({compareIds.length}/3)</span>
              </button>
            </div>
          )}
        </div>

        {/* Category Filter Tabs (Rooms / Roommates / Events) */}
        <div className="mt-4 grid grid-cols-4 gap-1.5 sm:flex sm:items-center sm:gap-2">
          {[
            { id: 'all' as const, label: `All (${totalSaved})` },
            { id: 'room' as const, label: `Rooms (${savedRooms.length})` },
            { id: 'roommate' as const, label: `Roommates (${savedRoommates.length})` },
            { id: 'event' as const, label: `Events (${savedEvents.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSavedTab(t.id)}
              className={`px-1 sm:px-3.5 py-2 rounded-xl text-[10px] sm:text-xs font-bold whitespace-nowrap truncate border transition ${
                savedTab === t.id
                  ? 'bg-[#FF385C] border-[#FF385C] text-white shadow-xs'
                  : 'bg-white border-[#E2E8F0] text-[#6A6A6A] hover:text-[#222222]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {totalSaved === 0 ? (
        <div className="px-4 sm:px-6 pt-6 max-w-md mx-auto">
          <EmptyState
            icon={<Heart className="w-6 h-6" />}
            title="No saved items yet"
            description="Tap the heart icon on any room, roommate, or event in Discover to compare your top picks here."
            actionLabel="Explore Discover"
            actionIcon={<Compass className="w-4 h-4" />}
            onAction={onGoToDiscover}
          />
        </div>
      ) : visibleCandidates.length === 0 && visibleEvents.length === 0 ? (
        <div className="px-4 sm:px-6 pt-6 max-w-md mx-auto">
          <EmptyState
            icon={<Heart className="w-6 h-6" />}
            title={`No saved ${savedTab}s yet`}
            description="Try switching tabs or bookmarking more items from Discover."
            actionLabel="Show all saved"
            onAction={() => setSavedTab('all')}
          />
        </div>
      ) : (
        <div className="px-4 sm:px-6 max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 mt-2">
          {visibleCandidates.map((candidate) => {
            const { profile, vibeMatch } = candidate;
            const isHasPlace = profile.intent === 'has-place';
            const photo = isHasPlace
              ? profile.roomInfo?.photoUrls?.[0] || DEFAULT_ROOM_IMG
              : profile.avatarUrl;
            const price = isHasPlace
              ? profile.roomInfo?.rentPerPerson ?? profile.budget
              : profile.budget;

            return (
              <div
                key={profile.id}
                onClick={() => onViewProfile(candidate)}
                className="bg-white rounded-2xl border border-[#E2E8F0] p-3.5 shadow-[0_2px_12px_rgba(15,23,42,0.05)] hover:shadow-[0_12px_28px_rgba(15,23,42,0.08)] flex items-center gap-3.5 cursor-pointer transition-all"
              >
                {photo ? (
                  <img
                    src={photo}
                    alt={profile.displayName}
                    className="w-24 h-20 rounded-xl object-cover shrink-0"
                  />
                ) : (
                  <Avatar name={profile.displayName} size="xl" className="w-24 h-20 rounded-xl shrink-0" />
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#222222] truncate">
                      {isHasPlace
                        ? profile.roomInfo?.title ||
                          `Private room in ${profile.roomInfo?.locality.split(',')[0]}`
                        : `${profile.displayName}, ${profile.age}`}
                    </h3>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSave(profile.id);
                      }}
                      className="p-1 text-[#FB7185] hover:scale-110 transition shrink-0"
                      aria-label="Remove from saved"
                    >
                      <Heart className="w-4 h-4 fill-[#FB7185]" />
                    </button>
                  </div>

                  <p className="text-xs text-[#6A6A6A] flex items-center gap-1 mt-0.5 truncate">
                    <MapPin className="w-3 h-3 text-[#FF385C] shrink-0" />
                    <span className="truncate">
                      {isHasPlace ? profile.roomInfo?.locality : `${profile.city} • ${profile.occupation}`}
                    </span>
                  </p>

                  <div className="flex items-center justify-between mt-2 gap-2">
                    <span className="text-xs font-extrabold text-[#FF385C]">
                      ₹{price.toLocaleString()}
                      <span className="text-[10px] text-[#6A6A6A] font-normal"> /mo</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      {onToggleCompare && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleCompare(profile.id);
                          }}
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold transition ${
                            compareIds.includes(profile.id)
                              ? 'bg-[#FF385C] text-white'
                              : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#6A6A6A] hover:border-[#FF385C]'
                          }`}
                        >
                          {compareIds.includes(profile.id) ? 'Compared ✓' : '+ Compare'}
                        </button>
                      )}
                      <span className="text-[10px] font-bold text-[#4338CA] bg-[#EEF2FF] px-2 py-0.5 rounded-full">
                        {vibeMatch.overallScore}% Vibe
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {visibleEvents.map((event) => (
            <div
              key={event.id}
              onClick={() => onViewEvent?.(event)}
              className="bg-white rounded-2xl border border-[#E2E8F0] p-3.5 shadow-[0_2px_12px_rgba(15,23,42,0.05)] hover:shadow-[0_12px_28px_rgba(15,23,42,0.08)] flex items-center gap-3.5 cursor-pointer transition-all"
            >
              <img
                src={event.photoUrl}
                alt={event.title}
                className="w-24 h-20 rounded-xl object-cover shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#222222] truncate">{event.title}</h3>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSave(event.id);
                    }}
                    className="p-1 text-[#FB7185] hover:scale-110 transition shrink-0"
                  >
                    <Heart className="w-4 h-4 fill-[#FB7185]" />
                  </button>
                </div>
                <p className="text-xs text-[#6A6A6A] flex items-center gap-1 mt-0.5 truncate">
                  <Clock className="w-3 h-3 text-[#6A6A6A] shrink-0" />
                  <span>
                    {event.dateLabel}, {event.timeLabel}
                  </span>
                </p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#FF385C]">
                    {event.price === 0 ? 'Free' : `₹${event.price}`}
                  </span>
                  <span className="text-[10px] font-semibold text-[#BE123C] bg-[#FFF1F2] px-2.5 py-0.5 rounded-full">
                    {event.category}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
