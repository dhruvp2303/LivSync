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
    if (score >= 80) return 'bg-emerald-500';
    if (score >= 65) return 'bg-blue-600';
    return 'bg-slate-400';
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
    <div className="min-h-screen bg-[#F4F7FA] pb-16 text-slate-900">
      {/* Top Hero Photo + Navigation */}
      <div className="bg-white border-b border-slate-200/80 pb-5">
        <div className="relative h-72 sm:h-80 bg-slate-100">
          {activePhoto ? (
            <img src={activePhoto} alt={titleText} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-blue-600 to-sky-500 flex flex-col items-center justify-center text-white">
              <div className="w-24 h-24 rounded-3xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center text-4xl font-extrabold">
                {profile.displayName.charAt(0).toUpperCase()}
              </div>
            </div>
          )}

          {/* Back, Report/Block & Heart Overlay */}
          <button
            onClick={onBack}
            className="absolute top-4 left-4 w-10 h-10 rounded-xl bg-white/95 backdrop-blur-md flex items-center justify-center text-slate-800 hover:bg-white shadow-sm transition"
            aria-label="Back"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="absolute top-4 right-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSafetyModal(true)}
              className="w-10 h-10 rounded-xl bg-white/95 backdrop-blur-md flex items-center justify-center text-slate-600 hover:text-rose-600 shadow-sm transition"
              aria-label="Report or block"
              title="Report or block"
            >
              <Flag className="w-4 h-4" />
            </button>

            <button
              onClick={() => onToggleSave(profile.id)}
              className="w-10 h-10 rounded-xl bg-white/95 backdrop-blur-md flex items-center justify-center shadow-sm hover:scale-105 transition"
              aria-label={isSaved ? 'Remove from saved' : 'Save'}
            >
              <Heart
                className={`w-5 h-5 ${isSaved ? 'fill-blue-600 text-blue-600' : 'text-slate-700'}`}
              />
            </button>
          </div>

          <div className="absolute bottom-3 left-4 flex flex-wrap gap-1.5">
            <span className="px-3 py-1 rounded-full bg-white/95 backdrop-blur-md text-xs font-bold text-slate-900 shadow-sm inline-flex items-center gap-1.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  vibeMatch.dealbreakerConflicts.length > 0 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
              />
              {vibeMatch.overallScore}% Compatibility • {vibeMatch.label}
            </span>
            {(profileVerified || listingVerified) && (
              <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold shadow-sm inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                {listingVerified
                  ? profile.roomInfo?.verificationLevel || 'Listing Verified'
                  : profile.verificationLevel || 'Contact Verified'}
              </span>
            )}
          </div>
        </div>

        {/* Thumbnail Strip */}
        {galleryImages.length > 1 && (
          <div className="px-4 sm:px-6 pt-3 flex gap-2 overflow-x-auto scrollbar-none">
            {galleryImages.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedPhotoIdx(idx)}
                className={`w-16 h-12 rounded-xl overflow-hidden border-2 shrink-0 transition ${
                  selectedPhotoIdx === idx
                    ? 'border-blue-600 ring-2 ring-blue-100'
                    : 'border-slate-200 opacity-75 hover:opacity-100'
                }`}
              >
                <img src={img} alt="Gallery thumb" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}

        {/* Title, Location & CTAs */}
        <div className="px-4 sm:px-6 pt-4">
          {safetyFeedback && (
            <div className="mb-3 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium">
              {safetyFeedback}
            </div>
          )}

          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                {titleText}
              </h1>
              <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{locationText}</span>
              </p>
              {showOcc && (
                <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                  <Briefcase className="w-3 h-3" />
                  <span>{profile.occupation}</span>
                </p>
              )}
            </div>
            {(showBudget || isHasPlace) && (
              <div className="text-right shrink-0">
                <span className="text-lg font-black text-blue-600">₹{price.toLocaleString()}</span>
                <span className="block text-[11px] text-slate-400">/ month</span>
              </div>
            )}
          </div>

          <div className={`grid ${isHasPlace ? 'grid-cols-3' : 'grid-cols-2'} gap-2 mt-4`}>
            <button
              type="button"
              onClick={() => onMessage?.(profile)}
              className="py-3 px-3 rounded-xl border border-blue-200 bg-white hover:bg-blue-50 text-blue-600 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>Message</span>
            </button>

            {isHasPlace && (
              <button
                type="button"
                onClick={() => setShowVisitModal(true)}
                className="py-3 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
              >
                <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
                <span>{existingVisit ? `Visit (${existingVisit.status})` : 'Schedule Visit'}</span>
              </button>
            )}

            {connectionStatus === 'connected' ? (
              <button
                type="button"
                onClick={() => onMessage?.(profile)}
                className="py-3 px-3 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
              >
                <Check className="w-4 h-4 shrink-0" />
                <span>Connected</span>
              </button>
            ) : connectionStatus === 'sent' ? (
              <button
                type="button"
                onClick={onCancelRequest}
                className="py-3 px-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 text-xs font-bold flex items-center justify-center gap-1.5 transition"
              >
                <Check className="w-4 h-4 shrink-0" />
                <span>Sent</span>
              </button>
            ) : connectionStatus === 'received' ? (
              <button
                type="button"
                onClick={onAcceptRequest}
                className="py-3 px-3 rounded-xl bg-[#1D7AFC] hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition active:scale-[0.98]"
              >
                <Check className="w-4 h-4 shrink-0" />
                <span>Accept</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onConnect?.(profile)}
                className="py-3 px-3 rounded-xl bg-[#1D7AFC] hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition active:scale-[0.98]"
              >
                <CalendarCheck className="w-4 h-4 shrink-0" />
                <span>Connect</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Detail Cards */}
      <div className="px-4 sm:px-6 space-y-4 mt-4">
        {/* Dealbreaker Alert Banner */}
        {vibeMatch.dealbreakerConflicts.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-1.5">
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
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-blue-900">
              <span>Room Visit Status: {existingVisit.status.toUpperCase()}</span>
              <span className="capitalize">{existingVisit.visitMode}</span>
            </div>
            <p className="text-xs text-blue-800">Slot: {existingVisit.proposedSlot}</p>
            {existingVisit.status === 'confirmed' && profile.roomInfo?.privateAddress ? (
              <p className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-2 mt-2">
                Confirmed Address: {profile.roomInfo.privateAddress}
              </p>
            ) : (
              <p className="text-[11px] text-blue-700 flex items-center gap-1 pt-1">
                <Lock className="w-3 h-3" />
                <span>Exact flat address unlocks after host confirmation.</span>
              </p>
            )}
          </div>
        )}

        {/* Complete Rent Breakdown (Feature 32) */}
        {isHasPlace && rentSummary && (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Receipt className="w-3.5 h-3.5 text-blue-600" />
                <span>Complete Rent Breakdown</span>
              </h2>
              <span className="text-xs font-extrabold text-blue-600">
                ₹{rentSummary.estimatedMonthlyTotal.toLocaleString()}/mo est.
              </span>
            </div>

            <div className="divide-y divide-slate-100 text-xs">
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">Monthly Base Rent</span>
                <span className="font-bold text-slate-900">
                  ₹{rentSummary.baseRent.toLocaleString()}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">Society Maintenance</span>
                <span className="font-semibold text-slate-800">
                  {rentSummary.maintenanceFee !== null
                    ? `₹${rentSummary.maintenanceFee.toLocaleString()}`
                    : 'Not specified by owner'}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">Utilities (Electricity / Water)</span>
                <span className="font-semibold text-slate-800">
                  {rentSummary.utilitiesFee !== null
                    ? `₹${rentSummary.utilitiesFee.toLocaleString()}`
                    : 'Not specified by owner'}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">Wi-Fi / Internet</span>
                <span className="font-semibold text-slate-800">
                  {rentSummary.internetFee !== null
                    ? `₹${rentSummary.internetFee.toLocaleString()}`
                    : 'Not specified by owner'}
                </span>
              </div>
              {rentSummary.otherCharges !== null && (
                <div className="py-2 flex justify-between">
                  <span className="text-slate-600">Other Recurring Charges</span>
                  <span className="font-semibold text-slate-800">
                    ₹{rentSummary.otherCharges.toLocaleString()}
                  </span>
                </div>
              )}
              <div className="py-2 flex justify-between">
                <span className="text-slate-600">Security Deposit (One-time)</span>
                <span className="font-semibold text-slate-800">
                  {rentSummary.deposit !== null
                    ? `₹${rentSummary.deposit.toLocaleString()}`
                    : 'Not specified by owner'}
                </span>
              </div>
              <div className="pt-2.5 flex justify-between font-bold text-slate-900">
                <span>Estimated Initial Move-In Cost</span>
                <span className="text-blue-600">
                  ₹{rentSummary.initialMoveInTotal.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Availability Calendar (Feature 33) */}
        {isHasPlace && profile.roomInfo && (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-2.5">
            <h2 className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-blue-600" />
              <span>Availability &amp; Stay Terms</span>
            </h2>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] text-slate-400 block">Available From</span>
                <span className="font-bold text-slate-900">
                  {profile.roomInfo.availableFromDate || profile.roomInfo.availableFrom || 'Immediate'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] text-slate-400 block">Occupied Until</span>
                <span className="font-bold text-slate-900">
                  {profile.roomInfo.occupiedUntilDate || 'Open'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] text-slate-400 block">Min Stay</span>
                <span className="font-bold text-slate-900">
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
                <div className="pt-2 border-t border-slate-100 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-800">{monthName}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setCalendarMonth(new Date(year, month - 1, 1))}
                        aria-label="Previous month"
                        className="p-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setCalendarMonth(new Date(year, month + 1, 1))}
                        aria-label="Next month"
                        className="p-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400">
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
                              ? 'bg-[#1D7AFC] text-white shadow-2xs'
                              : isOccupied
                              ? 'bg-slate-100 text-slate-400'
                              : 'bg-emerald-50 text-emerald-800 border border-emerald-200/70'
                          }`}
                        >
                          {day}
                        </span>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-3 text-[10px] text-slate-500 pt-0.5">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded bg-[#1D7AFC]" /> Move-in start
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded bg-emerald-100 border border-emerald-300" /> Available
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded bg-slate-200" /> Occupied
                    </span>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* Room Overview / About Me */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
          <h2 className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider mb-3">
            {isHasPlace ? 'Room Overview' : 'About Me'}
          </h2>
          <div className="grid grid-cols-2 gap-y-3.5 gap-x-4 text-xs">
            <div>
              <span className="text-[11px] text-slate-400 block">
                {isHasPlace ? 'Room & Bath' : 'Sleep Schedule'}
              </span>
              <span className="font-bold text-slate-900 capitalize">
                {isHasPlace
                  ? `${profile.roomInfo?.roomType || 'private'} • ${profile.roomInfo?.bathroomType || 'attached'} bath`
                  : profile.sleepSchedule.replace('-', ' ')}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block">
                {isHasPlace ? 'Furnishing' : 'Dietary'}
              </span>
              <span className="font-bold text-slate-900 capitalize">
                {isHasPlace
                  ? profile.roomInfo?.furnishing.replace('-', ' ')
                  : profile.foodPreference}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block">
                {isHasPlace ? 'Capacity' : 'Cleanliness'}
              </span>
              <span className="font-bold text-slate-900">
                {isHasPlace
                  ? `${profile.roomInfo?.currentOccupants}/${profile.roomInfo?.totalCapacity} occupied`
                  : `${profile.cleanliness} / 5`}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block">Work Style</span>
              <span className="font-bold text-slate-900 capitalize">
                {profile.workStyle.replace('-', ' ')}
              </span>
            </div>
          </div>
          <p className="mt-4 pt-3.5 border-t border-slate-100 text-xs sm:text-sm text-slate-600 leading-relaxed">
            {isHasPlace && profile.roomInfo?.description ? profile.roomInfo.description : profile.bio}
          </p>
        </div>

        {/* Amenities */}
        {isHasPlace && profile.roomInfo && profile.roomInfo.amenities.length > 0 && (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
            <h2 className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider mb-3">
              Amenities
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              {profile.roomInfo.amenities.map((amenity) => (
                <div
                  key={amenity}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/60 text-xs font-semibold text-slate-700"
                >
                  <Wifi className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="truncate">{amenity}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Posted By Host Card */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar
              src={profile.avatarUrl || undefined}
              name={profile.displayName}
              size="md"
              className="rounded-xl shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-slate-900 truncate">
                  {profile.displayName}
                </span>
                {profileVerified && <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
              </div>
              <p className="text-[11px] text-slate-500 truncate">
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
            className="px-3.5 py-2 rounded-xl bg-[#1D7AFC] hover:bg-blue-700 text-white text-xs font-bold shrink-0 transition"
          >
            Chat now
          </button>
        </div>

        {/* Advanced Compatibility Breakdown (Feature 27: Side-by-Side Comparison + Factor Bars) */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                Advanced Compatibility Breakdown
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {vibeMatch.recommendationReasons.join(' • ')}
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
          </div>

          {/* Side-by-Side Table */}
          <div className="rounded-xl border border-slate-200/80 overflow-hidden text-xs">
            <div className="grid grid-cols-3 bg-slate-50 px-3 py-2 font-bold text-slate-500 text-[10px] uppercase">
              <span>Factor</span>
              <span>You</span>
              <span>{profile.displayName.split(' ')[0]}</span>
            </div>
            <div className="divide-y divide-slate-100">
              {vibeMatch.sideBySideComparison.map((row) => (
                <div key={row.label} className="grid grid-cols-3 px-3 py-2 items-center gap-2">
                  <span className="font-semibold text-slate-700">{row.label}</span>
                  <span className="capitalize text-slate-600">{row.yours}</span>
                  <span
                    className={`capitalize font-semibold ${
                      row.status === 'match'
                        ? 'text-emerald-700'
                        : row.status === 'conflict'
                        ? 'text-rose-600'
                        : 'text-slate-700'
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
              <div key={factor.name} className="p-3 rounded-xl bg-slate-50 border border-slate-200/60">
                <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                  <span className="text-slate-800">{factor.name}</span>
                  <span className="text-slate-900 font-bold">{factor.score}%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${getScoreBar(factor.score)} rounded-full`}
                    style={{ width: `${factor.score}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5">{factor.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Complementary Strengths */}
        {vibeMatch.complementary.length > 0 && (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-2">
            <h2 className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
              Complementary Strengths
            </h2>
            {vibeMatch.complementary.map((strength, i) => (
              <div
                key={i}
                className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-50/70 border border-emerald-100 text-xs text-emerald-900"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-medium">{strength}</span>
              </div>
            ))}
          </div>
        )}

        {/* AI Compatibility Insights & Discussion Planner (Features 54 & 57) */}
        {currentUser && (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bot className="w-4 h-4 text-blue-600" />
                <span className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                  AI Insights &amp; Discussion Prep
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAiInsights((v) => !v)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                    showAiInsights
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-blue-50 text-blue-700 border-blue-200'
                  }`}
                >
                  Compatibility Insights
                </button>
                <button
                  type="button"
                  onClick={() => setShowDiscussionPlanner((v) => !v)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                    showDiscussionPlanner
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  Discussion Planner
                </button>
              </div>
            </div>

            {showAiInsights && aiInsights && (
              <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/80 space-y-2 text-xs animate-fade-in">
                <p className="font-bold text-slate-900">{aiInsights.summary}</p>
                <div>
                  <p className="text-[11px] font-bold text-emerald-800">Declared Strengths:</p>
                  <ul className="list-disc pl-4 text-slate-700 space-y-0.5 mt-0.5">
                    {aiInsights.evidenceStrengths.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-[11px] font-bold text-amber-800">Topics to Discuss:</p>
                  <ul className="list-disc pl-4 text-slate-700 space-y-0.5 mt-0.5">
                    {aiInsights.evidenceDifferences.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </div>
                <p className="text-[10px] text-slate-500 italic">{aiInsights.disclaimer}</p>
              </div>
            )}

            {showDiscussionPlanner && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs animate-fade-in">
                <p className="font-bold text-slate-900">
                  Suggested Roommate Checklist Before Move-in
                </p>
                <div className="space-y-1.5">
                  {discussionChecklist.map((topic) => (
                    <div
                      key={topic}
                      className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-slate-200/70"
                    >
                      <span className="text-slate-700">{topic}</span>
                      <button
                        type="button"
                        onClick={() => onMessage?.(profile, `Quick topic to align on: ${topic}`)}
                        className="px-2 py-1 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 text-[10px] font-bold shrink-0 inline-flex items-center gap-1"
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
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-2.5">
          <h2 className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
            Interests &amp; Pastimes
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {profile.interests.map((interest) => {
              const isMutual = candidate.mutualInterests.includes(interest);
              return (
                <span
                  key={interest}
                  className={`px-3 py-1 rounded-lg text-xs font-medium border ${
                    isMutual
                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  {isMutual && <span className="mr-1 text-blue-600 font-bold">•</span>}
                  {interest}
                </span>
              );
            })}
          </div>
        </div>

        {/* Similar Rooms (Feature 36) */}
        {similarRooms.length > 0 && (
          <div className="space-y-2.5">
            <h2 className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
              Similar Rooms Nearby
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {similarRooms.map((sim) => {
                const simPhoto = sim.profile.roomInfo?.photoUrls?.[0] || DEFAULT_ROOM_IMG;
                const simRent = sim.profile.roomInfo?.rentPerPerson ?? sim.profile.budget;
                return (
                  <button
                    key={sim.profile.id}
                    type="button"
                    onClick={() => onSelectSimilar?.(sim)}
                    className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden text-left shadow-2xs hover:border-blue-300 transition"
                  >
                    <img src={simPhoto} alt={sim.profile.city} className="w-full h-24 object-cover" />
                    <div className="p-2.5">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {sim.profile.roomInfo?.title || sim.profile.roomInfo?.locality}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">{sim.profile.city}</p>
                      <p className="text-xs font-extrabold text-blue-600 mt-1">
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
