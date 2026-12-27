import { useState, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  Briefcase,
  CheckCircle2,
  Heart,
  MessageCircle,
  Sparkles,
  Check,
  CalendarCheck,
  Wifi,
  ShieldCheck,
  Flag,
  AlertTriangle,
  Calendar,
  Receipt,
  Lock,
  Bot,
  MessageSquare,
} from 'lucide-react';
import type { CandidateCard, UserProfile, VisitRequest } from '@/types';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  PersonalityBadge,
  PersonalityCornerMotif,
} from '@/components/profile/PersonalityDecorations';
import { calculateRentBreakdown } from '@/utils/rentBreakdown';
import {
  generateCompatibilityInsights,
  generateDiscussionChecklist,
} from '@/utils/aiPhase6';
import { ScheduleVisitModal } from '@/components/modals/ScheduleVisitModal';
import { ReportBlockModal } from '@/components/modals/ReportBlockModal';

interface Props {
  candidate: CandidateCard;
  currentUser?: UserProfile;
  allCandidates?: CandidateCard[];
  isSaved: boolean;
  connectionStatus?: 'none' | 'sent' | 'received' | 'connected';
  existingVisit?: VisitRequest | null;
  onToggleSave: (id: string) => void;
  onConnect?: (profile: UserProfile) => void;
  onAcceptRequest?: () => void;
  onCancelRequest?: () => void;
  onScheduleVisit?: (data: {
    visitMode: 'in-person' | 'virtual';
    proposedSlot: string;
    note: string;
  }) => void;
  onReport?: (reason: string, details: string) => void;
  onBlock?: () => void;
  onSelectSimilar?: (candidate: CandidateCard) => void;
  onMessage?: (profile: UserProfile, initialPrompt?: string) => void;
  onBack: () => void;
}

const DEFAULT_ROOM_IMG =
  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=900&auto=format&fit=crop&q=80';

