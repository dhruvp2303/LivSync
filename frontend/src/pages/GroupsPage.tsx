import { useEffect, useState } from 'react';
import {
  Lightbulb,
  Plus,
  Check,
  X,
  MapPin,
  Users,
  MessageSquare,
  Calendar,
  Clock,
  Bell,
  Home,
} from 'lucide-react';
import type {
  CommunityEvent,
  CommunityPostCategory,
  CommunityPostItem,
  CommunityPostType,
  HouseholdAnnouncement,
  HouseholdChecklistItem,
  HouseholdChore,
  HouseholdExpense,
  HouseholdGroceryItem,
  HouseholdSpace,
  LivingGroupItem,
  RoommateAgreementData,
  UserProfile,
} from '@/types';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { LogoIcon } from '@/components/ui/Logo';
import { CommunityFeedTab } from '@/components/community/CommunityFeedTab';
import { CreateEventModal } from '@/components/modals/CreateEventModal';
import { HouseholdHub } from '@/components/household/HouseholdHub';

interface Props {
  currentUser: UserProfile;
  groups: LivingGroupItem[];
  joinedGroupIds: string[];
  communityPosts?: CommunityPostItem[];
  events?: CommunityEvent[];
  rsvpEventIds?: string[];
  reminderEventIds?: string[];
  households?: HouseholdSpace[];
  connectedProfiles?: UserProfile[];
  onToggleJoinGroup: (groupId: string) => void;
  onCreateGroup: (group: LivingGroupItem) => void;
  onCreateCommunityPost?: (payload: {
    postType: CommunityPostType;
    category: CommunityPostCategory;
    city: string;
    title: string;
    body: string;
    photoUrl?: string;
    pollOptions?: string[];
  }) => void;
  onTogglePostLike?: (postId: string) => void;
  onTogglePostSave?: (postId: string) => void;
  onAddPostComment?: (postId: string, body: string) => void;
  onVotePoll?: (postId: string, optionIndex: number) => void;
  onReportPost?: (post: CommunityPostItem, reason: string) => void;
  onCreateEvent?: (
    event: Omit<CommunityEvent, 'id' | 'attendeesCount' | 'organizerName' | 'organizerAvatar'>
  ) => void;
  onViewEvent?: (event: CommunityEvent) => void;
  onToggleEventRsvp?: (eventId: string) => void;
  onToggleEventReminder?: (eventId: string) => void;
  onCreateHousehold?: (data: {
    name: string;
    city: string;
    addressLabel: string;
    moveInDate?: string;
  }) => void;
  onAddHouseholdMember?: (householdId: string, memberUserId: string, displayName: string) => void;
  onAddHouseholdAnnouncement?: (
    householdId: string,
    payload: Omit<HouseholdAnnouncement, 'id' | 'authorId' | 'authorName' | 'createdAt'>
  ) => void;
  onAddHouseholdExpense?: (
    householdId: string,
    expense: Omit<HouseholdExpense, 'id' | 'createdAt'>
  ) => void;
  onDeleteHouseholdExpense?: (householdId: string, expenseId: string) => void;
  onToggleExpenseSplitSettled?: (
    householdId: string,
    expenseId: string,
    memberUserId: string,
    nextSettled: boolean
  ) => void;
  onAddHouseholdChore?: (householdId: string, chore: Omit<HouseholdChore, 'id'>) => void;
  onToggleHouseholdChore?: (
    householdId: string,
    choreId: string,
    nextStatus: 'pending' | 'completed'
  ) => void;
  onDeleteHouseholdChore?: (householdId: string, choreId: string) => void;
  onAddHouseholdGrocery?: (householdId: string, item: Omit<HouseholdGroceryItem, 'id'>) => void;
  onToggleHouseholdGrocery?: (householdId: string, itemId: string, purchased: boolean) => void;
  onDeleteHouseholdGrocery?: (householdId: string, itemId: string) => void;
  onAddHouseholdChecklistItem?: (
    householdId: string,
    item: Omit<HouseholdChecklistItem, 'id'>
  ) => void;
  onToggleHouseholdChecklistItem?: (
    householdId: string,
    itemId: string,
    completed: boolean
  ) => void;
  onDeleteHouseholdChecklistItem?: (householdId: string, itemId: string) => void;
  onSaveHouseholdAgreement?: (householdId: string, agreement: RoommateAgreementData) => void;
  onGoToDiscover: () => void;
  initialHubTab?: 'feed' | 'events' | 'groups' | 'home';
}

