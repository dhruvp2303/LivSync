import { useState, useRef } from 'react';
import {
  Sparkles,
  MapPin,
  Briefcase,
  Home,
  Search,
  RotateCcw,
  LogOut,
  ChevronRight,
  ChevronLeft,
  Zap,
  Moon,
  Utensils,
  CreditCard,
  Award,
  Compass,
  Check,
  ShieldCheck,
  Edit3,
  Save,
  Star,
  Camera,
  Trash2,
  PlusSquare,
  ListChecks,
  Bell,
  Heart,
  Users,
  Calendar,
  Lock,
  Eye,
  Ban,
  Sliders,
  X,
  Bot,
  BarChart2,
  Download,
  MessageSquarePlus,
  Shield,
} from 'lucide-react';
import type {
  DataRequestItem,
  DealbreakerSettings,
  ListingPerformanceMetric,
  PlatformRole,
  PrivacySettings,
  SubscriptionRecord,
  UserProfile,
  UserListingPost,
  VisitRequest,
} from '@/types';
import { Avatar } from '@/components/ui/Avatar';
import { VerificationModal } from '@/components/modals/VerificationModal';
import type { AuthPage, Page } from '@/types/navigation';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { uploadMediaImage } from '@/services/storageService';
import { saveUserProfileAndPreferences } from '@/services/liveDataService';
import { calculateProfileCompletion } from '@/utils/communityPhase4';

interface Props {
  currentUser: UserProfile;
  userListings?: UserListingPost[];
  visitRequests?: VisitRequest[];
  blockedUsers?: { id: string; name: string }[];
  unreadNotificationCount?: number;
  listingMetrics?: ListingPerformanceMetric[];
  subscription?: SubscriptionRecord;
  actorRole?: PlatformRole;
  dataRequests?: DataRequestItem[];
  onToggleListingStatus?: (id: string) => void;
  onEditListing?: (post: UserListingPost) => void;
  onDeleteListing?: (id: string) => void;
  onOpenCreatePost?: () => void;
  onOpenNotifications?: () => void;
  onOpenAIAssistant?: () => void;
  onOpenOperationsConsole?: () => void;
  onOpenFeedback?: () => void;
  onOpenSubscriptions?: () => void;
  onExportMyData?: () => void;
  onRequestDataDeletion?: () => void;
  onUpdateVisitStatus?: (visitId: string, status: VisitRequest['status']) => void;
  onSubmitVerification?: (
    entityType: 'profile' | 'listing',
    targetId: string,
    targetName: string,
    data: { verificationType: string; evidenceUrl: string; notes: string }
  ) => void;
  onUnblockUser?: (userId: string) => void;
  onUpdateUser: (updated: UserProfile) => void;
  onResetDemoData?: () => void;
  onNavigateAuth: (page: AuthPage) => void;
  onLogout?: () => Promise<void> | void;
  onNavigatePage?: (page: Page) => void;
  onOpenMyHome?: () => void;
}

