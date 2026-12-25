import { useMemo, useState } from 'react';
import {
  Check,
  CheckSquare,
  ClipboardList,
  FileText,
  Home,
  LayoutDashboard,
  Lock,
  Megaphone,
  Plus,
  Receipt,
  ShoppingCart,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  HouseholdAnnouncement,
  HouseholdChecklistItem,
  HouseholdChore,
  HouseholdExpense,
  HouseholdGroceryItem,
  HouseholdSpace,
  RoommateAgreementData,
  UserProfile,
} from '@/types';
import {
  calculateMemberBalances,
  isAuthorizedHouseholdMember,
} from '@/utils/householdPhase5';
import { HouseholdExpensesTab } from '@/components/household/HouseholdExpensesTab';
import {
  HouseholdChecklistsTab,
  RoommateAgreementTab,
} from '@/components/household/HouseholdChecklistsAndAgreementTab';

interface Props {
  currentUser: UserProfile;
  households: HouseholdSpace[];
  connectedProfiles: UserProfile[];
  onCreateHousehold: (data: {
    name: string;
    city: string;
    addressLabel: string;
    moveInDate?: string;
  }) => void;
  onAddMember: (householdId: string, memberUserId: string, displayName: string) => void;
  onAddAnnouncement: (
    householdId: string,
    payload: Omit<HouseholdAnnouncement, 'id' | 'authorId' | 'authorName' | 'createdAt'>
  ) => void;
  onAddExpense: (
    householdId: string,
    expense: Omit<HouseholdExpense, 'id' | 'createdAt'>
  ) => void;
  onDeleteExpense?: (householdId: string, expenseId: string) => void;
  onToggleSplitSettled: (
    householdId: string,
    expenseId: string,
    memberUserId: string,
    nextSettled: boolean
  ) => void;
  onAddChore: (householdId: string, chore: Omit<HouseholdChore, 'id'>) => void;
  onToggleChore: (
    householdId: string,
    choreId: string,
    nextStatus: 'pending' | 'completed'
  ) => void;
  onDeleteChore?: (householdId: string, choreId: string) => void;
  onAddGrocery: (householdId: string, item: Omit<HouseholdGroceryItem, 'id'>) => void;
  onToggleGrocery: (householdId: string, itemId: string, purchased: boolean) => void;
  onDeleteGrocery?: (householdId: string, itemId: string) => void;
  onAddChecklistItem: (householdId: string, item: Omit<HouseholdChecklistItem, 'id'>) => void;
  onToggleChecklistItem: (householdId: string, itemId: string, completed: boolean) => void;
  onDeleteChecklistItem?: (householdId: string, itemId: string) => void;
  onSaveAgreement: (householdId: string, agreement: RoommateAgreementData) => void;
}

type HouseholdSubTab =
  | 'dashboard'
  | 'expenses'
  | 'chores'
  | 'groceries'
  | 'checklists'
  | 'agreement';