export function ProfileDetailPage({
  candidate,
  currentUser,
  allCandidates = [],
  isSaved,
  connectionStatus = 'none',
  existingVisit = null,
  onToggleSave,
  onConnect,
  onAcceptRequest,
  onCancelRequest,
  onScheduleVisit,
  onReport,
  onBlock,
  onSelectSimilar,
  onMessage,
  onBack,
}: Props) {
  const { profile, vibeMatch } = candidate;
  const isHasPlace = profile.intent === 'has-place';

  const galleryImages = [
    ...(isHasPlace && profile.roomInfo?.photoUrls?.length
      ? profile.roomInfo.photoUrls
      : isHasPlace
      ? [DEFAULT_ROOM_IMG]
      : []),
    ...(profile.avatarUrl ? [profile.avatarUrl] : []),
  ];

  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState(0);
  const [showVisitModal, setShowVisitModal] = useState(false);
  const [showSafetyModal, setShowSafetyModal] = useState(false);
  const [safetyFeedback, setSafetyFeedback] = useState('');
  const [showAiInsights, setShowAiInsights] = useState(false);
  const [showDiscussionPlanner, setShowDiscussionPlanner] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => {
    const startRaw = profile.roomInfo?.availableFromDate;
    const d = startRaw ? new Date(`${startRaw}T00:00:00`) : new Date();
    return Number.isNaN(d.getTime())
      ? new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      : new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const aiInsights = useMemo(
    () => (currentUser ? generateCompatibilityInsights(candidate) : null),
    [currentUser, candidate]
  );

  const discussionChecklist = useMemo(
    () => (currentUser ? generateDiscussionChecklist(currentUser, profile) : []),
    [currentUser, profile]
  );

  const activePhoto = galleryImages[selectedPhotoIdx] || galleryImages[0];

  const rentSummary = useMemo(
    () => (isHasPlace ? calculateRentBreakdown(profile.roomInfo) : null),
    [isHasPlace, profile.roomInfo]
  );

  // Similar Rooms (Feature 36)
  const similarRooms = useMemo(() => {
    if (!isHasPlace || allCandidates.length === 0) return [];
    const targetRent = profile.roomInfo?.rentPerPerson ?? profile.budget;
    return allCandidates
      .filter((c) => c.profile.id !== profile.id && c.profile.intent === 'has-place')
      .map((c) => {
        const rent = c.profile.roomInfo?.rentPerPerson ?? c.profile.budget;
        const rentDiff = Math.abs(rent - targetRent);
        const sameCity = c.profile.city === profile.city ? 1000 : 0;
        const sharedAmenities = (c.profile.roomInfo?.amenities || []).filter((a) =>
          (profile.roomInfo?.amenities || []).includes(a)
        ).length;
        const similarityRank = sameCity + sharedAmenities * 120 - rentDiff / 50;
        return { item: c, similarityRank };
      })
      .sort((a, b) => b.similarityRank - a.similarityRank)
      .slice(0, 3)
      .map((x) => x.item);
  }, [isHasPlace, allCandidates, profile]);

  const getScoreBar = (score: number) => {
    if (score >= 80) return 'bg-[#10B981]';
    if (score >= 65) return 'bg-[#FF385C]';
    return 'bg-[#CBD5E1]';
  };

  const showAge = profile.privacySettings?.showExactAge ?? true;
  const showOcc = profile.privacySettings?.showOccupation ?? true;
  const showBudget = profile.privacySettings?.showBudget ?? true;

  const titleText = isHasPlace
    ? profile.roomInfo?.title ||
      `Single room in ${profile.roomInfo?.locality.split(',')[0] || profile.city}`
    : showAge
    ? `${profile.displayName}, ${profile.age}`
    : profile.displayName;

  const locationText = isHasPlace
    ? profile.roomInfo?.locality || profile.city
    : showOcc
    ? `${profile.city} • ${profile.occupation}`
    : profile.city;

  const price = isHasPlace
    ? profile.roomInfo?.rentPerPerson ?? profile.budget
    : profile.budget;

  const profileVerified = profile.verificationStatus === 'approved';
  const listingVerified = profile.roomInfo?.verificationStatus === 'approved';

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-28 md:pb-16 text-[#222222]">
      {/* Top Hero Photo + Rounded Sheet Overlap */}
      <div className="bg-white border-b border-[#E2E8F0] pb-6">
        <div className="relative h-80 sm:h-96 bg-[#FFF1F3]">
          {activePhoto ? (
            <img src={activePhoto} alt={titleText} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#FF385C] to-[#E00B41] flex flex-col items-center justify-center text-white">
              <div className="w-24 h-24 rounded-3xl bg-white/20 backdrop-blur-md border border-white/25 flex items-center justify-center text-4xl font-extrabold">
                {profile.displayName.charAt(0).toUpperCase()}
              </div>
            </div>
          )}

          {/* Soft Gradient Scrim */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#222222]/70 via-transparent to-[#222222]/25" />

          {/* Back, Report/Block & Heart Overlay */}
          <button
            onClick={onBack}
            className="absolute top-4 left-4 w-10 h-10 rounded-full bg-white/95 backdrop-blur-md flex items-center justify-center text-[#222222] hover:bg-white shadow-[0_6px_18px_rgba(24,22,20,0.12)] transition"
            aria-label="Back"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="absolute top-4 right-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSafetyModal(true)}
              className="w-10 h-10 rounded-full bg-white/95 backdrop-blur-md flex items-center justify-center text-[#6A6A6A] hover:text-rose-600 shadow-[0_6px_18px_rgba(24,22,20,0.12)] transition"
              aria-label="Report or block"
              title="Report or block"
            >
              <Flag className="w-4 h-4" />
            </button>

            <button
              onClick={() => onToggleSave(profile.id)}
              className="w-10 h-10 rounded-full bg-white/95 backdrop-blur-md flex items-center justify-center shadow-[0_6px_18px_rgba(15,23,42,0.12)] hover:scale-105 transition"
              aria-label={isSaved ? 'Remove from saved' : 'Save'}
            >
              <Heart
                className={`w-5 h-5 ${isSaved ? 'fill-[#FB7185] text-[#FB7185]' : 'text-[#222222]'}`}
              />
            </button>
          </div>

          <div className="absolute bottom-9 left-4 right-4 flex flex-wrap gap-1.5">
            <Badge variant="ai" icon={<Sparkles className="w-3.5 h-3.5" />}>
              {vibeMatch.overallScore}% Compatibility • {vibeMatch.label}
            </Badge>
            {(profileVerified || listingVerified) && (
              <Badge variant="verified" icon={<ShieldCheck className="w-3.5 h-3.5" />}>
                {listingVerified
                  ? profile.roomInfo?.verificationLevel || 'Listing Verified'
                  : profile.verificationLevel || 'Contact Verified'}
              </Badge>
            )}
            <PersonalityBadge owner={profile} />
          </div>
        </div>

        {/* Overlapping Rounded White Content Sheet */}
        <div className="-mt-6 relative z-10 bg-white rounded-t-[28px] pt-5">
          {/* Thumbnail Strip */}
          {galleryImages.length > 1 && (
            <div className="px-4 sm:px-6 pb-3 flex gap-2 overflow-x-auto scrollbar-none">
              {galleryImages.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedPhotoIdx(idx)}
                  className={`w-16 h-12 rounded-xl overflow-hidden border-2 shrink-0 transition ${
                    selectedPhotoIdx === idx
                      ? 'border-[#FF385C] ring-2 ring-[#FFF1F3]'
                      : 'border-[#E2E8F0] opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt="Gallery thumb" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Title, Personality Motif, Location & Mobile CTAs */}
          <div className="px-4 sm:px-6">
            {safetyFeedback && (
              <div className="mb-3 p-3 rounded-2xl bg-amber-50 text-xs text-amber-900 font-medium">
                {safetyFeedback}
              </div>
            )}

            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#222222] tracking-tight">
                  {titleText}
                </h1>
                <p className="text-xs text-[#6A6A6A] flex items-center gap-1 mt-1">
                  <MapPin className="w-3.5 h-3.5 text-[#FF385C] shrink-0" />
                  <span>{locationText}</span>
                </p>
                {showOcc && (
                  <p className="text-[11px] text-[#6A6A6A] mt-0.5 flex items-center gap-1">
                    <Briefcase className="w-3 h-3" />
                    <span>{profile.occupation}</span>
                  </p>
                )}
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <PersonalityCornerMotif owner={profile} />
                {(showBudget || isHasPlace) && (
                  <div className="text-right">
                    <span className="text-xl font-black text-[#FF385C]">₹{price.toLocaleString()}</span>
                    <span className="block text-[11px] text-[#6A6A6A]">/ month</span>
                  </div>
                )}
              </div>
            </div>

            <div className={`grid ${isHasPlace ? 'grid-cols-3' : 'grid-cols-2'} gap-2.5 mt-5 lg:hidden`}>
              <button
                type="button"
                onClick={() => onMessage?.(profile)}
                className="py-3 px-3 rounded-2xl bg-[#FFF1F3] hover:bg-[#FFD6DE] text-[#E00B41] text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Message</span>
              </button>

              {isHasPlace && (
                <button
                  type="button"
                  onClick={() => setShowVisitModal(true)}
                  className="py-3 px-3 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] hover:bg-white text-[#222222] text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
                >
                  <Calendar className="w-4 h-4 text-[#FF385C] shrink-0" />
                  <span>{existingVisit ? `Visit (${existingVisit.status})` : 'Schedule Visit'}</span>
                </button>
              )}

              {connectionStatus === 'connected' ? (
                <button
                  type="button"
                  onClick={() => onMessage?.(profile)}
                  className="py-3 px-3 rounded-2xl bg-[#10B981] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <Check className="w-4 h-4 shrink-0" />
                  <span>Connected</span>
                </button>
              ) : connectionStatus === 'sent' ? (
                <button
                  type="button"
                  onClick={onCancelRequest}
                  className="py-3 px-3 rounded-2xl bg-[#ECFDF5] text-[#047857] hover:bg-[#FFF1F2] hover:text-[#BE123C] text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <Check className="w-4 h-4 shrink-0" />
                  <span>Sent</span>
                </button>
              ) : connectionStatus === 'received' ? (
                <button
                  type="button"
                  onClick={onAcceptRequest}
                  className="py-3 px-3 rounded-2xl bg-[#FF385C] hover:bg-[#E00B41] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
                >
                  <Check className="w-4 h-4 shrink-0" />
                  <span>Accept</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onConnect?.(profile)}
                  className="py-3 px-3 rounded-2xl bg-[#FF385C] hover:bg-[#E00B41] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
                >
                  <CalendarCheck className="w-4 h-4 shrink-0" />
                  <span>Connect</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Detail Cards + Sticky Desktop Sidebar */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 mt-5 lg:grid lg:grid-cols-12 lg:gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
        {/* Dealbreaker Alert Banner */}
        {vibeMatch.dealbreakerConflicts.length > 0 && (
          <div className="bg-amber-50 rounded-[22px] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Dealbreaker Conflict Flagged</span>
            </div>
            {vibeMatch.dealbreakerConflicts.map((c, idx) => (
              <p key={idx} className="text-xs text-amber-800 pl-6">
                • {c}
              </p>
            ))}
          </div>
        )}

        {/* Confirmed Visit Private Address Reveal (only when visit status === 'confirmed') */}
        {isHasPlace && existingVisit && (
          <div className="bg-[#FFF1F3] rounded-[22px] p-4 space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-[#C81E45]">
              <span>Room Visit Status: {existingVisit.status.toUpperCase()}</span>
              <span className="capitalize">{existingVisit.visitMode}</span>
            </div>
            <p className="text-xs text-[#222222]">Slot: {existingVisit.proposedSlot}</p>
            {existingVisit.status === 'confirmed' && profile.roomInfo?.privateAddress ? (
              <p className="text-xs font-semibold text-emerald-800 bg-emerald-50 rounded-xl p-2.5 mt-2">
                Confirmed Address: {profile.roomInfo.privateAddress}
              </p>
            ) : (
              <p className="text-[11px] text-[#C81E45] flex items-center gap-1 pt-1">
                <Lock className="w-3 h-3" />
                <span>Exact flat address unlocks after host confirmation.</span>
              </p>
            )}
          </div>
        )}

        {/* Complete Rent Breakdown (Feature 32) */}
        {isHasPlace && rentSummary && (
          <div className="bg-white rounded-[24px] p-5 shadow-[0_10px_28px_rgba(24,22,20,0.05)] space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-extrabold text-[#6A6A6A] uppercase tracking-wider flex items-center gap-1.5">
                <Receipt className="w-3.5 h-3.5 text-[#E00B41]" />
                <span>Complete Rent Breakdown</span>
              </h2>
              <span className="text-xs font-extrabold text-[#FF385C]">
                ₹{rentSummary.estimatedMonthlyTotal.toLocaleString()}/mo est.
              </span>
            </div>

            <div className="divide-y divide-[#EBEBEB] text-xs">
              <div className="py-2.5 flex justify-between">
                <span className="text-[#6A6A6A]">Monthly Base Rent</span>
                <span className="font-bold text-[#222222]">
                  ₹{rentSummary.baseRent.toLocaleString()}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-[#6A6A6A]">Society Maintenance</span>
                <span className="font-semibold text-[#222222]">
                  {rentSummary.maintenanceFee !== null
                    ? `₹${rentSummary.maintenanceFee.toLocaleString()}`
                    : 'Not specified by owner'}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-[#6A6A6A]">Utilities (Electricity / Water)</span>
                <span className="font-semibold text-[#222222]">
                  {rentSummary.utilitiesFee !== null
                    ? `₹${rentSummary.utilitiesFee.toLocaleString()}`
                    : 'Not specified by owner'}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-[#6A6A6A]">Wi-Fi / Internet</span>
                <span className="font-semibold text-[#222222]">
                  {rentSummary.internetFee !== null
                    ? `₹${rentSummary.internetFee.toLocaleString()}`
                    : 'Not specified by owner'}
                </span>
              </div>
              {rentSummary.otherCharges !== null && (
                <div className="py-2.5 flex justify-between">
                  <span className="text-[#6A6A6A]">Other Recurring Charges</span>
                  <span className="font-semibold text-[#222222]">
                    ₹{rentSummary.otherCharges.toLocaleString()}
                  </span>
                </div>
              )}
              <div className="py-2.5 flex justify-between">
                <span className="text-[#6A6A6A]">Security Deposit (One-time)</span>
                <span className="font-semibold text-[#222222]">
                  {rentSummary.deposit !== null
                    ? `₹${rentSummary.deposit.toLocaleString()}`
                    : 'Not specified by owner'}
                </span>
              </div>
              <div className="pt-3 flex justify-between font-bold text-[#222222]">
                <span>Estimated Initial Move-In Cost</span>
                <span className="text-[#FF385C]">
                  ₹{rentSummary.initialMoveInTotal.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Availability Calendar (Feature 33) */}
        {isHasPlace && profile.roomInfo && (
          <div className="bg-white rounded-[24px] p-5 shadow-[0_10px_28px_rgba(24,22,20,0.05)] space-y-3">
            <h2 className="text-[11px] font-extrabold text-[#6A6A6A] uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#E00B41]" />
              <span>Availability &amp; Stay Terms</span>
            </h2>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-[#F7F7F7]">
                <span className="text-[10px] text-[#6A6A6A] block">Available From</span>
                <span className="font-bold text-[#222222]">
                  {profile.roomInfo.availableFromDate || profile.roomInfo.availableFrom || 'Immediate'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F7F7F7]">
                <span className="text-[10px] text-[#6A6A6A] block">Occupied Until</span>
                <span className="font-bold text-[#222222]">
                  {profile.roomInfo.occupiedUntilDate || 'Open'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F7F7F7]">
                <span className="text-[10px] text-[#6A6A6A] block">Min Stay</span>
                <span className="font-bold text-[#222222]">
                  {profile.roomInfo.minimumStay || `${profile.roomInfo.minStayMonths || 6} months`}
                </span>
              </div>
            </div>
            <p className="text-[11px] text-emerald-700 font-semibold">
              {vibeMatch.availabilitySummary}
            </p>

            {/* Interactive Month Availability Calendar */}
            {(() => {
              const year = calendarMonth.getFullYear();
              const month = calendarMonth.getMonth();
              const monthName = calendarMonth.toLocaleString('en-IN', {
                month: 'long',
                year: 'numeric',
              });
              const firstWeekday = new Date(year, month, 1).getDay();
              const daysInMonth = new Date(year, month + 1, 0).getDate();
              const availFrom = profile.roomInfo?.availableFromDate || '';
              const occUntil = profile.roomInfo?.occupiedUntilDate || '';

              const cells: (number | null)[] = [
                ...Array.from({ length: firstWeekday }, () => null),
                ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
              ];

              return (
                <div className="pt-2 border-t border-[#EBEBEB] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-[#222222]">{monthName}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setCalendarMonth(new Date(year, month - 1, 1))}
                        aria-label="Previous month"
                        className="p-1.5 rounded-lg bg-[#F7F7F7] text-[#222222] hover:bg-[#EBEBEB]"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setCalendarMonth(new Date(year, month + 1, 1))}
                        aria-label="Next month"
                        className="p-1.5 rounded-lg bg-[#F7F7F7] text-[#222222] hover:bg-[#EBEBEB]"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-[#6A6A6A]">
                    {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                      <span key={d}>{d}</span>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center">
                    {cells.map((day, idx) => {
                      if (!day) return <span key={`empty-${idx}`} />;
                      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                      const isMoveInStart = Boolean(availFrom && iso === availFrom);
                      const isOccupied =
                        (Boolean(availFrom) && iso < availFrom) ||
                        (Boolean(occUntil) && iso > occUntil);
                      return (
                        <span
                          key={iso}
                          title={
                            isMoveInStart
                              ? 'Earliest move-in date'
                              : isOccupied
                              ? 'Occupied / unavailable'
                              : 'Available for move-in'
                          }
                          className={`py-1 rounded-lg text-[11px] font-bold ${
                            isMoveInStart
                              ? 'bg-[#FF385C] text-white shadow-xs'
                              : isOccupied
                              ? 'bg-[#F7F7F7] text-[#B8B6B0]'
                              : 'bg-emerald-50 text-emerald-800'
                          }`}
                        >
                          {day}
                        </span>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-3 text-[10px] text-[#6A6A6A] pt-0.5">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded bg-[#FF385C]" /> Move-in start
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded bg-emerald-100" /> Available
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded bg-[#F7F7F7]" /> Occupied
                    </span>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* Room Overview / About Me */}
        <div className="bg-white rounded-[24px] p-5 shadow-[0_10px_28px_rgba(24,22,20,0.05)]">
          <h2 className="text-[11px] font-extrabold text-[#6A6A6A] uppercase tracking-wider mb-3">
            {isHasPlace ? 'Room Overview' : 'About Me'}
          </h2>
          <div className="grid grid-cols-2 gap-y-3.5 gap-x-4 text-xs">
            <div>
              <span className="text-[11px] text-[#6A6A6A] block">
                {isHasPlace ? 'Room & Bath' : 'Sleep Schedule'}
              </span>
              <span className="font-bold text-[#222222] capitalize">
                {isHasPlace
                  ? `${profile.roomInfo?.roomType || 'private'} • ${profile.roomInfo?.bathroomType || 'attached'} bath`
                  : profile.sleepSchedule.replace('-', ' ')}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-[#6A6A6A] block">
                {isHasPlace ? 'Furnishing' : 'Dietary'}
              </span>
              <span className="font-bold text-[#222222] capitalize">
                {isHasPlace
                  ? profile.roomInfo?.furnishing.replace('-', ' ')
                  : profile.foodPreference}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-[#6A6A6A] block">
                {isHasPlace ? 'Capacity' : 'Cleanliness'}
              </span>
              <span className="font-bold text-[#222222]">
                {isHasPlace
                  ? `${profile.roomInfo?.currentOccupants}/${profile.roomInfo?.totalCapacity} occupied`
                  : `${profile.cleanliness} / 5`}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-[#6A6A6A] block">Work Style</span>
              <span className="font-bold text-[#222222] capitalize">
                {profile.workStyle.replace('-', ' ')}
              </span>
            </div>
          </div>
          <p className="mt-4 pt-3.5 border-t border-[#EBEBEB] text-xs sm:text-sm text-[#6A6A6A] leading-relaxed">
            {isHasPlace && profile.roomInfo?.description ? profile.roomInfo.description : profile.bio}
          </p>
        </div>

        {/* Amenities */}
        {isHasPlace && profile.roomInfo && profile.roomInfo.amenities.length > 0 && (
          <div className="bg-white rounded-[24px] p-5 shadow-[0_10px_28px_rgba(24,22,20,0.05)]">
            <h2 className="text-[11px] font-extrabold text-[#6A6A6A] uppercase tracking-wider mb-3">
              Amenities
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              {profile.roomInfo.amenities.map((amenity) => (
                <div
                  key={amenity}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-[#F7F7F7] text-xs font-semibold text-[#222222]"
                >
                  <Wifi className="w-3.5 h-3.5 text-[#FF385C] shrink-0" />
                  <span className="truncate">{amenity}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Posted By Host Card */}
        <div className="bg-white rounded-[24px] p-4 shadow-[0_10px_28px_rgba(24,22,20,0.05)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar
              src={profile.avatarUrl || undefined}
              name={profile.displayName}
              size="md"
              className="rounded-xl shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-[#222222] truncate">
                  {profile.displayName}
                </span>
                {profileVerified && <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
              </div>
              <p className="text-[11px] text-[#6A6A6A] truncate">
                {profileVerified
                  ? profile.verificationLevel || 'Contact Verified'
                  : isHasPlace
                  ? 'Room Host'
                  : 'Roommate Seeker'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onMessage?.(profile)}
            className="px-4 py-2 rounded-xl bg-[#363E47] hover:bg-[#282E35] text-white text-xs font-bold shrink-0 transition"
          >
            Chat now
          </button>
        </div>

        {/* Advanced Compatibility Breakdown (Feature 27: Side-by-Side Comparison + Factor Bars) */}
        <div className="bg-white rounded-[24px] p-5 shadow-[0_10px_28px_rgba(24,22,20,0.05)] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[11px] font-extrabold text-[#6A6A6A] uppercase tracking-wider">
                Advanced Compatibility Breakdown
              </h2>
              <p className="text-xs text-[#6A6A6A] mt-0.5">
                {vibeMatch.recommendationReasons.join(' • ')}
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-[#FFF1F3] flex items-center justify-center text-[#E00B41] shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
          </div>

          {/* Side-by-Side Table */}
          <div className="rounded-2xl bg-[#F7F7F7] overflow-hidden text-xs">
            <div className="grid grid-cols-3 bg-[#F7F7F7] px-3 py-2 font-bold text-[#6A6A6A] text-[10px] uppercase">
              <span>Factor</span>
              <span>You</span>
              <span>{profile.displayName.split(' ')[0]}</span>
            </div>
            <div className="divide-y divide-[#EBEBEB]">
              {vibeMatch.sideBySideComparison.map((row) => (
                <div key={row.label} className="grid grid-cols-3 px-3 py-2 items-center gap-2">
                  <span className="font-semibold text-[#222222]">{row.label}</span>
                  <span className="capitalize text-[#6A6A6A]">{row.yours}</span>
                  <span
                    className={`capitalize font-semibold ${
                      row.status === 'match'
                        ? 'text-emerald-700'
                        : row.status === 'conflict'
                        ? 'text-rose-600'
                        : 'text-[#222222]'
                    }`}
                  >
                    {row.theirs}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Factor Bars */}
          <div className="space-y-2.5">
            {vibeMatch.factors.map((factor) => (
              <div key={factor.name} className="p-3 rounded-2xl bg-[#F7F7F7]">
                <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                  <span className="text-[#222222]">{factor.name}</span>
                  <span className="text-[#222222] font-bold">{factor.score}%</span>
                </div>
                <div className="w-full h-1.5 bg-[#EBEBEB] rounded-full overflow-hidden">
                  <div
                    className={`h-full ${getScoreBar(factor.score)} rounded-full`}
                    style={{ width: `${factor.score}%` }}
                  />
                </div>
                <p className="text-[11px] text-[#6A6A6A] mt-1.5">{factor.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Complementary Strengths */}
        {vibeMatch.complementary.length > 0 && (
          <div className="bg-white rounded-[24px] p-5 shadow-[0_10px_28px_rgba(24,22,20,0.05)] space-y-2">
            <h2 className="text-[11px] font-extrabold text-[#6A6A6A] uppercase tracking-wider">
              Complementary Strengths
            </h2>
            {vibeMatch.complementary.map((strength, i) => (
              <div
                key={i}
                className="flex items-center gap-2.5 p-3 rounded-2xl bg-emerald-50/75 text-xs text-emerald-900"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-medium">{strength}</span>
              </div>
            ))}
          </div>
        )}

        {/* AI Compatibility Insights & Discussion Planner (Features 54 & 57) */}
        {currentUser && (
          <div className="bg-white rounded-[24px] p-5 shadow-[0_10px_28px_rgba(24,22,20,0.05)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bot className="w-4 h-4 text-[#E00B41]" />
                <span className="text-xs font-extrabold text-[#222222] uppercase tracking-wider">
                  AI Insights &amp; Discussion Prep
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAiInsights((v) => !v)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition ${
                    showAiInsights
                      ? 'bg-[#FF385C] text-white'
                      : 'bg-[#FFF1F3] text-[#FF385C]'
                  }`}
                >
                  Compatibility Insights
                </button>
                <button
                  type="button"
                  onClick={() => setShowDiscussionPlanner((v) => !v)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition ${
                    showDiscussionPlanner
                      ? 'bg-[#363E47] text-white'
                      : 'bg-[#F7F7F7] text-[#222222]'
                  }`}
                >
                  Discussion Planner
                </button>
              </div>
            </div>

            {showAiInsights && aiInsights && (
              <div className="p-3.5 rounded-2xl bg-[#FFF1F3]/75 space-y-2 text-xs animate-fade-in">
                <p className="font-bold text-[#222222]">{aiInsights.summary}</p>
                <div>
                  <p className="text-[11px] font-bold text-emerald-800">Declared Strengths:</p>
                  <ul className="list-disc pl-4 text-[#6A6A6A] space-y-0.5 mt-0.5">
                    {aiInsights.evidenceStrengths.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-amber-800">Topics to Discuss:</p>
                  <ul className="list-disc pl-4 text-[#6A6A6A] space-y-0.5 mt-0.5">
                    {aiInsights.evidenceDifferences.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </div>
                <p className="text-[10px] text-[#6A6A6A] italic">{aiInsights.disclaimer}</p>
              </div>
            )}

            {showDiscussionPlanner && (
              <div className="p-3.5 rounded-2xl bg-[#F7F7F7] space-y-2 text-xs animate-fade-in">
                <p className="font-bold text-[#222222]">
                  Suggested Roommate Checklist Before Move-in
                </p>
                <div className="space-y-1.5">
                  {discussionChecklist.map((topic) => (
                    <div
                      key={topic}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white"
                    >
                      <span className="text-[#6A6A6A]">{topic}</span>
                      <button
                        type="button"
                        onClick={() => onMessage?.(profile, `Quick topic to align on: ${topic}`)}
                        className="px-2.5 py-1 rounded-lg bg-[#FFF1F3] hover:bg-[#FFD6DE]/60 text-[#FF385C] text-[10px] font-bold shrink-0 inline-flex items-center gap-1"
                      >
                        <MessageSquare className="w-3 h-3" />
                        <span>Ask</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Shared Interests */}
        <div className="bg-white rounded-[24px] p-5 shadow-[0_10px_28px_rgba(24,22,20,0.05)] space-y-2.5">
          <h2 className="text-[11px] font-extrabold text-[#6A6A6A] uppercase tracking-wider">
            Interests &amp; Pastimes
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {profile.interests.map((interest) => {
              const isMutual = candidate.mutualInterests.includes(interest);
              return (
                <span
                  key={interest}
                  className={`px-3 py-1 rounded-full text-xs font-medium ${
                    isMutual
                      ? 'bg-[#FFF1F3] text-[#FF385C] font-semibold'
                      : 'bg-[#F7F7F7] text-[#6A6A6A]'
                  }`}
                >
                  {isMutual && <span className="mr-1 text-[#E00B41] font-bold">•</span>}
                  {interest}
                </span>
              );
            })}
          </div>
        </div>

        {/* Similar Rooms (Feature 36) */}
        {similarRooms.length > 0 && (
          <div className="space-y-2.5">
            <h2 className="text-[11px] font-extrabold text-[#6A6A6A] uppercase tracking-wider">
              Similar Rooms Nearby
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {similarRooms.map((sim) => {
                const simPhoto = sim.profile.roomInfo?.photoUrls?.[0] || DEFAULT_ROOM_IMG;
                const simRent = sim.profile.roomInfo?.rentPerPerson ?? sim.profile.budget;
                const simTitle = sim.profile.roomInfo?.title || sim.profile.roomInfo?.locality || '';
                const showSimCity =
                  Boolean(sim.profile.city) &&
                  !simTitle.toLowerCase().includes(sim.profile.city.toLowerCase());
                return (
                  <button
                    key={sim.profile.id}
                    type="button"
                    onClick={() => onSelectSimilar?.(sim)}
                    className="bg-white rounded-[20px] overflow-hidden text-left shadow-[0_8px_22px_rgba(24,22,20,0.05)] hover:shadow-[0_12px_28px_rgba(24,22,20,0.08)] transition"
                  >
                    <img src={simPhoto} alt={sim.profile.city} className="w-full h-24 object-cover" />
                    <div className="p-3">
                      <p className="text-xs font-bold text-[#222222] truncate">{simTitle}</p>
                      {showSimCity && (
                        <p className="text-[11px] text-[#6A6A6A] truncate">{sim.profile.city}</p>
                      )}
                      <p className="text-xs font-extrabold text-[#FF385C] mt-1">
                        ₹{simRent.toLocaleString()}/mo
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        </div>

        {/* Sticky Desktop Booking / Contact Panel */}
        <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-24 space-y-4">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_10px_28px_rgba(15,23,42,0.08)] p-5 space-y-4">
            <div className="flex items-baseline justify-between">
              <div>
                <span className="text-2xl font-extrabold text-[#222222]">
                  ₹{price.toLocaleString()}
                </span>
                <span className="text-xs text-[#6A6A6A]"> / month</span>
              </div>
              <Badge variant="ai" icon={<Sparkles className="w-3 h-3" />}>
                {vibeMatch.overallScore}% Vibe
              </Badge>
            </div>

            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[#6A6A6A]">Availability</span>
                <span className="font-semibold text-[#222222]">
                  {profile.roomInfo?.availableFrom || profile.moveInDate || 'Flexible'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6A6A6A]">Verification</span>
                <span
                  className={`font-semibold ${
                    profileVerified || listingVerified ? 'text-[#047857]' : 'text-[#6A6A6A]'
                  }`}
                >
                  {profileVerified || listingVerified ? 'Verified' : 'Standard'}
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              {connectionStatus === 'connected' ? (
                <Button variant="primary" fullWidth onClick={() => onMessage?.(profile)}>
                  Connected · Open Chat
                </Button>
              ) : connectionStatus === 'sent' ? (
                <Button variant="sage" fullWidth onClick={onCancelRequest}>
                  Request Sent (Tap to Cancel)
                </Button>
              ) : connectionStatus === 'received' ? (
                <Button variant="primary" fullWidth onClick={onAcceptRequest}>
                  Accept Request
                </Button>
              ) : (
                <Button variant="primary" fullWidth onClick={() => onConnect?.(profile)}>
                  Connect Now
                </Button>
              )}

              <Button
                variant="outline"
                fullWidth
                leftIcon={<MessageCircle className="w-4 h-4" />}
                onClick={() => onMessage?.(profile)}
              >
                Message {profile.displayName.split(' ')[0]}
              </Button>

              {isHasPlace && (
                <Button
                  variant="sage"
                  fullWidth
                  leftIcon={<Calendar className="w-4 h-4" />}
                  onClick={() => setShowVisitModal(true)}
                >
                  {existingVisit ? `Visit (${existingVisit.status})` : 'Schedule Visit'}
                </Button>
              )}
            </div>

            <button
              type="button"
              onClick={() => onToggleSave(profile.id)}
              className="w-full py-2 text-xs font-semibold text-[#6A6A6A] hover:text-[#FB7185] flex items-center justify-center gap-1.5 transition"
            >
              <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#FB7185] text-[#FB7185]' : ''}`} />
              <span>{isSaved ? 'Saved to favorites' : 'Save listing'}</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Mobile Fixed Bottom Action Bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E2E8F0] px-4 py-3 pb-safe flex items-center justify-between gap-3">
        <div>
          <span className="text-base font-extrabold text-[#222222]">₹{price.toLocaleString()}</span>
          <span className="text-[11px] text-[#6A6A6A] block">/ month</span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onMessage?.(profile)}
            leftIcon={<MessageCircle className="w-3.5 h-3.5" />}
          >
            Chat
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              if (connectionStatus === 'connected') onMessage?.(profile);
              else if (connectionStatus === 'received') onAcceptRequest?.();
              else if (connectionStatus === 'sent') onCancelRequest?.();
              else onConnect?.(profile);
            }}
          >
            {connectionStatus === 'connected'
              ? 'Connected'
              : connectionStatus === 'sent'
              ? 'Sent'
              : connectionStatus === 'received'
              ? 'Accept'
              : 'Connect'}
          </Button>
        </div>
      </div>

      {/* Modals */}
      <ScheduleVisitModal
        isOpen={showVisitModal}
        listingTitle={titleText}
        ownerName={profile.displayName}
        slots={profile.roomInfo?.visitSlots || []}
        onClose={() => setShowVisitModal(false)}
        onSubmit={(data) => onScheduleVisit?.(data)}
      />

      <ReportBlockModal
        isOpen={showSafetyModal}
        targetName={profile.displayName}
        targetType={isHasPlace ? 'listing' : 'profile'}
        onClose={() => setShowSafetyModal(false)}
        onReport={(reason, details) => {
          onReport?.(reason, details);
          setSafetyFeedback('Report submitted for moderation review. Thank you.');
        }}
        onBlock={() => onBlock?.()}
      />
    </div>
  );
}
