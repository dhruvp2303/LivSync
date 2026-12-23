import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, CheckCircle2, Plus, Receipt, Trash2, X } from 'lucide-react';
import type {
  ExpenseCategory,
  ExpenseSplitMethod,
  HouseholdExpense,
  HouseholdMember,
  HouseholdSpace,
} from '@/types';
import { calculateExpenseSplits, calculateMemberBalances } from '@/utils/householdPhase5';
import { uploadMediaImage } from '@/services/storageService';

interface Props {
  household: HouseholdSpace;
  currentUserId: string;
  isDemo: boolean;
  onAddExpense: (expense: Omit<HouseholdExpense, 'id' | 'createdAt'>) => void;
  onDeleteExpense?: (expenseId: string) => void;
  onToggleSplitSettled: (expenseId: string, memberUserId: string, nextSettled: boolean) => void;
}

const CATEGORIES: ExpenseCategory[] = ['Rent', 'Utilities', 'Groceries', 'Internet', 'Other'];

export function HouseholdExpensesTab({
  household,
  currentUserId,
  isDemo,
  onAddExpense,
  onDeleteExpense,
  onToggleSplitSettled,
}: Props) {
  const activeMembers = useMemo(
    () => household.members.filter((m) => m.status === 'active'),
    [household.members]
  );

  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Utilities');
  const [totalAmount, setTotalAmount] = useState('');
  const [paidByUserId, setPaidByUserId] = useState(
    activeMembers[0]?.userId || currentUserId
  );
  const [splitMethod, setSplitMethod] = useState<ExpenseSplitMethod>('equal');
  const [participantIds, setParticipantIds] = useState<string[]>(() =>
    activeMembers.map((m) => m.userId)
  );
  const [customInputs, setCustomInputs] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState('');
  const [proofUrl, setProofUrl] = useState('');
  const [uploadingProof, setUploadingProof] = useState(false);
  const [formError, setFormError] = useState('');
  const proofInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setPaidByUserId(activeMembers[0]?.userId || currentUserId);
    setParticipantIds(activeMembers.map((m) => m.userId));
    setCustomInputs({});
    setFormError('');
  }, [household.id, activeMembers, currentUserId]);

  const balances = useMemo(
    () => calculateMemberBalances(household.expenses, household.members),
    [household.expenses, household.members]
  );

  const selectedParticipants: HouseholdMember[] = activeMembers.filter((m) =>
    participantIds.includes(m.userId)
  );

  const handleProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError('');
    setUploadingProof(true);
    const { url, error } = await uploadMediaImage(file, {
      userId: currentUserId,
      folder: 'listings',
      isDemo,
    });
    setUploadingProof(false);
    if (error || !url) setFormError(error || 'Unable to upload receipt.');
    else setProofUrl(url);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!title.trim()) {
      setFormError('Enter an expense description.');
      return;
    }

    const { splits, error } = calculateExpenseSplits({
      totalAmount: Number(totalAmount),
      splitMethod,
      participants: selectedParticipants,
      paidByUserId,
      customInputs,
    });

    if (error) {
      setFormError(error);
      return;
    }

    const payer = activeMembers.find((m) => m.userId === paidByUserId);
    onAddExpense({
      paidByUserId,
      paidByName: payer?.displayName || 'Member',
      title: title.trim(),
      category,
      totalAmount: Math.round(Number(totalAmount)),
      splitMethod,
      expenseDate: new Date().toISOString().slice(0, 10),
      notes: notes.trim(),
      proofUrl: proofUrl || undefined,
      splits,
    });

    setTitle('');
    setTotalAmount('');
    setNotes('');
    setProofUrl('');
    setCustomInputs({});
    setShowAdd(false);
  };

  return (
    <div className="space-y-4">
      {/* Balances Summary */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
              <Receipt className="w-4 h-4 text-blue-600" />
              <span>Shared Expense Balances</span>
            </h3>
            <p className="text-[11px] text-slate-500">
              Ledger tracking only — settle directly via UPI/bank transfer and mark shares paid.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="px-3.5 py-2 rounded-xl bg-[#1D7AFC] hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Expense</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {balances.map((b) => (
            <div
              key={b.userId}
              className="p-3 rounded-xl bg-slate-50 border border-slate-200/70"
            >
              <p className="text-xs font-bold text-slate-900 truncate">{b.displayName}</p>
              <p
                className={`text-sm font-extrabold mt-0.5 ${
                  b.netBalance > 0
                    ? 'text-emerald-600'
                    : b.netBalance < 0
                    ? 'text-rose-600'
                    : 'text-slate-600'
                }`}
              >
                {b.netBalance > 0
                  ? `+₹${b.netBalance.toLocaleString()} owed to them`
                  : b.netBalance < 0
                  ? `-₹${Math.abs(b.netBalance).toLocaleString()} owes`
                  : 'All settled ✓'}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Expense Ledger */}
      {household.expenses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-xs text-slate-500">
          No shared expenses recorded yet. Add monthly rent, electricity, Wi-Fi, or groceries above.
        </div>
      ) : (
        <div className="space-y-3">
          {household.expenses.map((exp) => (
            <div
              key={exp.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold">
                      {exp.category}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold capitalize">
                      {exp.splitMethod} split
                    </span>
                  </div>
                  <h4 className="text-sm font-extrabold text-slate-900 mt-1">{exp.title}</h4>
                  <p className="text-[11px] text-slate-500">
                    Paid by <strong>{exp.paidByName}</strong> on {exp.expenseDate}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-base font-extrabold text-slate-900">
                    ₹{exp.totalAmount.toLocaleString()}
                  </span>
                  {onDeleteExpense && (
                    <button
                      type="button"
                      onClick={() => onDeleteExpense(exp.id)}
                      aria-label={`Delete expense ${exp.title}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {exp.notes && <p className="text-xs text-slate-600">{exp.notes}</p>}

              {exp.proofUrl && (
                <img
                  src={exp.proofUrl}
                  alt="Expense receipt"
                  className="max-h-40 rounded-xl border border-slate-200 object-cover"
                />
              )}

              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                {exp.splits.map((sp) => (
                  <div
                    key={sp.memberUserId}
                    className="flex items-center justify-between text-xs py-1"
                  >
                    <span className="text-slate-700 font-medium">
                      {sp.memberName}
                      {sp.percentage != null ? ` (${sp.percentage}%)` : ''}
                    </span>
                    <div className="flex items-center gap-2.5">
                      <span className="font-bold text-slate-900">
                        ₹{sp.shareAmount.toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onToggleSplitSettled(exp.id, sp.memberUserId, !sp.isSettled)
                        }
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition ${
                          sp.isSettled
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>{sp.isSettled ? 'Paid' : 'Mark Paid'}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Expense Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-[90] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 p-5 shadow-2xl space-y-3.5 max-h-[90vh] overflow-y-auto animate-fade-in">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Log Shared Expense</h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Title *</label>
                <input
                  type="text"
                  placeholder="e.g., Torrent Power Electricity Bill"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Total Amount (₹) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={totalAmount}
                    onChange={(e) => setTotalAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Paid By
                  </label>
                  <select
                    value={paidByUserId}
                    onChange={(e) => setPaidByUserId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  >
                    {activeMembers.map((m) => (
                      <option key={m.userId} value={m.userId}>
                        {m.displayName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Split Method
                  </label>
                  <select
                    value={splitMethod}
                    onChange={(e) => setSplitMethod(e.target.value as ExpenseSplitMethod)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  >
                    <option value="equal">Equal Split</option>
                    <option value="custom">Custom Amounts</option>
                    <option value="percentage">Percentage (%)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
                  Participants
                </label>
                <div className="space-y-1.5">
                  {activeMembers.map((m) => {
                    const checked = participantIds.includes(m.userId);
                    return (
                      <div
                        key={m.userId}
                        className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200/70 text-xs"
                      >
                        <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setParticipantIds((prev) =>
                                prev.includes(m.userId)
                                  ? prev.filter((id) => id !== m.userId)
                                  : [...prev, m.userId]
                              )
                            }
                          />
                          <span>{m.displayName}</span>
                        </label>
                        {checked && splitMethod !== 'equal' && (
                          <input
                            type="number"
                            min={0}
                            step={splitMethod === 'percentage' ? '0.1' : '1'}
                            placeholder={splitMethod === 'percentage' ? '%' : '₹'}
                            value={customInputs[m.userId] ?? ''}
                            onChange={(e) =>
                              setCustomInputs((prev) => ({
                                ...prev,
                                [m.userId]: Number(e.target.value),
                              }))
                            }
                            className="w-24 px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Notes / Proof (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Optional bill note..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs mb-2"
                />
                <input
                  ref={proofInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleProofUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => proofInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{uploadingProof ? 'Uploading...' : proofUrl ? 'Receipt Attached ✓' : 'Attach Bill Photo'}</span>
                </button>
              </div>

              <button
                type="submit"
                disabled={uploadingProof}
                className="w-full py-2.5 rounded-xl bg-[#1D7AFC] hover:bg-blue-700 text-white text-sm font-bold"
              >
                Save Shared Expense
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