export function ProfilePage({
  currentUser,
  userListings = [],
  visitRequests = [],
  blockedUsers = [],
  unreadNotificationCount = 0,
  listingMetrics = [],
  subscription,
  actorRole = 'user',
  dataRequests = [],
  onToggleListingStatus,
  onEditListing,
  onDeleteListing,
  onOpenCreatePost,
  onOpenNotifications,
  onOpenAIAssistant,
  onOpenOperationsConsole,
  onOpenFeedback,
  onOpenSubscriptions,
  onExportMyData,
  onRequestDataDeletion,
  onUpdateVisitStatus,
  onSubmitVerification,
  onUnblockUser,
  onUpdateUser,
  onResetDemoData,
  onNavigateAuth,
  onLogout,
  onNavigatePage,
  onOpenMyHome,
}: Props) {
  const { deleteCurrentAccount, signOut } = useAuth();
  const [subView, setSubView] = useState<'menu' | 'detail' | 'listings' | 'trust' | 'visits'>('menu');
  const [listingsTab, setListingsTab] = useState<'active' | 'draft'>('active');
  const [editing, setEditing] = useState(false);
  const [verifyTarget, setVerifyTarget] = useState<{
    entityType: 'profile' | 'listing';
    targetId: string;
    targetName: string;
    status: UserProfile['verificationStatus'];
    level?: string;
  } | null>(null);
  const [showPrivacyPreview, setShowPrivacyPreview] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [demoResetDone, setDemoResetDone] = useState(false);
  const [form, setForm] = useState({
    displayName: currentUser.displayName,
    city: currentUser.city,
    occupation: currentUser.occupation,
    bio: currentUser.bio,
    budget: currentUser.budget,
  });
  const [isPublic, setIsPublic] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('livsync_profile_visible');
      return saved ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const activeListings = userListings.filter((l) => l.status === 'active');
  const draftListings = userListings.filter((l) => l.status === 'draft');

  const handleToggleVisibility = async () => {
    const next = !isPublic;
    setIsPublic(next);
    setSaveError('');
    try {
      localStorage.setItem('livsync_profile_visible', JSON.stringify(next));
      if (!currentUser.isDemo) {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { error } = await supabase
            .from('profiles')
            .update({ is_visible: next })
            .eq('id', user.id);
          if (error) {
            setSaveError(error.message);
            setIsPublic(!next);
          }
        }
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to update visibility.');
      setIsPublic(!next);
    }
  };

  const handleSave = async () => {
    if (!form.displayName.trim()) {
      setSaveError('Display name is required.');
      return;
    }
    setSaveError('');
    setSaving(true);
    const updatedUser = {
      ...currentUser,
      displayName: form.displayName.trim(),
      city: form.city.trim(),
      occupation: form.occupation.trim(),
      bio: form.bio.trim(),
      budget: Number(form.budget) || currentUser.budget,
    };

    if (!currentUser.isDemo) {
      const { error } = await saveUserProfileAndPreferences(
        currentUser.id,
        updatedUser,
        isPublic
      );
      if (error) {
        setSaving(false);
        setSaveError(error);
        return;
      }
    }

    onUpdateUser(updatedUser);
    setSaving(false);
    setEditing(false);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSaveError('');
    setSaving(true);
    const { url, error } = await uploadMediaImage(file, {
      userId: currentUser.id,
      folder: 'avatars',
      isDemo: currentUser.isDemo,
    });
    if (error || !url) {
      setSaving(false);
      setSaveError(error || 'Failed to upload image.');
      return;
    }
    const updated = { ...currentUser, avatarUrl: url };
    if (!currentUser.isDemo) {
      const { error: dbErr } = await supabase
        .from('profiles')
        .update({ avatar_url: url })
        .eq('id', currentUser.id);
      if (dbErr) {
        setSaving(false);
        setSaveError(dbErr.message);
        return;
      }
    }
    onUpdateUser(updated);
    setSaving(false);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const handleRemoveAvatar = async () => {
    onUpdateUser({
      ...currentUser,
      avatarUrl: '',
    });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('profiles').update({ avatar_url: '' }).eq('id', user.id);
      }
    } catch (err) {
      console.warn(err);
    }
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  // ── MY LISTINGS VIEW ──
  if (subView === 'listings') {
    const shown = listingsTab === 'active' ? activeListings : draftListings;
    return (
      <div className="min-h-screen bg-[#F7F7F7] pb-28 text-[#222222]">
        <div className="px-4 sm:px-6 pt-5 pb-3 bg-white border-b border-[#EBEBEB]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setSubView('menu')}
                className="p-1.5 -ml-1.5 rounded-xl text-[#222222] hover:bg-[#F7F7F7]"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <h1 className="text-lg font-extrabold text-[#222222]">My listings</h1>
            </div>
            {onOpenCreatePost && (
              <button
                type="button"
                onClick={onOpenCreatePost}
                className="px-3.5 py-1.5 rounded-xl bg-[#FF385C] hover:bg-[#E00B41] text-white text-xs font-bold shadow-xs"
              >
                + New
              </button>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setListingsTab('active')}
              className={`py-2 rounded-xl text-xs font-bold transition ${
                listingsTab === 'active'
                  ? 'bg-[#FF385C] text-white shadow-[0_4px_12px_rgba(250,167,91,0.3)]'
                  : 'bg-[#F7F7F7] text-[#6A6A6A]'
              }`}
            >
              Active ({activeListings.length})
            </button>
            <button
              type="button"
              onClick={() => setListingsTab('draft')}
              className={`py-2 rounded-xl text-xs font-bold transition ${
                listingsTab === 'draft'
                  ? 'bg-[#FF385C] text-white shadow-[0_4px_12px_rgba(250,167,91,0.3)]'
                  : 'bg-[#F7F7F7] text-[#6A6A6A]'
              }`}
            >
              Draft ({draftListings.length})
            </button>
          </div>
        </div>

        <div className="px-4 sm:px-6 mt-4 space-y-3.5">
          {shown.length === 0 ? (
            <div className="bg-white rounded-[24px] p-10 text-center space-y-3 shadow-[0_10px_28px_rgba(24,22,20,0.05)]">
              <Home className="w-8 h-8 text-[#D6D3CB] mx-auto" />
              <p className="text-sm font-bold text-[#222222]">
                No {listingsTab} listings yet
              </p>
              <p className="text-xs text-[#6A6A6A]">
                Tap &ldquo;+ New&rdquo; or use the center + button to share a room, roommate post, or event.
              </p>
            </div>
          ) : (
            shown.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-[24px] overflow-hidden shadow-[0_10px_28px_rgba(24,22,20,0.05)]"
              >
                <div className="relative h-44 bg-[#F7F7F7]">
                  <img
                    src={item.photoUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[11px] font-bold text-[#FF385C] capitalize">
                    {item.type}
                  </span>
                  <div className="absolute top-3 right-3 flex gap-1.5">
                    {onEditListing && (
                      <button
                        type="button"
                        onClick={() => onEditListing(item)}
                        className="px-2.5 py-1 rounded-full bg-white/95 text-[11px] font-bold text-[#222222] shadow hover:bg-[#FFF1F3] hover:text-[#FF385C]"
                      >
                        Edit
                      </button>
                    )}
                    {onToggleListingStatus && (
                      <button
                        type="button"
                        onClick={() => onToggleListingStatus(item.id)}
                        className="px-2.5 py-1 rounded-full bg-white/95 text-[11px] font-bold text-[#222222] shadow hover:bg-[#FFF1F3] hover:text-[#FF385C]"
                      >
                        {item.status === 'active' ? 'Move to draft' : 'Publish'}
                      </button>
                    )}
                    {onDeleteListing && (
                      <button
                        type="button"
                        onClick={() => onDeleteListing(item.id)}
                        className="w-7 h-7 rounded-full bg-white/95 text-rose-600 flex items-center justify-center shadow hover:bg-rose-50"
                        title="Delete listing"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#222222]">{item.title}</h3>
                    {item.verificationStatus === 'approved' ? (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full shrink-0">
                        Verified
                      </span>
                    ) : item.verificationStatus === 'pending' ? (
                      <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full shrink-0">
                        Pending
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setVerifyTarget({
                            entityType: 'listing',
                            targetId: item.id,
                            targetName: item.title,
                            status: item.verificationStatus || 'unverified',
                            level: item.verificationLevel,
                          })
                        }
                        className="text-[10px] font-bold text-[#FF385C] bg-[#FFF1F3] hover:bg-[#FFD6DE]/60 px-2.5 py-0.5 rounded-full shrink-0"
                      >
                        Verify Listing
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-[#6A6A6A] flex items-center gap-1 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-[#FF385C]" />
                    <span>
                      {item.locality}, {item.city}
                    </span>
                  </p>
                  <p className="text-xs text-[#6A6A6A] mt-1 line-clamp-1">{item.description}</p>
                  <p className="text-xs font-extrabold text-[#FF385C] mt-2">
                    {item.price === 0 ? 'Free' : `₹${item.price.toLocaleString()} /month`}
                  </p>

                  {/* Listing Performance Analytics (Feature 61) */}
                  {(() => {
                    const m = listingMetrics.find((x) => x.listingId === item.id) || {
                      listingId: item.id,
                      views: currentUser.isDemo ? 42 : 0,
                      saves: currentUser.isDemo ? 9 : 0,
                      inquiries: currentUser.isDemo ? 3 : 0,
                    };
                    return (
                      <div className="mt-3 pt-2.5 border-t border-[#EBEBEB] grid grid-cols-3 gap-2 text-center text-[11px]">
                        <div className="p-1.5 rounded-xl bg-[#F7F7F7]">
                          <p className="font-extrabold text-[#222222]">{m.views}</p>
                          <p className="text-[10px] text-[#6A6A6A]">Views</p>
                        </div>
                        <div className="p-1.5 rounded-xl bg-[#F7F7F7]">
                          <p className="font-extrabold text-[#222222]">{m.saves}</p>
                          <p className="text-[10px] text-[#6A6A6A]">Saves</p>
                        </div>
                        <div className="p-1.5 rounded-xl bg-[#F7F7F7]">
                          <p className="font-extrabold text-[#FF385C]">{m.inquiries}</p>
                          <p className="text-[10px] text-[#6A6A6A]">Inquiries</p>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Delete Account Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#222222]/50 backdrop-blur-xs p-4">
            <div className="w-full max-w-sm bg-white rounded-3xl p-5 shadow-2xl space-y-3.5 animate-fade-in">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 text-rose-600">
                  <Trash2 className="w-4 h-4 shrink-0" />
                  <h3 className="text-sm font-extrabold text-[#222222]">
                    {currentUser.isDemo ? 'Log Demo Deletion Request?' : 'Permanently Delete Account?'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="p-1 rounded-full text-[#6A6A6A] hover:bg-[#F7F7F7] hover:text-[#222222]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-[#6A6A6A] leading-relaxed">
                {currentUser.isDemo
                  ? 'This records a sample deletion request in your Demo history without removing demo preview profiles.'
                  : 'This will permanently delete your LivSync profile, preferences, listings, and messages. This action cannot be undone.'}
              </p>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  disabled={deletingAccount}
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 py-2.5 rounded-xl bg-[#F7F7F7] hover:bg-[#EBEBEB] text-xs font-bold text-[#222222]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deletingAccount}
                  onClick={async () => {
                    setDeletingAccount(true);
                    if (!currentUser.isDemo) {
                      const { error } = await deleteCurrentAccount();
                      setDeletingAccount(false);
                      setShowDeleteConfirm(false);
                      if (!error) {
                        if (onLogout) await onLogout();
                        else onNavigateAuth('welcome');
                      } else {
                        setSaveError(error);
                      }
                    } else {
                      onRequestDataDeletion?.();
                      setDeletingAccount(false);
                      setShowDeleteConfirm(false);
                    }
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold"
                >
                  {deletingAccount
                    ? 'Deleting...'
                    : currentUser.isDemo
                    ? 'Confirm Log'
                    : 'Delete Forever'}
                </button>
              </div>
            </div>
          </div>
        )}

        {verifyTarget && (
          <VerificationModal
            isOpen={true}
            entityType={verifyTarget.entityType}
            targetName={verifyTarget.targetName}
            currentStatus={verifyTarget.status || 'unverified'}
            currentLevel={verifyTarget.level}
            userId={currentUser.id}
            isDemo={currentUser.isDemo}
            onClose={() => setVerifyTarget(null)}
            onSubmit={(data) =>
              onSubmitVerification?.(
                verifyTarget.entityType,
                verifyTarget.targetId,
                verifyTarget.targetName,
                data
              )
            }
          />
        )}
      </div>
    );
  }

  // ── TRUST, PRIVACY, VERIFICATION & DEALBREAKERS VIEW ──
  if (subView === 'trust') {
    const privacy: PrivacySettings = currentUser.privacySettings || {
      showExactAge: true,
      showOccupation: true,
      showBudget: true,
      hideExactAddress: true,
    };
    const dealbreakers: DealbreakerSettings = currentUser.dealbreakers || {
      strictNonSmoking: false,
      strictNoPets: false,
      strictBudgetCeiling: false,
      strictGenderMatch: false,
      strictMoveInWindow: false,
    };

    const updatePrivacy = async (key: keyof PrivacySettings) => {
      const next = { ...privacy, [key]: !privacy[key] };
      const updated = { ...currentUser, privacySettings: next };
      onUpdateUser(updated);
      if (!currentUser.isDemo) {
        await supabase
          .from('profiles')
          .update({ privacy_settings: next })
          .eq('id', currentUser.id);
      }
    };

    const updateDealbreaker = async (key: keyof DealbreakerSettings) => {
      const next = { ...dealbreakers, [key]: !dealbreakers[key] };
      const updated = { ...currentUser, dealbreakers: next };
      onUpdateUser(updated);
      if (!currentUser.isDemo) {
        await supabase
          .from('preferences')
          .update({ dealbreakers: next })
          .eq('user_id', currentUser.id);
      }
    };

    return (
      <div className="min-h-screen bg-[#F7F7F7] pb-28 text-[#222222]">
        <div className="px-4 sm:px-6 pt-5 pb-3 bg-white border-b border-[#EBEBEB] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSubView('menu')}
              className="p-1.5 -ml-1.5 rounded-xl text-[#222222] hover:bg-[#F7F7F7]"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-extrabold text-[#222222]">Trust, Privacy &amp; Filters</h1>
          </div>
          <button
            type="button"
            onClick={() => setShowPrivacyPreview(true)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FFF1F3] text-[#FF385C] text-xs font-bold"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview</span>
          </button>
        </div>

        <div className="px-4 sm:px-6 mt-4 space-y-5">
          {/* Profile Verification */}
          <div className="bg-white rounded-[24px] p-4 shadow-[0_10px_28px_rgba(24,22,20,0.05)] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#FF385C]" />
                <h2 className="text-sm font-bold text-[#222222]">Profile Verification</h2>
              </div>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full capitalize ${
                  currentUser.verificationStatus === 'approved'
                    ? 'bg-emerald-50 text-emerald-700'
                    : currentUser.verificationStatus === 'pending'
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-[#F7F7F7] text-[#6A6A6A]'
                }`}
              >
                {currentUser.verificationStatus || 'unverified'}
              </span>
            </div>
            <p className="text-xs text-[#6A6A6A]">
              Verify your contact or ID to display an explicit verification badge on Discover.
            </p>
            <button
              type="button"
              onClick={() =>
                setVerifyTarget({
                  entityType: 'profile',
                  targetId: currentUser.id,
                  targetName: currentUser.displayName,
                  status: currentUser.verificationStatus || 'unverified',
                  level: currentUser.verificationLevel,
                })
              }
              className="w-full py-2.5 rounded-xl bg-[#FF385C] hover:bg-[#E00B41] text-white text-xs font-bold shadow-[0_6px_16px_rgba(250,167,91,0.3)] transition"
            >
              {currentUser.verificationStatus === 'pending'
                ? 'Update Verification Submission'
                : 'Verify Profile'}
            </button>
          </div>

          {/* Privacy Controls */}
          <div className="bg-white rounded-[24px] p-4 shadow-[0_10px_28px_rgba(24,22,20,0.05)] space-y-3">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#FF385C]" />
              <h2 className="text-sm font-bold text-[#222222]">Privacy Controls</h2>
            </div>
            {(
              [
                ['showExactAge', 'Show my exact age on Discover cards'],
                ['showOccupation', 'Show my occupation publicly'],
                ['showBudget', 'Show my target monthly budget'],
                ['hideExactAddress', 'Hide exact street address until visit confirmed'],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="flex items-center justify-between py-1">
                <span className="text-xs text-[#222222] font-medium">{label}</span>
                <button
                  type="button"
                  onClick={() => updatePrivacy(key)}
                  className={`w-10 h-5 rounded-full transition-colors relative shrink-0 ${
                    privacy[key] ? 'bg-[#FF385C]' : 'bg-[#EBEBEB]'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-0.5 ${
                      privacy[key] ? 'translate-x-5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>

          {/* Move-in Date & Dealbreakers */}
          <div className="bg-white rounded-[24px] p-4 shadow-[0_10px_28px_rgba(24,22,20,0.05)] space-y-3">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#FF385C]" />
              <h2 className="text-sm font-bold text-[#222222]">
                Move-In Timing &amp; Match Dealbreakers
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[10px] font-bold uppercase text-[#6A6A6A] block mb-1">
                  Target Move-in Date
                </label>
                <input
                  type="date"
                  value={currentUser.moveInDate || ''}
                  onChange={(e) => onUpdateUser({ ...currentUser, moveInDate: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-xl border border-[#EBEBEB] text-xs outline-none focus:border-[#FF385C]"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-[#6A6A6A] block mb-1">
                  Stay Duration (mo)
                </label>
                <input
                  type="number"
                  min={1}
                  max={36}
                  value={currentUser.stayDurationMonths ?? 6}
                  onChange={(e) =>
                    onUpdateUser({ ...currentUser, stayDurationMonths: Number(e.target.value) })
                  }
                  className="w-full px-2.5 py-2 rounded-xl border border-[#EBEBEB] text-xs outline-none focus:border-[#FF385C]"
                />
              </div>
            </div>
            {(
              [
                ['strictNonSmoking', 'Dealbreaker: Strict non-smoker only'],
                ['strictNoPets', 'Dealbreaker: No pets allowed'],
                ['strictBudgetCeiling', 'Dealbreaker: Never exceed my monthly budget'],
                ['strictGenderMatch', 'Dealbreaker: Match preferred gender strictly'],
                ['strictMoveInWindow', 'Dealbreaker: Move-in within 30 days of my date'],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="flex items-center justify-between py-1">
                <span className="text-xs text-[#222222] font-medium">{label}</span>
                <button
                  type="button"
                  onClick={() => updateDealbreaker(key)}
                  className={`w-10 h-5 rounded-full transition-colors relative shrink-0 ${
                    dealbreakers[key] ? 'bg-[#FF385C]' : 'bg-[#EBEBEB]'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-0.5 ${
                      dealbreakers[key] ? 'translate-x-5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>

          {/* Blocked Users */}
          <div className="bg-white rounded-[24px] p-4 shadow-[0_10px_28px_rgba(24,22,20,0.05)] space-y-2.5">
            <div className="flex items-center gap-2">
              <Ban className="w-4 h-4 text-rose-600" />
              <h2 className="text-sm font-bold text-[#222222]">
                Blocked Users ({blockedUsers.length})
              </h2>
            </div>
            {blockedUsers.length === 0 ? (
              <p className="text-xs text-[#6A6A6A]">You have not blocked anyone.</p>
            ) : (
              blockedUsers.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-[#F7F7F7] text-xs"
                >
                  <span className="font-semibold text-[#222222]">{b.name}</span>
                  <button
                    type="button"
                    onClick={() => onUnblockUser?.(b.id)}
                    className="text-[#FF385C] font-bold hover:underline"
                  >
                    Unblock
                  </button>
                </div>
              ))
            )}
          </div>

            {/* Account & Data Management (Feature 63) */}
            <div className="bg-white rounded-[24px] p-4 shadow-[0_10px_28px_rgba(24,22,20,0.05)] space-y-3">
              <div>
                <h2 className="text-sm font-bold text-[#222222]">Account &amp; Data Management</h2>
                <p className="text-[11px] text-[#6A6A6A] mt-0.5">
                  Manage your data consent preferences, export your authorized history, or request
                  account deletion.
                </p>
              </div>
              <div className="space-y-2 py-2 border-y border-[#EBEBEB]">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="text-xs font-medium text-[#222222]">
                    Compatibility matching data consent
                  </span>
                  <input
                    type="checkbox"
                    defaultChecked={
                      typeof window === 'undefined' ||
                      localStorage.getItem('livsync_consent_matching') !== 'false'
                    }
                    onChange={(e) =>
                      localStorage.setItem('livsync_consent_matching', String(e.target.checked))
                    }
                    className="w-4 h-4 accent-[#FF385C] rounded"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="text-xs font-medium text-[#222222]">
                    Optional product analytics consent
                  </span>
                  <input
                    type="checkbox"
                    defaultChecked={
                      typeof window !== 'undefined' &&
                      localStorage.getItem('livsync_consent_analytics') === 'true'
                    }
                    onChange={(e) =>
                      localStorage.setItem('livsync_consent_analytics', String(e.target.checked))
                    }
                    className="w-4 h-4 accent-[#FF385C] rounded"
                  />
                </label>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => onExportMyData?.()}
                className="flex-1 py-2.5 px-3 rounded-xl bg-[#FFF1F3] hover:bg-[#FFD6DE]/60 text-[#FF385C] text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export My Data (JSON)</span>
              </button>
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="flex-1 py-2.5 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{currentUser.isDemo ? 'Log Deletion Request' : 'Delete Account & Data'}</span>
              </button>
            </div>

            {dataRequests.length > 0 && (
              <div className="pt-2 border-t border-[#EBEBEB] space-y-1 text-[11px]">
                <p className="font-bold text-[#6A6A6A]">Recent Data Requests:</p>
                {dataRequests.slice(0, 3).map((dr) => (
                  <div key={dr.id} className="flex items-center justify-between text-[#6A6A6A]">
                    <span className="capitalize">
                      {dr.requestType.replace('_', ' ')} — {dr.notes}
                    </span>
                    <span className="font-bold text-emerald-700 uppercase">{dr.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Privacy Preview Modal */}
        {showPrivacyPreview && (
          <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#222222]/45 p-4">
            <div className="w-full max-w-sm bg-white rounded-[28px] p-5 shadow-2xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#6A6A6A]">
                  Public Card Preview
                </span>
                <button type="button" onClick={() => setShowPrivacyPreview(false)}>
                  <X className="w-4 h-4 text-[#6A6A6A]" />
                </button>
              </div>
              <div className="p-4 rounded-2xl bg-[#F7F7F7] space-y-2">
                <div className="flex items-center gap-3">
                  <Avatar
                    src={currentUser.avatarUrl || undefined}
                    name={currentUser.displayName}
                    size="md"
                    className="rounded-full"
                  />
                  <div>
                    <p className="text-sm font-bold text-[#222222]">
                      {privacy.showExactAge
                        ? `${currentUser.displayName}, ${currentUser.age}`
                        : currentUser.displayName}
                    </p>
                    <p className="text-xs text-[#6A6A6A]">
                      {privacy.showOccupation
                        ? `${currentUser.city} • ${currentUser.occupation}`
                        : currentUser.city}
                    </p>
                  </div>
                </div>
                <p className="text-xs font-bold text-[#FF385C]">
                  {privacy.showBudget
                    ? `Budget: ₹${currentUser.budget.toLocaleString()}/mo`
                    : 'Budget hidden'}
                </p>
                <p className="text-[11px] text-[#6A6A6A]">
                  {privacy.hideExactAddress
                    ? 'Exact street address hidden until visit confirmation'
                    : 'Address visible'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Delete Account Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#222222]/50 backdrop-blur-xs p-4">
            <div className="w-full max-w-sm bg-white rounded-3xl p-5 shadow-2xl space-y-3.5 animate-fade-in">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 text-rose-600">
                  <Trash2 className="w-4 h-4 shrink-0" />
                  <h3 className="text-sm font-extrabold text-[#222222]">
                    {currentUser.isDemo ? 'Log Demo Deletion Request?' : 'Permanently Delete Account?'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="p-1 rounded-full text-[#6A6A6A] hover:bg-[#F7F7F7] hover:text-[#222222]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-[#6A6A6A] leading-relaxed">
                {currentUser.isDemo
                  ? 'This records a sample deletion request in your Demo history without removing demo preview profiles.'
                  : 'This will permanently delete your LivSync profile, preferences, listings, and messages. This action cannot be undone.'}
              </p>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  disabled={deletingAccount}
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 py-2.5 rounded-xl bg-[#F7F7F7] hover:bg-[#EBEBEB] text-xs font-bold text-[#222222]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deletingAccount}
                  onClick={async () => {
                    setDeletingAccount(true);
                    if (!currentUser.isDemo) {
                      const { error } = await deleteCurrentAccount();
                      setDeletingAccount(false);
                      setShowDeleteConfirm(false);
                      if (!error) {
                        if (onLogout) await onLogout();
                        else onNavigateAuth('welcome');
                      } else {
                        setSaveError(error);
                      }
                    } else {
                      onRequestDataDeletion?.();
                      setDeletingAccount(false);
                      setShowDeleteConfirm(false);
                    }
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold"
                >
                  {deletingAccount
                    ? 'Deleting...'
                    : currentUser.isDemo
                    ? 'Confirm Log'
                    : 'Delete Forever'}
                </button>
              </div>
            </div>
          </div>
        )}

        {verifyTarget && (
          <VerificationModal
            isOpen={true}
            entityType={verifyTarget.entityType}
            targetName={verifyTarget.targetName}
            currentStatus={verifyTarget.status || 'unverified'}
            currentLevel={verifyTarget.level}
            userId={currentUser.id}
            isDemo={currentUser.isDemo}
            onClose={() => setVerifyTarget(null)}
            onSubmit={(data) =>
              onSubmitVerification?.(
                verifyTarget.entityType,
                verifyTarget.targetId,
                verifyTarget.targetName,
                data
              )
            }
          />
        )}
      </div>
    );
  }

  // ── ROOM VISITS MANAGEMENT VIEW ──
  if (subView === 'visits') {
    return (
      <div className="min-h-screen bg-[#F7F7F7] pb-28 text-[#222222]">
        <div className="px-4 sm:px-6 pt-5 pb-3 bg-white border-b border-[#EBEBEB] flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSubView('menu')}
            className="p-1.5 -ml-1.5 rounded-xl text-[#222222] hover:bg-[#F7F7F7]"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-extrabold text-[#222222]">Scheduled Room Visits</h1>
        </div>

        <div className="px-4 sm:px-6 mt-4 space-y-3">
          {visitRequests.length === 0 ? (
            <div className="bg-white rounded-[24px] p-10 text-center space-y-2 shadow-[0_10px_28px_rgba(24,22,20,0.05)]">
              <Calendar className="w-8 h-8 text-[#D6D3CB] mx-auto" />
              <p className="text-sm font-bold text-[#222222]">No scheduled room visits yet</p>
              <p className="text-xs text-[#6A6A6A]">
                Open any Room listing and tap &ldquo;Schedule Visit&rdquo; to book an in-person or virtual tour.
              </p>
            </div>
          ) : (
            visitRequests.map((v) => {
              const isOwner = v.ownerId === currentUser.id;
              return (
                <div
                  key={v.id}
                  className="bg-white rounded-[24px] p-4 space-y-2.5 shadow-[0_10px_28px_rgba(24,22,20,0.05)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-[#222222]">{v.listingTitle}</h3>
                      <p className="text-xs text-[#6A6A6A]">
                        {isOwner ? `Requested by ${v.requesterName}` : `Host: ${v.ownerName}`} •{' '}
                        <span className="capitalize">{v.visitMode}</span>
                      </p>
                    </div>
                    <span
                      className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                        v.status === 'confirmed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : v.status === 'rejected' || v.status === 'cancelled'
                          ? 'bg-rose-50 text-rose-600'
                          : 'bg-[#FFF1F3] text-[#FF385C]'
                      }`}
                    >
                      {v.status}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#FF385C]">{v.proposedSlot}</p>
                  {v.note && <p className="text-xs text-[#6A6A6A]">&ldquo;{v.note}&rdquo;</p>}

                  {v.status === 'pending' && (
                    <div className="flex gap-2 pt-1">
                      {isOwner ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onUpdateVisitStatus?.(v.id, 'confirmed')}
                            className="flex-1 py-2 rounded-xl bg-[#FF385C] hover:bg-[#E00B41] text-white text-xs font-bold"
                          >
                            Confirm Visit
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateVisitStatus?.(v.id, 'rejected')}
                            className="px-4 py-2 rounded-xl bg-[#F7F7F7] text-xs font-semibold text-[#222222]"
                          >
                            Decline
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onUpdateVisitStatus?.(v.id, 'cancelled')}
                          className="px-4 py-2 rounded-xl bg-[#F7F7F7] text-xs font-semibold text-rose-600"
                        >
                          Cancel Request
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  // ── PROFILE MENU VIEW ──
  if (subView === 'menu') {
    return (
      <div className="min-h-screen bg-[#F7F7F7] pb-28 text-[#222222]">
        <div className="px-4 sm:px-6 pt-5 space-y-5">
          {/* Page Header Strip */}
          <div className="flex items-center justify-between">
            <span className="text-base font-extrabold text-[#222222] tracking-tight">
              My Account
            </span>
            <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-white shadow-[0_4px_12px_rgba(24,22,20,0.04)] text-[#6A6A6A]">
              {currentUser.intent === 'has-place' ? 'Room Host' : 'Looking for Room'}
            </span>
          </div>

          {/* Top User Card */}
          <div className="bg-white rounded-[26px] p-5 shadow-[0_10px_28px_rgba(24,22,20,0.05)] flex items-center gap-4">
            <Avatar
              src={currentUser.avatarUrl || undefined}
              name={currentUser.displayName}
              size="xl"
              className="rounded-full shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-base sm:text-lg font-extrabold text-[#222222] truncate">
                  {currentUser.displayName}
                </h1>
                <ShieldCheck className="w-4 h-4 text-[#FF385C] shrink-0" />
              </div>
              <p className="text-xs text-[#6A6A6A] truncate">
                {currentUser.email || `${currentUser.city} • ${currentUser.occupation}`}
              </p>
              <button
                type="button"
                onClick={() => setSubView('detail')}
                className="mt-2.5 px-4 py-1.5 rounded-xl bg-[#FFF1F3] hover:bg-[#FFD6DE]/60 text-[#FF385C] text-xs font-bold transition"
              >
                View profile
              </button>
            </div>
          </div>

          {/* Profile Completion Progress (Feature 45) */}
          {(() => {
            const progress = calculateProfileCompletion(currentUser);
            const jumpToAction = () => {
              if (!progress.nextRecommended) return;
              const target = progress.nextRecommended.actionTarget;
              if (target === 'edit-profile') {
                setSubView('detail');
                setEditing(true);
              } else if (target === 'trust-dealbreakers') setSubView('trust');
              else if (target === 'vibe-quiz') onNavigateAuth('vibe-quiz');
              else onOpenCreatePost?.();
            };

            return (
              <div className="bg-white rounded-[24px] p-4 shadow-[0_10px_28px_rgba(24,22,20,0.05)] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-xs font-extrabold text-[#222222]">
                      Profile Completion ({progress.percent}%)
                    </h2>
                    <p className="text-[11px] text-[#6A6A6A]">
                      {progress.completedCount} of {progress.totalCount} optional &amp; lifestyle sections filled
                    </p>
                  </div>
                  <span className="text-[11px] font-extrabold text-[#FF385C]">
                    {progress.percent === 100 ? 'Complete ✓' : 'Optional'}
                  </span>
                </div>

                <div className="h-2 rounded-full bg-[#F7F7F7] overflow-hidden">
                  <div
                    className="h-full bg-[#FF385C] rounded-full transition-all duration-300"
                    style={{ width: `${progress.percent}%` }}
                  />
                </div>

                {progress.nextRecommended && (
                  <div className="flex items-center justify-between gap-3 pt-0.5">
                    <p className="text-[11px] text-[#6A6A6A] leading-snug">
                      <strong>Next tip:</strong> {progress.nextRecommended.label} —{' '}
                      {progress.nextRecommended.benefit}
                    </p>
                    <button
                      type="button"
                      onClick={jumpToAction}
                      className="px-3 py-1.5 rounded-xl bg-[#FFF1F3] hover:bg-[#FFD6DE]/60 text-[#FF385C] text-[11px] font-bold shrink-0"
                    >
                      Open
                    </button>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Menu List */}
          <div className="bg-white rounded-[26px] shadow-[0_10px_28px_rgba(24,22,20,0.05)] divide-y divide-[#EBEBEB] overflow-hidden">
            <button
              type="button"
              onClick={() => onNavigatePage?.('discover')}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F7F7F7] transition text-left"
            >
              <div className="flex items-center gap-3">
                <Search className="w-4 h-4 text-[#6A6A6A]" />
                <span className="text-sm font-medium text-[#222222]">Explore Discover</span>
              </div>
              <ChevronRight className="w-4 h-4 text-[#B8B6B0]" />
            </button>

            <button
              type="button"
              onClick={() => onOpenCreatePost?.()}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F7F7F7] transition text-left"
            >
              <div className="flex items-center gap-3">
                <PlusSquare className="w-4 h-4 text-[#6A6A6A]" />
                <span className="text-sm font-medium text-[#222222]">Add your post</span>
              </div>
              <ChevronRight className="w-4 h-4 text-[#B8B6B0]" />
            </button>

            <button
              type="button"
              onClick={() => setSubView('listings')}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F7F7F7] transition text-left"
            >
              <div className="flex items-center gap-3">
                <ListChecks className="w-4 h-4 text-[#6A6A6A]" />
                <span className="text-sm font-medium text-[#222222]">My listings</span>
              </div>
              <div className="flex items-center gap-2">
                {userListings.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#FFF1F3] text-[#FF385C] text-[11px] font-bold">
                    {userListings.length}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-[#B8B6B0]" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSubView('visits')}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F7F7F7] transition text-left"
            >
              <div className="flex items-center gap-3">
                <Calendar className="w-4 h-4 text-[#6A6A6A]" />
                <span className="text-sm font-medium text-[#222222]">Scheduled room visits</span>
              </div>
              <div className="flex items-center gap-2">
                {visitRequests.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#FFF1F3] text-[#FF385C] text-[11px] font-bold">
                    {visitRequests.length}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-[#B8B6B0]" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSubView('trust')}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F7F7F7] transition text-left"
            >
              <div className="flex items-center gap-3">
                <Lock className="w-4 h-4 text-[#6A6A6A]" />
                <span className="text-sm font-medium text-[#222222]">
                  Trust, Verification &amp; Privacy
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-[#B8B6B0]" />
            </button>

            <button
              type="button"
              onClick={() => onOpenNotifications?.()}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F7F7F7] transition text-left"
            >
              <div className="flex items-center gap-3">
                <Bell className="w-4 h-4 text-[#6A6A6A]" />
                <span className="text-sm font-medium text-[#222222]">
                  Smart Notification Center
                </span>
              </div>
              <div className="flex items-center gap-2">
                {unreadNotificationCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#FF385C] text-white text-[11px] font-bold">
                    {unreadNotificationCount}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-[#B8B6B0]" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => (onOpenMyHome ? onOpenMyHome() : onNavigatePage?.('groups'))}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F7F7F7] transition text-left"
            >
              <div className="flex items-center gap-3">
                <Home className="w-4 h-4 text-[#E00B41]" />
                <span className="text-sm font-medium text-[#222222]">
                  My Home (Expenses, Chores &amp; Agreement)
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-[#B8B6B0]" />
            </button>

            <button
              type="button"
              onClick={() => onNavigatePage?.('groups')}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F7F7F7] transition text-left"
            >
              <div className="flex items-center gap-3">
                <Users className="w-4 h-4 text-[#6A6A6A]" />
                <span className="text-sm font-medium text-[#222222]">
                  Community Feed, Polls &amp; Groups
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-[#B8B6B0]" />
            </button>

            <button
              type="button"
              onClick={() => onNavigatePage?.('saved')}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F7F7F7] transition text-left"
            >
              <div className="flex items-center gap-3">
                <Heart className="w-4 h-4 text-[#6A6A6A]" />
                <span className="text-sm font-medium text-[#222222]">Saved</span>
              </div>
              <ChevronRight className="w-4 h-4 text-[#B8B6B0]" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateAuth('vibe-quiz')}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F7F7F7] transition text-left"
            >
              <div className="flex items-center gap-3">
                <Sparkles className="w-4 h-4 text-[#6A6A6A]" />
                <span className="text-sm font-medium text-[#222222]">Vibe Quiz &amp; Preferences</span>
              </div>
              <ChevronRight className="w-4 h-4 text-[#B8B6B0]" />
            </button>

            <button
              type="button"
              onClick={() => onNavigateAuth('intent-select')}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F7F7F7] transition text-left"
            >
              <div className="flex items-center gap-3">
                <Bell className="w-4 h-4 text-[#6A6A6A]" />
                <span className="text-sm font-medium text-[#222222]">Switch Living Intent</span>
              </div>
              <ChevronRight className="w-4 h-4 text-[#B8B6B0]" />
            </button>

            {/* Visibility Toggle Row */}
            <div className="px-4 py-3.5 flex items-center justify-between">
              <span className="text-sm font-medium text-[#222222]">
                Allow others to see your profile
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={isPublic}
                aria-label="Allow others to see your profile"
                onClick={handleToggleVisibility}
                className={`w-11 h-6 rounded-full transition-colors relative shrink-0 ${
                  isPublic ? 'bg-[#FF385C]' : 'bg-[#EBEBEB]'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white transition-transform absolute top-0.5 shadow-sm ${
                    isPublic ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onOpenAIAssistant?.()}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F7F7F7] transition text-left"
            >
              <div className="flex items-center gap-3">
                <Bot className="w-4 h-4 text-[#E00B41]" />
                <span className="text-sm font-medium text-[#222222]">LivSync AI Assistant</span>
              </div>
              <ChevronRight className="w-4 h-4 text-[#B8B6B0]" />
            </button>

            <button
              type="button"
              onClick={() => onOpenSubscriptions?.()}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F7F7F7] transition text-left"
            >
              <div className="flex items-center gap-3">
                <CreditCard className="w-4 h-4 text-[#6A6A6A]" />
                <span className="text-sm font-medium text-[#222222]">Plans &amp; Subscription</span>
              </div>
              <div className="flex items-center gap-2">
                {subscription && (
                  <span className="px-2 py-0.5 rounded-full bg-[#F7F7F7] text-[#222222] text-[10px] font-bold uppercase">
                    {subscription.planId.replace('_', ' ')}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-[#B8B6B0]" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenFeedback?.()}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F7F7F7] transition text-left"
            >
              <div className="flex items-center gap-3">
                <MessageSquarePlus className="w-4 h-4 text-[#6A6A6A]" />
                <span className="text-sm font-medium text-[#222222]">Feedback &amp; Suggestions</span>
              </div>
              <ChevronRight className="w-4 h-4 text-[#B8B6B0]" />
            </button>

            {(currentUser.isDemo || actorRole === 'admin' || actorRole === 'moderator') && (
              <button
                type="button"
                onClick={() => onOpenOperationsConsole?.()}
                className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F7F7F7] transition text-left"
              >
                <div className="flex items-center gap-3">
                  <Shield className="w-4 h-4 text-[#6A6A6A]" />
                  <span className="text-sm font-medium text-[#222222]">
                    Admin, Moderation &amp; Analytics
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <BarChart2 className="w-3.5 h-3.5 text-[#E00B41]" />
                  <ChevronRight className="w-4 h-4 text-[#B8B6B0]" />
                </div>
              </button>
            )}

            {currentUser.isDemo && onResetDemoData && (
              <button
                type="button"
                onClick={() => {
                  onResetDemoData();
                  setDemoResetDone(true);
                  setTimeout(() => setDemoResetDone(false), 2000);
                }}
                className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F7F7F7] transition text-left"
              >
                <div className="flex items-center gap-3">
                  <RotateCcw className="w-4 h-4 text-[#FF385C]" />
                  <span className="text-sm font-medium text-[#222222]">Reset Demo Sandbox</span>
                </div>
                <span className="text-xs font-bold text-[#FF385C]">
                  {demoResetDone ? 'Reset ✓' : 'Restore defaults'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={async () => {
                if (onLogout) {
                  await onLogout();
                } else {
                  await signOut();
                  onNavigateAuth('welcome');
                }
              }}
              className="w-full px-4 py-3.5 flex items-center gap-3 hover:bg-[#F7F7F7] transition text-left text-[#6A6A6A]"
            >
              <LogOut className="w-4 h-4 text-[#6A6A6A]" />
              <span className="text-sm font-medium">
                {currentUser.isDemo ? 'Exit Demo Mode' : 'Log out'}
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── FULL PROFILE & EDIT VIEW ──
  return (
    <div className="min-h-screen bg-[#F7F7F7] pb-28 text-[#222222]">
      {/* Hero Banner */}
      <div className="relative h-44 bg-gradient-to-br from-[#FF385C] via-[#E00B41] to-[#FF385C] flex items-start justify-between px-5 pt-5 shadow-sm">
        <button
          type="button"
          onClick={() => setSubView('menu')}
          className="px-3.5 py-1.5 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md text-white text-xs font-semibold border border-white/30 flex items-center gap-1 transition"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Menu</span>
        </button>

        <button
          onClick={() => onNavigateAuth('vibe-quiz')}
          className="px-3.5 py-1.5 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md text-white text-xs font-semibold border border-white/30 flex items-center gap-1.5 transition-all shadow-sm"
        >
          <Sparkles className="w-3.5 h-3.5 text-white" />
          <span>Retake Quiz</span>
        </button>
      </div>

      {/* User Info Header */}
      <div className="px-5 -mt-12 relative z-10 max-w-4xl mx-auto">
        <div className="flex items-end justify-between">
          <div className="flex items-end gap-3">
            <div
              className="relative group cursor-pointer"
              onClick={() => photoInputRef.current?.click()}
              title="Click to upload/change profile picture"
            >
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarFileChange}
                className="hidden"
              />
              <Avatar
                src={currentUser.avatarUrl || undefined}
                name={currentUser.displayName}
                size="3xl"
                className="rounded-3xl border-4 border-white shadow-lg"
              />
              <span className="absolute bottom-1 right-1 w-7 h-7 rounded-lg bg-[#363E47] text-white flex items-center justify-center border-2 border-white shadow-sm">
                <Camera className="w-3.5 h-3.5" />
              </span>
            </div>

            <div className="mb-2 flex flex-col gap-1">
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#FFF1F3] hover:bg-[#FFD6DE]/60 text-[#FF385C] text-[11px] font-bold transition w-fit"
              >
                <Camera className="w-3 h-3" />
                <span>{currentUser.avatarUrl ? 'Change Photo' : 'Add Photo'}</span>
              </button>
              {currentUser.avatarUrl && (
                <button
                  type="button"
                  onClick={handleRemoveAvatar}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[#6A6A6A] hover:text-rose-600 text-[11px] font-medium transition w-fit"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Use Initial</span>
                </button>
              )}
            </div>
          </div>

          <button
            disabled={saving}
            onClick={() => (editing ? handleSave() : setEditing(true))}
            className="px-4 py-2 rounded-xl bg-[#363E47] hover:bg-[#282E35] disabled:opacity-60 text-white text-xs font-bold transition-all shadow-[0_6px_16px_rgba(54,62,71,0.22)] flex items-center gap-1.5"
          >
            {editing ? (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save'}</span>
              </>
            ) : (
              <>
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit</span>
              </>
            )}
          </button>
        </div>

        {saveError && (
          <div className="mt-3 p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-medium text-center shadow-sm">
            {saveError}
          </div>
        )}

        {savedSuccess && (
          <div className="mt-3 p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-medium text-center shadow-sm">
            Profile updated successfully
          </div>
        )}

        <div className="mt-4">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-[#222222] tracking-tight">
              {currentUser.displayName}
            </h1>
            <span className="text-[#6A6A6A] text-lg font-medium">, {currentUser.age}</span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
              <ShieldCheck className="w-3 h-3" /> Verified
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF1F3] text-[#FF385C] text-xs font-bold">
              {currentUser.intent === 'has-place' ? (
                <>
                  <Home className="w-3.5 h-3.5 text-[#E00B41]" />
                  <span>Has a Place</span>
                </>
              ) : (
                <>
                  <Search className="w-3.5 h-3.5 text-[#E00B41]" />
                  <span>Seeking a Room</span>
                </>
              )}
            </span>
            <span className="text-xs text-[#6A6A6A] flex items-center gap-1 font-medium bg-white px-3 py-1 rounded-full shadow-[0_4px_12px_rgba(24,22,20,0.04)]">
              <MapPin className="w-3.5 h-3.5 text-[#FF385C]" />
              <span>{currentUser.city}</span>
            </span>
            <span className="text-xs text-[#6A6A6A] flex items-center gap-1 font-medium bg-white px-3 py-1 rounded-full shadow-[0_4px_12px_rgba(24,22,20,0.04)]">
              <Briefcase className="w-3.5 h-3.5 text-[#6A6A6A]" />
              <span>{currentUser.occupation}</span>
            </span>
          </div>

          {editing ? (
            <div className="mt-4 space-y-3 bg-white p-5 rounded-[24px] shadow-[0_10px_28px_rgba(24,22,20,0.05)]">
              <div>
                <label className="text-xs font-semibold text-[#6A6A6A] block mb-1">Display Name</label>
                <input
                  type="text"
                  value={form.displayName}
                  onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EBEBEB] bg-[#F7F7F7] text-[#222222] text-sm focus:outline-none focus:ring-2 focus:ring-[#FFF1F3] focus:border-[#FF385C]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#6A6A6A] block mb-1">City</label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EBEBEB] bg-[#F7F7F7] text-[#222222] text-sm focus:outline-none focus:ring-2 focus:ring-[#FFF1F3] focus:border-[#FF385C]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#6A6A6A] block mb-1">Occupation</label>
                <input
                  type="text"
                  value={form.occupation}
                  onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EBEBEB] bg-[#F7F7F7] text-[#222222] text-sm focus:outline-none focus:ring-2 focus:ring-[#FFF1F3] focus:border-[#FF385C]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#6A6A6A] block mb-1">Bio</label>
                <textarea
                  rows={3}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EBEBEB] bg-[#F7F7F7] text-[#222222] text-sm focus:outline-none focus:ring-2 focus:ring-[#FFF1F3] focus:border-[#FF385C]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#6A6A6A] block mb-1">Monthly Budget (₹)</label>
                <input
                  type="number"
                  value={form.budget}
                  onChange={(e) => setForm({ ...form, budget: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EBEBEB] bg-[#F7F7F7] text-[#222222] text-sm focus:outline-none focus:ring-2 focus:ring-[#FFF1F3] focus:border-[#FF385C]"
                />
              </div>
            </div>
          ) : (
            <p className="mt-3 text-[#6A6A6A] text-sm leading-relaxed max-w-2xl bg-white p-4 rounded-[24px] shadow-[0_8px_22px_rgba(24,22,20,0.04)]">
              {currentUser.bio || 'No bio added yet.'}
            </p>
          )}
        </div>
      </div>

      {/* Vibe DNA Grid */}
      <div className="px-5 mt-6 max-w-4xl mx-auto">
        <h2 className="text-xs font-bold tracking-wider uppercase text-[#6A6A6A] mb-3">
          Your Lifestyle Profile
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-[22px] bg-white shadow-[0_8px_22px_rgba(24,22,20,0.04)]">
            <div className="w-8 h-8 rounded-lg bg-[#FFF1F3] flex items-center justify-center text-[#E00B41] mb-2">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="text-[11px] font-semibold text-[#6A6A6A] uppercase tracking-wider">Personality</div>
            <div className="text-sm font-bold capitalize text-[#222222] mt-0.5">
              {currentUser.personality}
            </div>
          </div>

          <div className="p-4 rounded-[22px] bg-white shadow-[0_8px_22px_rgba(24,22,20,0.04)]">
            <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600 mb-2">
              <Zap className="w-4 h-4" />
            </div>
            <div className="text-[11px] font-semibold text-[#6A6A6A] uppercase tracking-wider">Energy Level</div>
            <div className="text-sm font-bold capitalize text-[#222222] mt-0.5">
              {currentUser.energyLevel}
            </div>
          </div>

          <div className="p-4 rounded-[22px] bg-white shadow-[0_8px_22px_rgba(24,22,20,0.04)]">
            <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-[#363E47] mb-2">
              <Moon className="w-4 h-4" />
            </div>
            <div className="text-[11px] font-semibold text-[#6A6A6A] uppercase tracking-wider">Sleep Schedule</div>
            <div className="text-sm font-bold capitalize text-[#222222] mt-0.5">
              {currentUser.sleepSchedule.replace('-', ' ')}
            </div>
          </div>

          <div className="p-4 rounded-[22px] bg-white shadow-[0_8px_22px_rgba(24,22,20,0.04)]">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600 mb-2">
              <Star className="w-4 h-4" />
            </div>
            <div className="text-[11px] font-semibold text-[#6A6A6A] uppercase tracking-wider">Cleanliness</div>
            <div className="text-sm font-bold text-[#222222] mt-0.5 flex items-center gap-1">
              <span>{currentUser.cleanliness} / 5</span>
              <span className="text-xs text-[#6A6A6A] font-normal">
                ({currentUser.cleanliness >= 4 ? 'Very Tidy' : currentUser.cleanliness === 3 ? 'Balanced' : 'Casual'})
              </span>
            </div>
          </div>

          <div className="p-4 rounded-[22px] bg-white shadow-[0_8px_22px_rgba(24,22,20,0.04)]">
            <div className="w-8 h-8 rounded-lg bg-rose-50 flex items-center justify-center text-rose-600 mb-2">
              <Utensils className="w-4 h-4" />
            </div>
            <div className="text-[11px] font-semibold text-[#6A6A6A] uppercase tracking-wider">Food Preference</div>
            <div className="text-sm font-bold capitalize text-[#222222] mt-0.5">
              {currentUser.foodPreference}
            </div>
          </div>

          <div className="p-4 rounded-[22px] bg-white shadow-[0_8px_22px_rgba(24,22,20,0.04)]">
            <div className="w-8 h-8 rounded-lg bg-[#FFF1F3] flex items-center justify-center text-[#FF385C] mb-2">
              <CreditCard className="w-4 h-4" />
            </div>
            <div className="text-[11px] font-semibold text-[#6A6A6A] uppercase tracking-wider">Monthly Budget</div>
            <div className="text-sm font-bold text-[#FF385C] mt-0.5">
              ₹{currentUser.budget.toLocaleString()}/mo
            </div>
          </div>
        </div>
      </div>

      {/* Skills & Interests */}
      <div className="px-5 mt-6 max-w-4xl mx-auto">
        <div className="flex items-center gap-2 mb-3">
          <Award className="w-4 h-4 text-[#FF385C]" />
          <h2 className="text-xs font-bold tracking-wider uppercase text-[#6A6A6A]">
            Household Contributions
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {currentUser.skills?.length ? (
            currentUser.skills.map((skill) => (
              <span
                key={skill}
                className="px-3.5 py-1.5 rounded-full bg-white text-[#222222] text-xs font-semibold flex items-center gap-1.5 shadow-[0_4px_12px_rgba(24,22,20,0.04)]"
              >
                <Check className="w-3.5 h-3.5 text-[#FF385C]" />
                <span>{skill}</span>
              </span>
            ))
          ) : (
            <span className="text-xs text-[#6A6A6A]">No skills specified yet.</span>
          )}
        </div>
      </div>

      <div className="px-5 mt-6 max-w-4xl mx-auto">
        <div className="flex items-center gap-2 mb-3">
          <Compass className="w-4 h-4 text-[#FF385C]" />
          <h2 className="text-xs font-bold tracking-wider uppercase text-[#6A6A6A]">
            Passions &amp; Interests
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {currentUser.interests?.length ? (
            currentUser.interests.map((interest) => (
              <span
                key={interest}
                className="px-3.5 py-1.5 rounded-full bg-[#FFF1F3] text-[#C81E45] text-xs font-medium"
              >
                {interest}
              </span>
            ))
          ) : (
            <span className="text-xs text-[#6A6A6A]">No interests added yet.</span>
          )}
        </div>
      </div>

      {/* Danger / Account Actions */}
      <div className="px-5 mt-8 max-w-4xl mx-auto">
        <div className="rounded-[24px] bg-white shadow-[0_10px_28px_rgba(24,22,20,0.05)] divide-y divide-[#EBEBEB] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowDeleteConfirm(true)}
            className="w-full p-4 flex items-center justify-between text-left hover:bg-red-50/50 transition-colors text-red-600"
          >
            <div>
              <div className="text-sm font-semibold text-red-600">
                {currentUser.isDemo ? 'Log Deletion Request' : 'Delete Account & Clear Data'}
              </div>
              <div className="text-xs text-red-500/80">
                {currentUser.isDemo
                  ? 'Preview account deletion workflow safely'
                  : 'Permanently delete account and reset app'}
              </div>
            </div>
            <RotateCcw className="w-4 h-4 text-red-500" />
          </button>
        </div>
      </div>

      {/* Delete Account Confirmation Modal */}
      {showDeleteConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Account Deletion"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deletingAccount) setShowDeleteConfirm(false);
          }}
          className="fixed inset-0 z-[120] flex items-center justify-center bg-[#222222]/50 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-sm bg-white rounded-3xl p-5 shadow-2xl space-y-3.5 animate-fade-in">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 text-rose-600">
                <Trash2 className="w-4 h-4 shrink-0" />
                <h3 className="text-sm font-extrabold text-[#222222]">
                  {currentUser.isDemo ? 'Log Demo Deletion Request?' : 'Permanently Delete Account?'}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close confirmation"
                onClick={() => setShowDeleteConfirm(false)}
                className="p-1 rounded-full text-[#6A6A6A] hover:bg-[#F7F7F7] hover:text-[#222222]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#6A6A6A] leading-relaxed">
              {currentUser.isDemo
                ? 'This records a sample deletion request in your Demo history without removing demo preview profiles.'
                : 'This will permanently delete your LivSync profile, preferences, listings, and messages. This action cannot be undone.'}
            </p>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 py-2.5 rounded-xl bg-[#F7F7F7] hover:bg-[#EBEBEB] text-xs font-bold text-[#222222]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingAccount}
                onClick={async () => {
                  setDeletingAccount(true);
                  if (!currentUser.isDemo) {
                    const { error } = await deleteCurrentAccount();
                    setDeletingAccount(false);
                    setShowDeleteConfirm(false);
                    if (!error) {
                      if (onLogout) await onLogout();
                      else onNavigateAuth('welcome');
                    } else {
                      setSaveError(error);
                    }
                  } else {
                    onRequestDataDeletion?.();
                    setDeletingAccount(false);
                    setShowDeleteConfirm(false);
                  }
                }}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold"
              >
                {deletingAccount
                  ? 'Deleting...'
                  : currentUser.isDemo
                  ? 'Confirm Log'
                  : 'Delete Forever'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
