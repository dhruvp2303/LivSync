import type {
  ExpenseSplitMethod,
  HouseholdChecklistItem,
  HouseholdExpense,
  HouseholdExpenseSplit,
  HouseholdMember,
  HouseholdSpace,
  RoommateAgreementData,
} from '@/types';

/**
 * Verifies whether a user holds active membership in a private household.
 */
export function isAuthorizedHouseholdMember(
  household: Pick<HouseholdSpace, 'createdBy' | 'members'>,
  userId: string
): boolean {
  if (!userId) return false;
  return household.members.some((m) => m.userId === userId && m.status === 'active');
}

/**
 * Calculates integer expense shares with exact sum conservation (sum(shares) === totalAmount)
 * across equal, custom, and percentage splits.
 */
export function calculateExpenseSplits(params: {
  totalAmount: number;
  splitMethod: ExpenseSplitMethod;
  participants: HouseholdMember[];
  paidByUserId: string;
  customInputs?: Record<string, number>;
}): { splits: HouseholdExpenseSplit[]; error: string | null } {
  const { totalAmount, splitMethod, participants, paidByUserId, customInputs = {} } = params;
  const roundedTotal = Math.round(totalAmount);

  if (roundedTotal <= 0 || !Number.isFinite(roundedTotal)) {
    return { splits: [], error: 'Total amount must be greater than zero.' };
  }
  if (participants.length === 0) {
    return { splits: [], error: 'Select at least one household participant.' };
  }

  if (splitMethod === 'equal') {
    const count = participants.length;
    const base = Math.floor(roundedTotal / count);
    let remainder = roundedTotal - base * count;

    const splits: HouseholdExpenseSplit[] = participants.map((m) => {
      const extra = remainder > 0 ? 1 : 0;
      if (remainder > 0) remainder -= 1;
      const shareAmount = base + extra;
      return {
        memberUserId: m.userId,
        memberName: m.displayName,
        shareAmount,
        percentage: Number(((shareAmount / roundedTotal) * 100).toFixed(2)),
        isSettled: m.userId === paidByUserId,
      };
    });
    return { splits, error: null };
  }

  if (splitMethod === 'percentage') {
    const rawPcts = participants.map((m) => Number(customInputs[m.userId] ?? 0));
    const pctSum = rawPcts.reduce((acc, v) => acc + v, 0);
    if (rawPcts.some((v) => v < 0 || !Number.isFinite(v))) {
      return { splits: [], error: 'Percentages must be zero or positive.' };
    }
    if (Math.abs(pctSum - 100) > 0.05) {
      return {
        splits: [],
        error: `Percentages must sum to 100% (currently ${pctSum.toFixed(1)}%).`,
      };
    }

    const floors = rawPcts.map((pct) => Math.floor((roundedTotal * pct) / 100));
    let remainder = roundedTotal - floors.reduce((acc, v) => acc + v, 0);

    // Largest-remainder adjustment so exact total matches roundedTotal
    const remaindersOrder = rawPcts
      .map((pct, idx) => ({ idx, frac: (roundedTotal * pct) / 100 - floors[idx] }))
      .sort((a, b) => b.frac - a.frac);

    let cursor = 0;
    while (remainder > 0 && cursor < remaindersOrder.length) {
      floors[remaindersOrder[cursor].idx] += 1;
      remainder -= 1;
      cursor += 1;
    }

    const splits: HouseholdExpenseSplit[] = participants.map((m, idx) => ({
      memberUserId: m.userId,
      memberName: m.displayName,
      shareAmount: floors[idx],
      percentage: Number(rawPcts[idx].toFixed(2)),
      isSettled: m.userId === paidByUserId,
    }));
    return { splits, error: null };
  }

  // Custom exact split
  const amounts = participants.map((m) => Math.round(Number(customInputs[m.userId] ?? 0)));
  if (amounts.some((a) => a < 0 || !Number.isFinite(a))) {
    return { splits: [], error: 'Custom amounts cannot be negative.' };
  }
  const sum = amounts.reduce((acc, a) => acc + a, 0);
  if (sum !== roundedTotal) {
    return {
      splits: [],
      error: `Custom shares (₹${sum.toLocaleString()}) must equal ₹${roundedTotal.toLocaleString()}.`,
    };
  }

  const splits: HouseholdExpenseSplit[] = participants.map((m, idx) => ({
    memberUserId: m.userId,
    memberName: m.displayName,
    shareAmount: amounts[idx],
    percentage: Number(((amounts[idx] / roundedTotal) * 100).toFixed(2)),
    isSettled: m.userId === paidByUserId,
  }));
  return { splits, error: null };
}

