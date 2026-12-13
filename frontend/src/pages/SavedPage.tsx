import { useMemo } from 'react';
import { Heart, MapPin, Compass, ArrowRight, Clock, Scale } from 'lucide-react';
import type { CandidateCard, CommunityEvent, UserProfile, UserListingPost } from '@/types';
import { SEED_CANDIDATES } from '@/data/mockCandidates';
import { SEED_EVENTS } from '@/data/mockEvents';
import { calculateVibeMatch } from '@/utils/vibeEngine';
import { Avatar } from '@/components/ui/Avatar';
import { LogoIcon } from '@/components/ui/Logo';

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

  const totalSaved = savedCandidates.length + savedEvents.length;

  return (
    <div className="min-h-screen bg-[#F4F7FA] pb-24 text-slate-900">
      <div className="px-4 sm:px-6 pt-6 pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <LogoIcon size={34} />
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                Favourite
              </h1>
            <p className="text-slate-500 text-xs mt-0.5">
              {totalSaved > 0
                ? `${totalSaved} saved room, roommate & event${totalSaved > 1 ? 's' : ''}`
                : 'Rooms, roommates, and events you bookmark appear here'}
            </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {compareIds.length > 0 && (
              <button
                type="button"
                onClick={() => onOpenCompareModal?.()}
                disabled={compareIds.length < 2}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition ${
                  compareIds.length >= 2
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                <Scale className="w-3.5 h-3.5" />
                <span>Compare ({compareIds.length}/3)</span>
              </button>
            )}
            <div className="w-10 h-10 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
              <Heart className="w-5 h-5 fill-blue-600" />
            </div>
          </div>
        </div>
      </div>

      {totalSaved === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-20 max-w-md mx-auto text-center">
          <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex items-center justify-center mb-5 text-blue-600">
            <Heart className="w-7 h-7" />
          </div>
          <h2 className="text-slate-900 font-bold text-lg">No favourites yet</h2>
          <p className="text-slate-500 text-sm mt-2 leading-relaxed">
            Tap the heart icon on any room, roommate, or event in Discover to compare your top picks here.
          </p>
          <button
            onClick={onGoToDiscover}
            className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1D7AFC] hover:bg-blue-700 text-white font-bold text-sm shadow-sm active:scale-[0.98] transition-all"
          >
            <Compass className="w-4 h-4" />
            <span>Explore Discover</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="px-4 sm:px-6 space-y-3.5 mt-2">
          {savedCandidates.map((candidate) => {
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
                className="bg-white rounded-2xl border border-slate-200/80 p-3 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center gap-3.5 cursor-pointer hover:border-blue-200 transition"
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
                    <h3 className="text-sm font-bold text-slate-900 truncate">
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
                      className="p-1 text-blue-600 hover:scale-110 transition shrink-0"
                      aria-label="Remove from saved"
                    >
                      <Heart className="w-4 h-4 fill-blue-600" />
                    </button>
                  </div>

                  <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                    <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                    <span className="truncate">
                      {isHasPlace ? profile.roomInfo?.locality : `${profile.city} • ${profile.occupation}`}
                    </span>
                  </p>

                  <div className="flex items-center justify-between mt-2 gap-2">
                    <span className="text-xs font-extrabold text-blue-600">
                      ₹{price.toLocaleString()}
                      <span className="text-[10px] text-slate-400 font-normal"> /month</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      {onToggleCompare && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleCompare(profile.id);
                          }}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition ${
                            compareIds.includes(profile.id)
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-slate-50 text-slate-600 border-slate-200'
                          }`}
                        >
                          {compareIds.includes(profile.id) ? 'Compared ✓' : '+ Compare'}
                        </button>
                      )}
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        {vibeMatch.overallScore}% Match
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {savedEvents.map((event) => (
            <div
              key={event.id}
              onClick={() => onViewEvent?.(event)}
              className="bg-white rounded-2xl border border-slate-200/80 p-3 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center gap-3.5 cursor-pointer hover:border-blue-200 transition"
            >
              <img
                src={event.photoUrl}
                alt={event.title}
                className="w-24 h-20 rounded-xl object-cover shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900 truncate">{event.title}</h3>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSave(event.id);
                    }}
                    className="p-1 text-blue-600 hover:scale-110 transition shrink-0"
                  >
                    <Heart className="w-4 h-4 fill-blue-600" />
                  </button>
                </div>
                <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                  <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                  <span>
                    {event.dateLabel}, {event.timeLabel}
                  </span>
                </p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-blue-600">
                    {event.price === 0 ? 'Free' : `₹${event.price}`}
                  </span>
                  <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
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
