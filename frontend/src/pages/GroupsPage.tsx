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
    <div className="min-h-screen bg-[#F4F7FA] pb-24 text-slate-900">
      <div className="px-5 pt-6 max-w-4xl mx-auto">
        <div className="flex items-center gap-2.5">
          <LogoIcon size={38} />
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Community &amp; Groups
            </h1>
            <p className="text-slate-500 text-xs mt-0.5">
              Housing Q&amp;A, local flatmate events, polls, and shared living cohorts
            </p>
          </div>
        </div>

        {/* Community Hub Tabs */}
        <div className="mt-4 flex items-center gap-1.5 overflow-x-auto scrollbar-none bg-white p-1 rounded-2xl border border-slate-200/80 shadow-2xs sm:grid sm:grid-cols-4">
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
                  ? 'bg-[#1D7AFC] text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-50'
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
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Local Community Events ({events.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                RSVP to mixers or open houses and set optional reminders.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateEventModal(true)}
              className="px-4 py-2 rounded-xl bg-[#1D7AFC] hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs shrink-0"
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
                  className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex flex-col sm:flex-row gap-3.5 cursor-pointer hover:border-blue-200 transition"
                >
                  <img
                    src={ev.photoUrl}
                    alt={ev.title}
                    className="w-full sm:w-36 h-36 sm:h-28 rounded-xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold">
                          {ev.category}
                        </span>
                        <span className="text-xs font-extrabold text-blue-600">
                          {ev.price === 0 ? 'Free' : `₹${ev.price}`}
                        </span>
                      </div>
                      <h3 className="text-sm font-extrabold text-slate-900 mt-1 truncate">
                        {ev.title}
                      </h3>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{ev.locality}</span>
                      </p>
                      <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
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
                            : 'bg-[#1D7AFC] text-white hover:bg-blue-700'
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
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 transition ${
                          isReminded
                            ? 'bg-blue-50 border-blue-200 text-blue-700'
                            : 'bg-slate-50 border-slate-200 text-slate-600'
                        }`}
                      >
                        <Bell className={`w-3.5 h-3.5 ${isReminded ? 'fill-blue-600' : ''}`} />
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
      <div className="px-5 mt-5 max-w-4xl mx-auto space-y-5">
        {/* Concept explanation */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Lightbulb className="w-4 h-4" />
            </div>
            <h3 className="text-slate-900 font-bold text-sm">How Living Groups Work</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              {
                step: '1',
                title: 'Smart Clustering',
                text: 'Multiple seekers looking for 2BHK/3BHK flats in the same locality.',
              },
              {
                step: '2',
                title: 'Compatibility Matching',
                text: 'LivSync groups individuals based on sleep hours, food habits, and budgets.',
              },
              {
                step: '3',
                title: 'Group Visits',
                text: 'Visit and lease larger, higher-end apartments together with split rent.',
              },
              {
                step: '4',
                title: 'Seamless Move-In',
                text: 'Move in with a pre-vetted, harmonious group of roommates.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100"
              >
                <div className="w-6 h-6 rounded-full bg-[#1D7AFC] text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                  {item.step}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">{item.title}</h4>
                  <p className="text-slate-500 text-xs mt-0.5 leading-relaxed">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Active & Recommended Cohorts */}
        <div className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-slate-500 font-extrabold text-[11px] uppercase tracking-wider">
              Recommended Cohorts ({groups.length})
            </h2>
            <span className="text-xs text-blue-600 font-semibold">Matched for you</span>
          </div>

          {groups.map((group) => {
            const isJoined = joinedGroupIds.includes(group.id);
            const memberCount = group.members.length + (isJoined ? 1 : 0);
            const spotsLeft = Math.max(0, group.maxSize - memberCount);

            return (
              <div
                key={group.id}
                className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2 mb-2.5">
                  <div>
                    <h3 className="text-slate-900 font-bold text-base">{group.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      <span>
                        {group.locality}, {group.city} •{' '}
                        {spotsLeft > 0 ? `${spotsLeft} spot${spotsLeft > 1 ? 's' : ''} left` : 'Full'}
                      </span>
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100 text-xs font-bold shrink-0">
                    {group.compatibilityScore}% Match
                  </span>
                </div>

                <p className="text-slate-600 text-sm mb-4 leading-relaxed">{group.description}</p>

                <div className="flex items-center gap-3 mb-4">
                  <div className="flex -space-x-2">
                    {group.members.slice(0, 3).map((m) => (
                      <div
                        key={m.name}
                        className="w-9 h-9 rounded-full bg-gradient-to-br from-[#1D7AFC] to-sky-500 flex items-center justify-center text-white text-xs font-bold border-2 border-white shadow-sm"
                        title={m.name}
                      >
                        {m.name[0]}
                      </div>
                    ))}
                    {isJoined && (
                      <div
                        className="w-9 h-9 rounded-full bg-emerald-600 flex items-center justify-center text-white text-xs font-bold border-2 border-white shadow-sm"
                        title="You"
                      >
                        {currentUser.displayName[0]}
                      </div>
                    )}
                  </div>
                  <span className="text-xs text-slate-500 font-medium">
                    {memberCount} member{memberCount > 1 ? 's' : ''} in group
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 mb-5">
                  {group.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium capitalize"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleJoinGroup(group.id)}
                    className={`flex-1 py-3 rounded-xl font-bold text-sm shadow-sm active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 ${
                      isJoined
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-[#1D7AFC] hover:bg-blue-700 text-white'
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
                    className="px-4 py-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm transition-colors"
                  >
                    View Members
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Create Group Button */}
        <div>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="w-full p-6 rounded-2xl border-2 border-dashed border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/20 text-center transition-all group shadow-xs"
          >
            <div className="w-10 h-10 rounded-xl bg-slate-100 group-hover:bg-blue-100 text-slate-600 group-hover:text-blue-600 flex items-center justify-center mx-auto mb-2 transition-colors">
              <Plus className="w-5 h-5" />
            </div>
            <span className="text-slate-900 font-bold text-sm group-hover:text-blue-600 transition-colors">
              Start a New Living Group
            </span>
            <p className="text-slate-500 text-xs mt-1">
              Set your preferred neighborhood and invite matching candidates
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
        <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl border border-slate-200 animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">{viewingGroup.name}</h3>
                <p className="text-xs text-slate-500">
                  {viewingGroup.locality}, {viewingGroup.city}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingGroup(null)}
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-4 space-y-2.5 max-h-72 overflow-y-auto">
              {viewingGroup.members.map((m) => (
                <div
                  key={m.name}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <div className="flex items-center gap-3">
                    <Avatar name={m.name} size="md" className="rounded-full" />
                    <div>
                      <div className="text-xs font-bold text-slate-900">{m.name}</div>
                      <div className="text-[11px] text-slate-500">{m.occupation}</div>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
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
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1.5"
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
                className="flex-1 py-2.5 rounded-xl bg-[#1D7AFC] text-white text-xs font-bold hover:bg-blue-700"
              >
                {joinedGroupIds.includes(viewingGroup.id) ? 'Leave Group' : 'Join Group'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── CREATE LIVING GROUP MODAL ── */}
      {showCreateModal && (
        <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs">
          <form
            onSubmit={handleCreateSubmit}
            className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl border border-slate-200 space-y-3.5 animate-fade-in"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-base font-extrabold text-slate-900">Start a Living Group</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">
                Group Name
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Navrangpura 3BHK Early Birds"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">
                  City
                </label>
                <input
                  type="text"
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">
                  Locality
                </label>
                <input
                  type="text"
                  value={newLocality}
                  onChange={(e) => setNewLocality(e.target.value)}
                  placeholder="e.g. Satellite"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">
                  Min Budget (₹)
                </label>
                <input
                  type="number"
                  value={newBudgetMin}
                  onChange={(e) => setNewBudgetMin(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">
                  Max Budget (₹)
                </label>
                <input
                  type="number"
                  value={newBudgetMax}
                  onChange={(e) => setNewBudgetMax(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">
                  Group Size
                </label>
                <input
                  type="number"
                  min={2}
                  max={6}
                  value={newMaxSize}
                  onChange={(e) => setNewMaxSize(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">
                Description
              </label>
              <textarea
                rows={2}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Share your routine, quiet hours, and flat goals..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm outline-none resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#1D7AFC] hover:bg-blue-700 text-white text-sm font-bold shadow-sm transition"
            >
              Create Living Group
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