export interface MemberBalanceSummary {
  userId: string;
  displayName: string;
  totalOwedToOthers: number;
  totalOwedToMember: number;
  netBalance: number; // positive = owed to this member; negative = member owes others
}

/**
 * Computes transparent outstanding balances across unsettled household expenses.
 */
export function calculateMemberBalances(
  expenses: HouseholdExpense[],
  members: HouseholdMember[]
): MemberBalanceSummary[] {
  const activeMembers = members.filter((m) => m.status === 'active');
  const map = new Map<string, MemberBalanceSummary>();

  activeMembers.forEach((m) => {
    map.set(m.userId, {
      userId: m.userId,
      displayName: m.displayName,
      totalOwedToOthers: 0,
      totalOwedToMember: 0,
      netBalance: 0,
    });
  });

  expenses.forEach((exp) => {
    exp.splits.forEach((sp) => {
      if (sp.isSettled || sp.memberUserId === exp.paidByUserId) return;
      const debtor = map.get(sp.memberUserId);
      const payer = map.get(exp.paidByUserId);
      if (debtor) debtor.totalOwedToOthers += sp.shareAmount;
      if (payer) payer.totalOwedToMember += sp.shareAmount;
    });
  });

  return Array.from(map.values()).map((entry) => ({
    ...entry,
    netBalance: entry.totalOwedToMember - entry.totalOwedToOthers,
  }));
}

/**
 * Exports a clean roommate expectations summary containing only the current household agreement.
 */
export function formatAgreementExportText(
  household: Pick<HouseholdSpace, 'name' | 'city' | 'members'>,
  agreement: RoommateAgreementData
): string {
  const memberNames = household.members.map((m) => m.displayName).join(', ');
  const ackNames = household.members
    .filter((m) => agreement.acknowledgedUserIds.includes(m.userId))
    .map((m) => m.displayName);

  return [
    `LIVSYNC ROOMMATE EXPECTATIONS SUMMARY (PLANNING AID — NOT LEGAL ADVICE)`,
    `Household: ${household.name} (${household.city})`,
    `Members: ${memberNames}`,
    `Last Updated: ${new Date(agreement.updatedAt).toLocaleString()}`,
    ``,
    `1. Rent Schedule & Due Dates: ${agreement.rentSchedule || 'Not specified'}`,
    `2. Utilities & Bills Split: ${agreement.billsSplitRule || 'Not specified'}`,
    `3. Chores & Cleaning Expectations: ${agreement.choreExpectations || 'Not specified'}`,
    `4. Guest & Overnight Policy: ${agreement.guestPolicy || 'Not specified'}`,
    `5. Quiet Hours: ${agreement.quietHours || 'Not specified'}`,
    `6. Shared Kitchen & Common Spaces: ${agreement.sharedSpacesRule || 'Not specified'}`,
    ``,
    `Acknowledged by: ${ackNames.length > 0 ? ackNames.join(', ') : 'Pending acknowledgements'}`,
    ``,
    `Note: This summary is a collaborative household planning aid and is not a substitute for formal legal counsel or a signed lease.`,
  ].join('\n');
}

/**
 * Exports clean Move-in / Move-out checklist summary containing only current household tasks.
 */
export function formatChecklistExportText(
  householdName: string,
  checklistType: 'move_in' | 'move_out',
  items: HouseholdChecklistItem[]
): string {
  const filtered = items.filter((i) => i.checklistType === checklistType);
  const label = checklistType === 'move_in' ? 'MOVE-IN CHECKLIST' : 'MOVE-OUT CHECKLIST';
  const lines = [
    `LIVSYNC ${label} — ${householdName}`,
    `Generated: ${new Date().toLocaleString()}`,
    ``,
    ...filtered.map(
      (item) =>
        `[${item.completed ? 'x' : ' '}] ${item.title} (Assigned: ${item.assignedToName})${
          item.notes ? ` — Notes: ${item.notes}` : ''
        }`
    ),
  ];
  return lines.join('\n');
}