export function HouseholdHub({
  currentUser,
  households,
  connectedProfiles,
  onCreateHousehold,
  onAddMember,
  onAddAnnouncement,
  onAddExpense,
  onDeleteExpense,
  onToggleSplitSettled,
  onAddChore,
  onToggleChore,
  onDeleteChore,
  onAddGrocery,
  onToggleGrocery,
  onDeleteGrocery,
  onAddChecklistItem,
  onToggleChecklistItem,
  onDeleteChecklistItem,
  onSaveAgreement,
}: Props) {
  const authorizedHouseholds = useMemo(
    () => households.filter((hh) => isAuthorizedHouseholdMember(hh, currentUser.id)),
    [households, currentUser.id]
  );

  const [selectedHouseholdId, setSelectedHouseholdId] = useState<string>(
    () => authorizedHouseholds[0]?.id || ''
  );
  const [subTab, setSubTab] = useState<HouseholdSubTab>('dashboard');
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Create household state
  const [hhName, setHhName] = useState('');
  const [hhCity, setHhCity] = useState(currentUser.city || 'Ahmedabad');
  const [hhAddress, setHhAddress] = useState('');
  const [hhMoveIn, setHhMoveIn] = useState(currentUser.moveInDate || '');

  // Announcement state
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');

  // Chore form state
  const [choreTitle, setChoreTitle] = useState('');
  const [choreAssigneeId, setChoreAssigneeId] = useState(currentUser.id);
  const [choreDue, setChoreDue] = useState(new Date().toISOString().slice(0, 10));
  const [choreRotation, setChoreRotation] = useState<HouseholdChore['rotation']>('weekly');

  // Grocery form state
  const [grocName, setGrocName] = useState('');
  const [grocQty, setGrocQty] = useState('1');
  const [grocCategory, setGrocCategory] = useState('Essentials');
  const [grocAssignee, setGrocAssignee] = useState('');

  const activeHousehold =
    authorizedHouseholds.find((h) => h.id === selectedHouseholdId) ||
    authorizedHouseholds[0] ||
    null;

  const balances = useMemo(
    () =>
      activeHousehold
        ? calculateMemberBalances(activeHousehold.expenses, activeHousehold.members)
        : [],
    [activeHousehold]
  );

  const myBalance = balances.find((b) => b.userId === currentUser.id)?.netBalance ?? 0;

  if (!activeHousehold) {
    return (
      <div className="space-y-4">
        <div className="bg-white rounded-[26px] p-8 text-center shadow-[0_10px_28px_rgba(24,22,20,0.05)] space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#FDF1E4] text-[#F2923E] flex items-center justify-center mx-auto">
            <Home className="w-6 h-6" />
          </div>
          <h2 className="text-base font-extrabold text-[#181614]">
            Create Your Private Living Space
          </h2>
          <p className="text-xs text-[#646561] max-w-md mx-auto leading-relaxed">
            Move from matching into living together. Manage shared expenses, chores, groceries,
            move-in checklists, and roommate expectations in a private space only visible to
            household members.
          </p>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="px-5 py-2.5 rounded-xl bg-[#FAA75B] hover:bg-[#F2923E] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-[0_6px_16px_rgba(250,167,91,0.3)]"
          >
            <Plus className="w-4 h-4" />
            <span>Create Household Space</span>
          </button>
        </div>

        {showCreateModal && (
          <CreateHouseholdModal
            hhName={hhName}
            setHhName={setHhName}
            hhCity={hhCity}
            setHhCity={setHhCity}
            hhAddress={hhAddress}
            setHhAddress={setHhAddress}
            hhMoveIn={hhMoveIn}
            setHhMoveIn={setHhMoveIn}
            onClose={() => setShowCreateModal(false)}
            onSubmit={() => {
              if (!hhName.trim()) return;
              onCreateHousehold({
                name: hhName.trim(),
                city: hhCity.trim() || 'Ahmedabad',
                addressLabel: hhAddress.trim(),
                moveInDate: hhMoveIn || undefined,
              });
              setHhName('');
              setHhAddress('');
              setShowCreateModal(false);
            }}
          />
        )}
      </div>
    );
  }

  const pendingChoresCount = activeHousehold.chores.filter((c) => c.status === 'pending').length;
  const openGroceriesCount = activeHousehold.groceries.filter((g) => !g.purchased).length;

  return (
    <div className="space-y-4">
      {/* Household Header & Privacy Guarantee */}
      <div className="bg-white rounded-[24px] p-4 shadow-[0_10px_28px_rgba(24,22,20,0.05)] space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-extrabold text-[#181614]">{activeHousehold.name}</h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                <Lock className="w-3 h-3" />
                <span>Private Members Only</span>
              </span>
            </div>
            <p className="text-xs text-[#646561] mt-0.5">
              {activeHousehold.addressLabel || activeHousehold.city} •{' '}
              {activeHousehold.members.length} roommate{activeHousehold.members.length > 1 ? 's' : ''}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {authorizedHouseholds.length > 1 && (
              <select
                value={activeHousehold.id}
                onChange={(e) => setSelectedHouseholdId(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] text-xs font-bold"
              >
                {authorizedHouseholds.map((hh) => (
                  <option key={hh.id} value={hh.id}>
                    {hh.name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="px-3 py-1.5 rounded-xl bg-[#FDF1E4] hover:bg-[#FAD8B5]/60 text-[#DD6F2E] text-xs font-bold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Home</span>
            </button>
          </div>
        </div>

        {/* Section Navigation */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'dashboard' as const, label: 'Dashboard', Icon: LayoutDashboard },
            { id: 'expenses' as const, label: 'Expenses', Icon: Receipt },
            { id: 'chores' as const, label: `Chores (${pendingChoresCount})`, Icon: CheckSquare },
            { id: 'groceries' as const, label: `Groceries (${openGroceriesCount})`, Icon: ShoppingCart },
            { id: 'checklists' as const, label: 'Move Checklists', Icon: ClipboardList },
            { id: 'agreement' as const, label: 'Agreement', Icon: FileText },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[11px] font-bold shrink-0 transition ${
                subTab === id
                  ? 'bg-[#363E47] text-white shadow-xs'
                  : 'bg-[#F5F4F2] text-[#646561] hover:bg-[#EAE8E3] hover:text-[#181614]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 1. LIVING SPACE DASHBOARD (Feature 51) */}
      {subTab === 'dashboard' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white rounded-[22px] p-4 shadow-[0_8px_22px_rgba(24,22,20,0.04)]">
              <p className="text-[11px] font-bold text-[#8E8F8B] uppercase">Your Balance</p>
              <p
                className={`text-lg font-extrabold mt-1 ${
                  myBalance > 0
                    ? 'text-emerald-600'
                    : myBalance < 0
                    ? 'text-rose-600'
                    : 'text-[#181614]'
                }`}
              >
                {myBalance > 0
                  ? `+₹${myBalance.toLocaleString()} owed to you`
                  : myBalance < 0
                  ? `-₹${Math.abs(myBalance).toLocaleString()} due`
                  : '₹0 Settled'}
              </p>
            </div>
            <div className="bg-white rounded-[22px] p-4 shadow-[0_8px_22px_rgba(24,22,20,0.04)]">
              <p className="text-[11px] font-bold text-[#8E8F8B] uppercase">Open Chores</p>
              <p className="text-lg font-extrabold text-[#181614] mt-1">
                {pendingChoresCount} pending
              </p>
            </div>
            <div className="bg-white rounded-[22px] p-4 shadow-[0_8px_22px_rgba(24,22,20,0.04)]">
              <p className="text-[11px] font-bold text-[#8E8F8B] uppercase">Grocery Items</p>
              <p className="text-lg font-extrabold text-[#181614] mt-1">
                {openGroceriesCount} needed
              </p>
            </div>
          </div>

          {/* Household Members & Connected Invites */}
          <div className="bg-white rounded-[24px] p-4 shadow-[0_10px_28px_rgba(24,22,20,0.05)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-[#181614] uppercase tracking-wider">
                Authorized Household Members
              </h3>
              <span className="text-[11px] text-[#646561]">
                Move-in: {activeHousehold.moveInDate || 'Flexible'}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {activeHousehold.members.map((m) => (
                <span
                  key={m.userId}
                  className="px-3 py-1.5 rounded-xl bg-[#FAFAFB] text-xs font-bold text-[#181614]"
                >
                  {m.displayName} {m.role === 'owner' ? '• Admin' : ''}
                </span>
              ))}
            </div>

            {connectedProfiles.filter(
              (cp) => !activeHousehold.members.some((hm) => hm.userId === cp.id)
            ).length > 0 && (
              <div className="pt-2 border-t border-[#F1EFEA] space-y-1.5">
                <p className="text-[11px] font-bold text-[#8E8F8B]">
                  Add Connected Roommates to Household:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {connectedProfiles
                    .filter((cp) => !activeHousehold.members.some((hm) => hm.userId === cp.id))
                    .map((cp) => (
                      <button
                        key={cp.id}
                        type="button"
                        onClick={() => onAddMember(activeHousehold.id, cp.id, cp.displayName)}
                        className="px-2.5 py-1 rounded-lg bg-[#FDF1E4] hover:bg-[#FAD8B5]/60 text-[#DD6F2E] text-[11px] font-bold inline-flex items-center gap-1"
                      >
                        <UserPlus className="w-3 h-3" />
                        <span>Add {cp.displayName}</span>
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>

          {/* Announcements */}
          <div className="bg-white rounded-[24px] p-4 shadow-[0_10px_28px_rgba(24,22,20,0.05)] space-y-3">
            <h3 className="text-xs font-extrabold text-[#181614] flex items-center gap-1.5">
              <Megaphone className="w-4 h-4 text-[#FAA75B]" />
              <span>Household Announcements &amp; Upcoming Dates</span>
            </h3>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!annTitle.trim()) return;
                onAddAnnouncement(activeHousehold.id, {
                  title: annTitle.trim(),
                  body: annBody.trim(),
                });
                setAnnTitle('');
                setAnnBody('');
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <input
                type="text"
                placeholder="Announcement title (e.g., Plumber visit Friday 4 PM)"
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] text-xs outline-none focus:border-[#FAA75B]"
              />
              <input
                type="text"
                placeholder="Optional note..."
                value={annBody}
                onChange={(e) => setAnnBody(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] text-xs outline-none focus:border-[#FAA75B]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#FAA75B] hover:bg-[#F2923E] text-white text-xs font-bold shrink-0"
              >
                Post Notice
              </button>
            </form>

            {activeHousehold.announcements.length === 0 ? (
              <p className="text-xs text-[#8E8F8B]">No announcements posted yet.</p>
            ) : (
              <div className="space-y-2">
                {activeHousehold.announcements.map((a) => (
                  <div
                    key={a.id}
                    className="p-3 rounded-xl bg-[#FAFAFB] text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#181614]">{a.title}</span>
                      <span className="text-[10px] text-[#8E8F8B]">{a.authorName}</span>
                    </div>
                    {a.body && <p className="text-[#646561] mt-1">{a.body}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. SHARED EXPENSE MANAGER (Feature 48) */}
      {subTab === 'expenses' && (
        <HouseholdExpensesTab
          household={activeHousehold}
          currentUserId={currentUser.id}
          isDemo={Boolean(currentUser.isDemo)}
          onAddExpense={(exp) => onAddExpense(activeHousehold.id, exp)}
          onDeleteExpense={
            onDeleteExpense ? (expId) => onDeleteExpense(activeHousehold.id, expId) : undefined
          }
          onToggleSplitSettled={(expId, memberId, nextSettled) =>
            onToggleSplitSettled(activeHousehold.id, expId, memberId, nextSettled)
          }
        />
      )}

      {/* 3. CHORE MANAGEMENT (Feature 49) */}
      {subTab === 'chores' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!choreTitle.trim()) return;
              const assignee = activeHousehold.members.find((m) => m.userId === choreAssigneeId);
              onAddChore(activeHousehold.id, {
                title: choreTitle.trim(),
                assignedToId: choreAssigneeId,
                assignedToName: assignee?.displayName || 'Unassigned',
                dueDate: choreDue,
                rotation: choreRotation,
                status: 'pending',
              });
              setChoreTitle('');
            }}
            className="bg-white rounded-[24px] p-4 shadow-[0_10px_28px_rgba(24,22,20,0.05)] space-y-2.5"
          >
            <h3 className="text-sm font-extrabold text-[#181614]">Assign Household Chore</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Task title (e.g., Clean kitchen & mop floor)"
                value={choreTitle}
                onChange={(e) => setChoreTitle(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] text-xs outline-none focus:border-[#FAA75B]"
              />
              <select
                value={choreAssigneeId}
                onChange={(e) => setChoreAssigneeId(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] text-xs"
              >
                {activeHousehold.members.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    Assign: {m.displayName}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="date"
                value={choreDue}
                onChange={(e) => setChoreDue(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] text-xs"
              />
              <select
                value={choreRotation}
                onChange={(e) =>
                  setChoreRotation(e.target.value as HouseholdChore['rotation'])
                }
                className="px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] text-xs"
              >
                <option value="once">One-time</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly rotation</option>
                <option value="biweekly">Biweekly</option>
              </select>
              <button
                type="submit"
                className="py-2 rounded-xl bg-[#FAA75B] hover:bg-[#F2923E] text-white text-xs font-bold"
              >
                Add Chore
              </button>
            </div>
          </form>

          <div className="space-y-2.5">
            {activeHousehold.chores.map((ch) => {
              const done = ch.status === 'completed';
              return (
                <div
                  key={ch.id}
                  className={`w-full p-3.5 rounded-[20px] flex items-center justify-between gap-3 transition ${
                    done
                      ? 'bg-emerald-50/60'
                      : 'bg-white shadow-[0_6px_18px_rgba(24,22,20,0.04)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      onToggleChore(activeHousehold.id, ch.id, done ? 'pending' : 'completed')
                    }
                    className="flex items-center gap-3 min-w-0 flex-1 text-left"
                  >
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                        done ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-[#D6D3CB]'
                      }`}
                    >
                      {done && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-bold truncate ${
                          done ? 'line-through text-[#8E8F8B]' : 'text-[#181614]'
                        }`}
                      >
                        {ch.title}
                      </p>
                      <p className="text-[11px] text-[#646561]">
                        {ch.assignedToName} • Due {ch.dueDate} •{' '}
                        <span className="capitalize">{ch.rotation}</span>
                      </p>
                    </div>
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        done ? 'bg-emerald-100 text-emerald-700' : 'bg-[#FDF1E4] text-[#DD6F2E]'
                      }`}
                    >
                      {done ? 'Done' : 'Pending'}
                    </span>
                    {onDeleteChore && (
                      <button
                        type="button"
                        onClick={() => onDeleteChore(activeHousehold.id, ch.id)}
                        aria-label={`Delete chore ${ch.title}`}
                        className="p-1.5 rounded-lg text-[#8E8F8B] hover:text-rose-600 hover:bg-rose-50 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. SHARED GROCERY LIST (Feature 50) */}
      {subTab === 'groceries' && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!grocName.trim()) return;
              onAddGrocery(activeHousehold.id, {
                name: grocName.trim(),
                quantity: grocQty.trim() || '1',
                category: grocCategory,
                assignedToName: grocAssignee || undefined,
                purchased: false,
              });
              setGrocName('');
              setGrocQty('1');
            }}
            className="bg-white rounded-[24px] p-4 shadow-[0_10px_28px_rgba(24,22,20,0.05)] space-y-2.5"
          >
            <h3 className="text-sm font-extrabold text-[#181614]">Shared Grocery &amp; Supplies</h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input
                type="text"
                placeholder="Item name (e.g., Oat Milk, Dishwash)"
                value={grocName}
                onChange={(e) => setGrocName(e.target.value)}
                className="sm:col-span-2 px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] text-xs outline-none focus:border-[#FAA75B]"
              />
              <input
                type="text"
                placeholder="Qty (e.g., 2 L)"
                value={grocQty}
                onChange={(e) => setGrocQty(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] text-xs"
              />
              <select
                value={grocCategory}
                onChange={(e) => setGrocCategory(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] text-xs"
              >
                <option value="Essentials">Essentials</option>
                <option value="Produce">Produce</option>
                <option value="Dairy & Breakfast">Dairy &amp; Breakfast</option>
                <option value="Cleaning">Cleaning</option>
                <option value="Water & Drinks">Water &amp; Drinks</option>
              </select>
            </div>
            <div className="flex gap-2">
              <select
                value={grocAssignee}
                onChange={(e) => setGrocAssignee(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] text-xs"
              >
                <option value="">Anyone can pick up</option>
                {activeHousehold.members.map((m) => (
                  <option key={m.userId} value={m.displayName}>
                    Pickup by: {m.displayName}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#FAA75B] hover:bg-[#F2923E] text-white text-xs font-bold"
              >
                Add Item
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {activeHousehold.groceries.map((g) => (
              <div
                key={g.id}
                className={`w-full p-3.5 rounded-[20px] flex items-center justify-between gap-3 transition ${
                  g.purchased
                    ? 'bg-emerald-50/60'
                    : 'bg-white shadow-[0_6px_18px_rgba(24,22,20,0.04)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleGrocery(activeHousehold.id, g.id, !g.purchased)}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left"
                >
                  <span
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                      g.purchased
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-[#D6D3CB]'
                    }`}
                  >
                    {g.purchased && <Check className="w-3.5 h-3.5" />}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-bold truncate ${
                        g.purchased ? 'line-through text-[#8E8F8B]' : 'text-[#181614]'
                      }`}
                    >
                      {g.name} • <span className="text-[#DD6F2E]">{g.quantity}</span>
                    </p>
                    <p className="text-[11px] text-[#646561]">
                      {g.category}
                      {g.assignedToName ? ` • Assigned: ${g.assignedToName}` : ''}
                    </p>
                  </div>
                </button>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] font-bold text-[#646561]">
                    {g.purchased ? 'Purchased' : 'Needed'}
                  </span>
                  {onDeleteGrocery && (
                    <button
                      type="button"
                      onClick={() => onDeleteGrocery(activeHousehold.id, g.id)}
                      aria-label={`Delete grocery ${g.name}`}
                      className="p-1.5 rounded-lg text-[#8E8F8B] hover:text-rose-600 hover:bg-rose-50 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. MOVE-IN / MOVE-OUT CHECKLIST (Feature 52) */}
      {subTab === 'checklists' && (
        <HouseholdChecklistsTab
          household={activeHousehold}
          onAddChecklistItem={(item) => onAddChecklistItem(activeHousehold.id, item)}
          onToggleChecklistItem={(id, completed) =>
            onToggleChecklistItem(activeHousehold.id, id, completed)
          }
          onDeleteChecklistItem={
            onDeleteChecklistItem
              ? (id) => onDeleteChecklistItem(activeHousehold.id, id)
              : undefined
          }
        />
      )}

      {/* 6. ROOMMATE AGREEMENT BUILDER (Feature 41) */}
      {subTab === 'agreement' && (
        <RoommateAgreementTab
          household={activeHousehold}
          currentUserId={currentUser.id}
          onSaveAgreement={(next) => onSaveAgreement(activeHousehold.id, next)}
        />
      )}

      {showCreateModal && (
        <CreateHouseholdModal
          hhName={hhName}
          setHhName={setHhName}
          hhCity={hhCity}
          setHhCity={setHhCity}
          hhAddress={hhAddress}
          setHhAddress={setHhAddress}
          hhMoveIn={hhMoveIn}
          setHhMoveIn={setHhMoveIn}
          onClose={() => setShowCreateModal(false)}
          onSubmit={() => {
            if (!hhName.trim()) return;
            onCreateHousehold({
              name: hhName.trim(),
              city: hhCity.trim() || 'Ahmedabad',
              addressLabel: hhAddress.trim(),
              moveInDate: hhMoveIn || undefined,
            });
            setHhName('');
            setHhAddress('');
            setShowCreateModal(false);
          }}
        />
      )}
    </div>
  );
}

function CreateHouseholdModal(props: {
  hhName: string;
  setHhName: (v: string) => void;
  hhCity: string;
  setHhCity: (v: string) => void;
  hhAddress: string;
  setHhAddress: (v: string) => void;
  hhMoveIn: string;
  setHhMoveIn: (v: string) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[90] bg-[#181614]/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-[28px] p-5 shadow-2xl space-y-3.5 animate-fade-in">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-[#181614]">Create Private Household</h3>
          <button
            type="button"
            onClick={props.onClose}
            className="w-8 h-8 rounded-full bg-[#F5F4F2] text-[#181614] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-[#646561] mb-1">Household Name *</label>
            <input
              type="text"
              placeholder="e.g., Sunset 3BHK — Bodakdev"
              value={props.hhName}
              onChange={(e) => props.setHhName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] outline-none focus:border-[#FAA75B]"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block font-bold text-[#646561] mb-1">City</label>
              <input
                type="text"
                value={props.hhCity}
                onChange={(e) => props.setHhCity(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#646561] mb-1">Move-in Date</label>
              <input
                type="date"
                value={props.hhMoveIn}
                onChange={(e) => props.setHhMoveIn(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3]"
              />
            </div>
          </div>
          <div>
            <label className="block font-bold text-[#646561] mb-1">Neighborhood / Flat Label</label>
            <input
              type="text"
              placeholder="e.g., Navrangpura near Six Roads"
              value={props.hhAddress}
              onChange={(e) => props.setHhAddress(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3]"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={props.onSubmit}
          className="w-full py-2.5 rounded-xl bg-[#FAA75B] hover:bg-[#F2923E] text-white text-sm font-bold shadow-[0_6px_16px_rgba(250,167,91,0.3)]"
        >
          Create Private Living Space
        </button>
      </div>
    </div>
  );
}
