import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { CandidateCard } from '@/types';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { PersonalityBadge } from '@/components/profile/PersonalityDecorations';

const DEFAULT_ROOM_IMG =
  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=900&auto=format&fit=crop&q=80';

interface ListingCardProps {
  candidate: CandidateCard;
  isSaved: boolean;
  isCompared?: boolean;
  onToggleSave: (id: string) => void;
  onToggleCompare?: (id: string) => void;
  onViewProfile: (candidate: CandidateCard) => void;
}

export function ListingCard({
  candidate,
  isSaved,
  isCompared = false,
  onToggleSave,
  onToggleCompare,
  onViewProfile,
}: ListingCardProps) {
  const { profile, vibeMatch } = candidate;
  const isHasPlace = profile.intent === 'has-place';

  const photos = isHasPlace
    ? profile.roomInfo?.photoUrls?.length
      ? profile.roomInfo.photoUrls
      : [DEFAULT_ROOM_IMG]
    : profile.avatarUrl
    ? [profile.avatarUrl]
    : [];

  const [photoIndex, setPhotoIndex] = useState(0);
  const currentPhoto = photos[photoIndex] || '';

  const price = isHasPlace
    ? profile.roomInfo?.rentPerPerson ?? profile.budget
    : profile.budget;

  const showAge = profile.privacySettings?.showExactAge ?? true;
  const showOcc = profile.privacySettings?.showOccupation ?? true;
  const showBudget = profile.privacySettings?.showBudget ?? true;

  const cardTitle = isHasPlace
    ? profile.roomInfo?.title ||
      `Room in ${profile.roomInfo?.locality.split(',')[0] || profile.city}`
    : showAge
    ? `${profile.displayName}, ${profile.age}`
    : profile.displayName;

  const cardLocation = isHasPlace
    ? `${profile.roomInfo?.locality || profile.city}, ${profile.city}`
    : showOcc
    ? `${profile.city} · ${profile.occupation}`
    : profile.city;

  const isVerified =
    profile.verificationStatus === 'approved' ||
    profile.roomInfo?.verificationStatus === 'approved';

  const roomTypeLabel = isHasPlace
    ? profile.roomInfo?.roomType === 'shared'
      ? 'Shared Room'
      : 'Private Room'
    : 'Looking for Room';

  const amenities = (profile.roomInfo?.amenities || []).slice(0, 2);
  const availabilityLabel =
    profile.roomInfo?.availableFrom || profile.moveInDate || 'Flexible move-in';

  return (
    <article
      onClick={() => onViewProfile(candidate)}
      className="cursor-pointer group bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_12px_rgba(15,23,42,0.05)] hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(15,23,42,0.09)] transition-all duration-200 overflow-hidden flex flex-col"
    >
      {/* Photo Gallery */}
      <div className="relative aspect-[4/3] bg-[#FFF1F3] overflow-hidden">
        {currentPhoto ? (
          <img
            src={currentPhoto}
            alt={cardTitle}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#FF385C] to-[#E00B41] flex items-center justify-center text-white text-4xl font-extrabold">
            {profile.displayName.charAt(0).toUpperCase()}
          </div>
        )}

        {/* Top-Left Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 pr-10">
          <Badge variant="ai" icon={<Sparkles className="w-3 h-3" />}>
            {vibeMatch.overallScore}% Vibe
          </Badge>
          {isVerified && (
            <Badge variant="verified" icon={<ShieldCheck className="w-3 h-3" />}>
              Verified
            </Badge>
          )}
        </div>

        {/* Top-Right Save Heart */}
        <button
          type="button"
          aria-label={isSaved ? 'Remove from saved' : 'Save'}
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(profile.id);
          }}
          className={`absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-xs transition-all hover:scale-105 active:scale-95 ${
            isSaved
              ? 'bg-[#FFF1F2] text-[#FB7185] shadow-xs'
              : 'bg-[#0F172A]/35 hover:bg-[#0F172A]/55 text-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
        </button>

        {/* Multi-image Gallery Controls */}
        {photos.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={(e) => {
                e.stopPropagation();
                setPhotoIndex((prev) => (prev - 1 + photos.length) % photos.length);
              }}
              className="opacity-0 group-hover:opacity-100 absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 text-[#222222] flex items-center justify-center shadow-sm transition-opacity"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={(e) => {
                e.stopPropagation();
                setPhotoIndex((prev) => (prev + 1) % photos.length);
              }}
              className="opacity-0 group-hover:opacity-100 absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 text-[#222222] flex items-center justify-center shadow-sm transition-opacity"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1">
              {photos.slice(0, 5).map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === photoIndex ? 'w-3.5 bg-white' : 'w-1.5 bg-white/60'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Metadata */}
      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
        <div className="space-y-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-[15px] font-bold text-[#222222] leading-snug line-clamp-1">
              {cardTitle}
            </h3>
          </div>
          <p className="text-xs text-[#6A6A6A] flex items-center gap-1 truncate">
            <MapPin className="w-3.5 h-3.5 text-[#FF385C] shrink-0" />
            <span className="truncate">{cardLocation}</span>
          </p>
          <p className="text-[11px] text-[#6A6A6A] truncate">
            {vibeMatch.dealbreakerConflicts.length > 0
              ? vibeMatch.dealbreakerConflicts[0]
              : `${roomTypeLabel} · ${availabilityLabel}`}
          </p>
          {amenities.length > 0 ? (
            <div className="flex flex-wrap gap-1 pt-1">
              {amenities.map((am) => (
                <span
                  key={am}
                  className="px-2 py-0.5 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-[10px] font-medium text-[#3F3F3F]"
                >
                  {am}
                </span>
              ))}
            </div>
          ) : (
            <div className="pt-1">
              <PersonalityBadge owner={profile} />
            </div>
          )}
        </div>

        <div className="pt-2.5 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
          <div>
            {showBudget || isHasPlace ? (
              <span className="text-sm font-extrabold text-[#222222]">
                ₹{price.toLocaleString()}
                <span className="text-[11px] font-normal text-[#6A6A6A]"> /mo</span>
              </span>
            ) : (
              <span className="text-xs text-[#6A6A6A]">Budget private</span>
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
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition ${
                  isCompared
                    ? 'bg-[#FF385C] border-[#FF385C] text-white'
                    : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#6A6A6A] hover:border-[#FF385C] hover:text-[#FF385C]'
                }`}
              >
                {isCompared ? 'Compared ✓' : '+ Compare'}
              </button>
            )}
            <Avatar
              src={profile.avatarUrl || undefined}
              name={profile.displayName}
              size="sm"
              className="w-6 h-6 rounded-full"
            />
          </div>
        </div>
      </div>
    </article>
  );
}