export function GroupsPage({
  currentUser,
  groups,
  joinedGroupIds,
  communityPosts = [],
  events = [],
  rsvpEventIds = [],
  reminderEventIds = [],
  households = [],
  connectedProfiles = [],
  onToggleJoinGroup,
  onCreateGroup,
  onCreateCommunityPost,
  onTogglePostLike,
  onTogglePostSave,
  onAddPostComment,
  onVotePoll,
  onReportPost,
  onCreateEvent,
  onViewEvent,
  onToggleEventRsvp,
  onToggleEventReminder,
  onCreateHousehold,
  onAddHouseholdMember,
  onAddHouseholdAnnouncement,
  onAddHouseholdExpense,
  onDeleteHouseholdExpense,
  onToggleExpenseSplitSettled,
  onAddHouseholdChore,
  onToggleHouseholdChore,
  onDeleteHouseholdChore,
  onAddHouseholdGrocery,
  onToggleHouseholdGrocery,
  onDeleteHouseholdGrocery,
  onAddHouseholdChecklistItem,
  onToggleHouseholdChecklistItem,
  onDeleteHouseholdChecklistItem,
  onSaveHouseholdAgreement,
  onGoToDiscover,
  initialHubTab = 'feed',
}: Props) {
  const [hubTab, setHubTab] = useState<'feed' | 'events' | 'groups' | 'home'>(initialHubTab);

  useEffect(() => {
    setHubTab(initialHubTab);
  }, [initialHubTab]);
  const [viewingGroup, setViewingGroup] = useState<LivingGroupItem | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCreateEventModal, setShowCreateEventModal] = useState(false);
  const [groupFilter, setGroupFilter] = useState<
    'all' | 'students' | 'professionals' | 'open-spots' | 'relocating'
  >('all');

  const [newName, setNewName] = useState('');
  const [newCity, setNewCity] = useState(currentUser.city || 'Ahmedabad');
  const [newLocality, setNewLocality] = useState('');
  const [newBudgetMin, setNewBudgetMin] = useState(8000);
  const [newBudgetMax, setNewBudgetMax] = useState(15000);
  const [newMaxSize, setNewMaxSize] = useState(3);
  const [newDesc, setNewDesc] = useState('');

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateGroup({
      id: `group-${Date.now()}`,
      name: newName.trim(),
      city: newCity.trim() || 'Ahmedabad',
      locality: newLocality.trim() || newCity.trim() || 'Central',
      maxSize: newMaxSize,
      budgetMin: Number(newBudgetMin) || 8000,
      budgetMax: Number(newBudgetMax) || 15000,
      compatibilityScore: 92,
      description:
        newDesc.trim() ||
        'Looking for compatible flatmates to share a sunlit apartment with aligned daily routines.',
      tags: [
        `₹${Math.round(newBudgetMin / 1000)}k–₹${Math.round(newBudgetMax / 1000)}k Budget`,
        `${newMaxSize}BHK Cohort`,
        currentUser.sleepSchedule.replace('-', ' '),
      ],
      members: [
        {
          name: currentUser.displayName,
          occupation: currentUser.occupation || 'Member',
          vibeScore: 100,
        },
      ],
    });
    setNewName('');
    setNewLocality('');
    setNewDesc('');
    setShowCreateModal(false);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24 text-[#222222]">
      <div className="px-5 pt-6 max-w-5xl mx-auto">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <LogoIcon size={38} />
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#222222] tracking-tight">
                Community &amp; Groups
              </h1>
              <p className="text-[#6A6A6A] text-xs mt-0.5">
                Housing Q&amp;A, local flatmate events, living cohorts, and shared home hubs
              </p>
            </div>
          </div>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => setShowCreateModal(true)}
          >
            Create Group
          </Button>
        </div>

        {/* Community Hub Tabs */}
        <div className="mt-4 flex items-center gap-1.5 overflow-x-auto scrollbar-none bg-white border border-[#E2E8F0] p-1.5 rounded-2xl shadow-[0_2px_12px_rgba(15,23,42,0.04)] sm:grid sm:grid-cols-4">
          {[
            { id: 'feed' as const, label: 'Feed', Icon: MessageSquare },
            { id: 'events' as const, label: 'Events', Icon: Calendar },
            { id: 'groups' as const, label: 'Groups', Icon: Users },
            { id: 'home' as const, label: 'My Home', Icon: Home },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setHubTab(id)}
              className={`py-2 px-3 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition ${
                hubTab === id
                  ? 'bg-[#FF385C] text-white shadow-xs'
                  : 'text-[#6A6A6A] hover:bg-[#F8FAFC] hover:text-[#222222]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {hubTab === 'home' && (
        <div className="px-5 mt-4 max-w-4xl mx-auto">
          <HouseholdHub
            currentUser={currentUser}
            households={households}
            connectedProfiles={connectedProfiles}
            onCreateHousehold={(data) => onCreateHousehold?.(data)}
            onAddMember={(hhId, uid, name) => onAddHouseholdMember?.(hhId, uid, name)}
            onAddAnnouncement={(hhId, payload) => onAddHouseholdAnnouncement?.(hhId, payload)}
            onAddExpense={(hhId, exp) => onAddHouseholdExpense?.(hhId, exp)}
            onDeleteExpense={(hhId, expId) => onDeleteHouseholdExpense?.(hhId, expId)}
            onToggleSplitSettled={(hhId, expId, uid, settled) =>
              onToggleExpenseSplitSettled?.(hhId, expId, uid, settled)
            }
            onAddChore={(hhId, ch) => onAddHouseholdChore?.(hhId, ch)}
            onToggleChore={(hhId, chId, status) => onToggleHouseholdChore?.(hhId, chId, status)}
            onDeleteChore={(hhId, chId) => onDeleteHouseholdChore?.(hhId, chId)}
            onAddGrocery={(hhId, item) => onAddHouseholdGrocery?.(hhId, item)}
            onToggleGrocery={(hhId, gId, purchased) =>
              onToggleHouseholdGrocery?.(hhId, gId, purchased)
            }
            onDeleteGrocery={(hhId, gId) => onDeleteHouseholdGrocery?.(hhId, gId)}
            onAddChecklistItem={(hhId, item) => onAddHouseholdChecklistItem?.(hhId, item)}
            onToggleChecklistItem={(hhId, id, completed) =>
              onToggleHouseholdChecklistItem?.(hhId, id, completed)
            }
            onDeleteChecklistItem={(hhId, id) => onDeleteHouseholdChecklistItem?.(hhId, id)}
            onSaveAgreement={(hhId, ag) => onSaveHouseholdAgreement?.(hhId, ag)}
          />
        </div>
      )}

      {hubTab === 'feed' && (
        <div className="px-5 mt-4 max-w-4xl mx-auto">
          <CommunityFeedTab
            currentUser={currentUser}
            posts={communityPosts}
            onCreatePost={(payload) => onCreateCommunityPost?.(payload)}
            onToggleLike={(id) => onTogglePostLike?.(id)}
            onToggleSave={(id) => onTogglePostSave?.(id)}
            onAddComment={(id, text) => onAddPostComment?.(id, text)}
            onVotePoll={(id, idx) => onVotePoll?.(id, idx)}
            onReportPost={(post, reason) => onReportPost?.(post, reason)}
          />
        </div>
      )}

      {hubTab === 'events' && (
        <div className="px-5 mt-4 max-w-4xl mx-auto space-y-4">
          <div className="bg-white rounded-[24px] p-4 shadow-[0_10px_28px_rgba(24,22,20,0.05)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold text-[#222222]">
                Local Community Events ({events.length})
              </h2>
              <p className="text-xs text-[#6A6A6A] mt-0.5">
                RSVP to mixers or open houses and set optional reminders.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateEventModal(true)}
              className="px-4 py-2 rounded-xl bg-[#FF385C] hover:bg-[#E00B41] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-[0_6px_16px_rgba(250,167,91,0.3)] shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Host Event</span>
            </button>
          </div>

          <div className="space-y-3.5">
            {events.map((ev) => {
              const isRsvped = rsvpEventIds.includes(ev.id);
              const isReminded = reminderEventIds.includes(ev.id);
              return (
                <div
                  key={ev.id}
                  onClick={() => onViewEvent?.(ev)}
                  className="bg-white rounded-[24px] p-4 shadow-[0_10px_28px_rgba(24,22,20,0.05)] hover:shadow-[0_14px_32px_rgba(24,22,20,0.08)] flex flex-col sm:flex-row gap-3.5 cursor-pointer transition"
                >
                  <img
                    src={ev.photoUrl}
                    alt={ev.title}
                    className="w-full sm:w-36 h-36 sm:h-28 rounded-2xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#FFF1F3] text-[#FF385C] text-[10px] font-bold">
                          {ev.category}
                        </span>
                        <span className="text-xs font-extrabold text-[#FF385C]">
                          {ev.price === 0 ? 'Free' : `₹${ev.price}`}
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold text-[#222222] mt-1 truncate">
                        {ev.title}
                      </h3>
                      <p className="text-xs text-[#6A6A6A] flex items-center gap-1 mt-0.5 truncate">
                        <MapPin className="w-3.5 h-3.5 text-[#FF385C] shrink-0" />
                        <span>{ev.locality}</span>
                      </p>
                      <p className="text-[11px] text-[#6A6A6A] flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" />
                        <span>
                          {ev.dateLabel}, {ev.timeLabel} • {ev.attendeesCount + (isRsvped ? 1 : 0)} going
                        </span>
                      </p>
                    </div>

                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleEventRsvp?.(ev.id);
                        }}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                          isRsvped
                            ? 'bg-emerald-600 text-white'
                            : 'bg-[#FF385C] text-white hover:bg-[#E00B41]'
                        }`}
                      >
                        {isRsvped ? 'RSVP Confirmed ✓' : 'RSVP Now'}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleEventReminder?.(ev.id);
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition ${
                          isReminded
                            ? 'bg-[#FFF1F3] text-[#FF385C]'
                            : 'bg-[#F7F7F7] text-[#6A6A6A]'
                        }`}
                      >
                        <Bell className={`w-3.5 h-3.5 ${isReminded ? 'fill-[#FF385C] text-[#FF385C]' : ''}`} />
                        <span>{isReminded ? 'Reminded' : 'Remind'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {hubTab === 'groups' && (
      <div className="px-5 mt-5 max-w-5xl mx-auto space-y-5">
        {/* Concept explanation */}
        <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-8 h-8 rounded-xl bg-[#FFF1F3] text-[#FF385C] flex items-center justify-center">
              <Lightbulb className="w-4 h-4" />
            </div>
            <h3 className="text-[#222222] font-bold text-sm">How Living Groups Work</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                step: '1',
                title: 'Smart Clustering',
                text: 'Seekers looking for 2BHK/3BHK flats in the same locality.',
              },
              {
                step: '2',
                title: 'Compatibility Match',
                text: 'Aligned sleep hours, food habits, and per-person budgets.',
              },
              {
                step: '3',
                title: 'Combined Budget',
                text: 'Pool budgets to unlock larger, better-located apartments.',
              },
              {
                step: '4',
                title: 'Seamless Move-In',
                text: 'Move in with a pre-vetted, harmonious group of roommates.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]"
              >
                <div className="w-6 h-6 rounded-full bg-[#FF385C] text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                  {item.step}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-[#222222]">{item.title}</h4>
                  <p className="text-[#6A6A6A] text-[11px] mt-0.5 leading-relaxed">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Community Cohort Filter Strip */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
          {[
            { id: 'all' as const, label: 'All Groups' },
            { id: 'open-spots' as const, label: 'Open Spots' },
            { id: 'students' as const, label: 'Student Living' },
            { id: 'professionals' as const, label: 'Working Pros' },
            { id: 'relocating' as const, label: 'Moving to City' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setGroupFilter(f.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 transition ${
                groupFilter === f.id
                  ? 'bg-[#FF385C] border-[#FF385C] text-white'
                  : 'bg-white border-[#E2E8F0] text-[#3F3F3F] hover:border-[#FF385C]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Active & Recommended Cohorts */}
        <div className="space-y-3.5">
          {(() => {
            const visibleGroups = groups.filter((group) => {
              const memberCount =
                group.members.length + (joinedGroupIds.includes(group.id) ? 1 : 0);
              const spotsLeft = Math.max(0, group.maxSize - memberCount);
              const blob = `${group.name} ${group.description} ${group.tags.join(' ')} ${group.members
                .map((m) => m.occupation)
                .join(' ')}`.toLowerCase();

              if (groupFilter === 'open-spots') return spotsLeft > 0;
              if (groupFilter === 'students') {
                return blob.includes('student') || blob.includes('college') || blob.includes('campus');
              }
              if (groupFilter === 'professionals') {
                return (
                  blob.includes('engineer') ||
                  blob.includes('designer') ||
                  blob.includes('analyst') ||
                  blob.includes('pro') ||
                  blob.includes('work')
                );
              }
              if (groupFilter === 'relocating') {
                return blob.includes('moving') || blob.includes('relocat') || blob.includes('new');
              }
              return true;
            });

            return (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="text-[#6A6A6A] font-extrabold text-[11px] uppercase tracking-wider">
                    Living Cohorts ({visibleGroups.length})
                  </h2>
                  <span className="text-xs text-[#FF385C] font-semibold">Matched for your vibe</span>
                </div>

                {visibleGroups.map((group) => {
                  const isJoined = joinedGroupIds.includes(group.id);
                  const memberCount = group.members.length + (isJoined ? 1 : 0);
                  const spotsLeft = Math.max(0, group.maxSize - memberCount);
                  const combinedMax = group.budgetMax * group.maxSize;

                  return (
                    <div
                      key={group.id}
                      className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-[0_2px_12px_rgba(15,23,42,0.04)]"
                    >
                      <div className="flex items-start justify-between gap-2 mb-2.5">
                        <div>
                          <h3 className="text-[#222222] font-bold text-base">{group.name}</h3>
                          <p className="text-xs text-[#6A6A6A] mt-0.5 flex items-center gap-1 flex-wrap">
                            <MapPin className="w-3 h-3 text-[#FF385C]" />
                            <span>
                              {group.locality}, {group.city} •{' '}
                              {spotsLeft > 0
                                ? `${spotsLeft} spot${spotsLeft > 1 ? 's' : ''} left`
                                : 'Full'}{' '}
                              • Combined up to ₹{combinedMax.toLocaleString()}/mo
                            </span>
                          </p>
                        </div>
                        <Badge variant="ai">{group.compatibilityScore}% Match</Badge>
                      </div>

                      <p className="text-[#3F3F3F] text-sm mb-4 leading-relaxed">
                        {group.description}
                      </p>

                      <div className="flex items-center gap-3 mb-4">
                        <div className="flex -space-x-2">
                          {group.members.slice(0, 3).map((m) => (
                            <div
                              key={m.name}
                              className="w-9 h-9 rounded-full bg-gradient-to-br from-[#FF385C] to-[#E00B41] flex items-center justify-center text-white text-xs font-bold border-2 border-white shadow-sm"
                              title={m.name}
                            >
                              {m.name[0]}
                            </div>
                          ))}
                          {isJoined && (
                            <div
                              className="w-9 h-9 rounded-full bg-[#10B981] flex items-center justify-center text-white text-xs font-bold border-2 border-white shadow-sm"
                              title="You"
                            >
                              {currentUser.displayName[0]}
                            </div>
                          )}
                        </div>
                        <span className="text-xs text-[#6A6A6A] font-medium">
                          {memberCount}/{group.maxSize} members
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2 mb-5">
                        {group.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2.5 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-[#3F3F3F] text-xs font-medium capitalize"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => onToggleJoinGroup(group.id)}
                          className={`flex-1 py-3 rounded-xl font-bold text-sm active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 ${
                            isJoined
                              ? 'bg-[#10B981] hover:bg-emerald-600 text-white'
                              : 'bg-[#FF385C] hover:bg-[#E00B41] text-white shadow-[0_4px_14px_rgba(255,56,92,0.22)]'
                          }`}
                        >
                          {isJoined ? (
                            <>
                              <Check className="w-4 h-4" />
                              <span>Joined Group (Tap to leave)</span>
                            </>
                          ) : (
                            <span>Request to Join Group</span>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewingGroup(group)}
                          className="px-4 py-3 rounded-xl bg-[#FFF1F3] hover:bg-[#FFD6DE] text-[#E00B41] font-semibold text-sm transition-colors"
                        >
                          View Members
                        </button>
                      </div>
                    </div>
                  );
                })}
              </>
            );
          })()}
        </div>

        {/* Create Group Button */}
        <div>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="w-full p-6 rounded-2xl border-2 border-dashed border-[#CBD5E1] bg-white hover:border-[#FF385C] hover:bg-[#FFF1F3]/35 text-center transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-[#FFF1F3] text-[#FF385C] flex items-center justify-center mx-auto mb-2 transition-colors">
              <Plus className="w-5 h-5" />
            </div>
            <span className="text-[#222222] font-bold text-sm group-hover:text-[#FF385C] transition-colors">
              Start a New Living Group
            </span>
            <p className="text-[#6A6A6A] text-xs mt-1">
              Set your preferred neighborhood, group size, and combined budget
            </p>
          </button>
        </div>
      </div>
      )}

      <CreateEventModal
        isOpen={showCreateEventModal}
        defaultCity={currentUser.city}
        onClose={() => setShowCreateEventModal(false)}
        onCreateEvent={(ev) => onCreateEvent?.(ev)}
      />

      {/* ── VIEW MEMBERS MODAL ── */}
      {viewingGroup && (
        <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-[#222222]/45 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-t-[28px] sm:rounded-[28px] p-5 shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-[#EBEBEB]">
              <div>
                <h3 className="text-base font-extrabold text-[#222222]">{viewingGroup.name}</h3>
                <p className="text-xs text-[#6A6A6A]">
                  {viewingGroup.locality}, {viewingGroup.city}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close group modal"
                onClick={() => setViewingGroup(null)}
                className="p-1.5 rounded-full text-[#6A6A6A] hover:bg-[#F7F7F7]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-4 space-y-2.5 max-h-72 overflow-y-auto">
              {viewingGroup.members.map((m) => (
                <div
                  key={m.name}
                  className="flex items-center justify-between p-3 rounded-2xl bg-[#F7F7F7]"
                >
                  <div className="flex items-center gap-3">
                    <Avatar name={m.name} size="md" className="rounded-full" />
                    <div>
                      <div className="text-xs font-bold text-[#222222]">{m.name}</div>
                      <div className="text-[11px] text-[#6A6A6A]">{m.occupation}</div>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                    {m.vibeScore}% Match
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setViewingGroup(null);
                  onGoToDiscover();
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#F7F7F7] text-xs font-bold text-[#222222] hover:bg-[#EBEBEB] flex items-center justify-center gap-1.5"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Find More Roommates</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onToggleJoinGroup(viewingGroup.id);
                  setViewingGroup(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#FF385C] hover:bg-[#E00B41] text-white text-xs font-bold"
              >
                {joinedGroupIds.includes(viewingGroup.id) ? 'Leave Group' : 'Join Group'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── CREATE LIVING GROUP MODAL ── */}
      {showCreateModal && (
        <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-[#222222]/45 backdrop-blur-xs">
          <form
            onSubmit={handleCreateSubmit}
            className="w-full max-w-md bg-white rounded-t-[28px] sm:rounded-[28px] p-5 shadow-2xl space-y-3.5 animate-fade-in"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#EBEBEB]">
              <h3 className="text-base font-extrabold text-[#222222]">Start a Living Group</h3>
              <button
                type="button"
                aria-label="Close create group modal"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-full text-[#6A6A6A] hover:bg-[#F7F7F7]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase text-[#6A6A6A] block mb-1">
                Group Name
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Navrangpura 3BHK Early Birds"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#EBEBEB] text-sm outline-none focus:border-[#FF385C]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-bold uppercase text-[#6A6A6A] block mb-1">
                  City
                </label>
                <input
                  type="text"
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EBEBEB] text-sm outline-none focus:border-[#FF385C]"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-[#6A6A6A] block mb-1">
                  Locality
                </label>
                <input
                  type="text"
                  value={newLocality}
                  onChange={(e) => setNewLocality(e.target.value)}
                  placeholder="e.g. Satellite"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EBEBEB] text-sm outline-none focus:border-[#FF385C]"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="text-[11px] font-bold uppercase text-[#6A6A6A] block mb-1">
                  Min Budget (₹)
                </label>
                <input
                  type="number"
                  value={newBudgetMin}
                  onChange={(e) => setNewBudgetMin(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#EBEBEB] text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-[#6A6A6A] block mb-1">
                  Max Budget (₹)
                </label>
                <input
                  type="number"
                  value={newBudgetMax}
                  onChange={(e) => setNewBudgetMax(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#EBEBEB] text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-[#6A6A6A] block mb-1">
                  Group Size
                </label>
                <input
                  type="number"
                  min={2}
                  max={6}
                  value={newMaxSize}
                  onChange={(e) => setNewMaxSize(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#EBEBEB] text-sm outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase text-[#6A6A6A] block mb-1">
                Description
              </label>
              <textarea
                rows={2}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Share your routine, quiet hours, and flat goals..."
                className="w-full px-3.5 py-2 rounded-xl border border-[#EBEBEB] text-sm outline-none resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#FF385C] hover:bg-[#E00B41] text-white text-sm font-bold shadow-[0_6px_16px_rgba(255,56,92,0.24)] transition"
            >
              Create Living Group
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
