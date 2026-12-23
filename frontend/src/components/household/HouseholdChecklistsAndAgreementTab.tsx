import { useState } from 'react';
import { Check, ClipboardList, Download, FileText, Plus, Trash2 } from 'lucide-react';
import type {
  HouseholdChecklistItem,
  HouseholdSpace,
  RoommateAgreementData,
} from '@/types';
import {
  formatAgreementExportText,
  formatChecklistExportText,
} from '@/utils/householdPhase5';

interface ChecklistProps {
  household: HouseholdSpace;
  onAddChecklistItem: (item: Omit<HouseholdChecklistItem, 'id'>) => void;
  onToggleChecklistItem: (itemId: string, completed: boolean) => void;
  onDeleteChecklistItem?: (itemId: string) => void;
}

export function HouseholdChecklistsTab({
  household,
  onAddChecklistItem,
  onToggleChecklistItem,
  onDeleteChecklistItem,
}: ChecklistProps) {
  const [checklistType, setChecklistType] = useState<'move_in' | 'move_out'>('move_in');
  const [title, setTitle] = useState('');
  const [assignedToName, setAssignedToName] = useState(
    household.members[0]?.displayName || 'All Members'
  );
  const [notes, setNotes] = useState('');

  const items = household.checklists.filter((c) => c.checklistType === checklistType);

  const handleDownloadChecklist = () => {
    const text = formatChecklistExportText(household.name, checklistType, household.checklists);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${household.name.toLowerCase().replace(/\s+/g, '-')}-${checklistType}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
              <ClipboardList className="w-4 h-4 text-blue-600" />
              <span>Move-in / Move-out Checklists</span>
            </h3>
            <p className="text-[11px] text-slate-500">
              Track keys, meter readings, room condition notes, and handover steps.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadChecklist}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl">
          {[
            { id: 'move_in' as const, label: 'Move-in Checklist' },
            { id: 'move_out' as const, label: 'Move-out Handover' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setChecklistType(tab.id)}
              className={`py-2 rounded-lg text-xs font-bold transition ${
                checklistType === tab.id
                  ? 'bg-white text-blue-600 shadow-2xs'
                  : 'text-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            onAddChecklistItem({
              checklistType,
              title: title.trim(),
              assignedToName,
              notes: notes.trim(),
              completed: false,
            });
            setTitle('');
            setNotes('');
          }}
          className="grid grid-cols-1 sm:grid-cols-4 gap-2"
        >
          <input
            type="text"
            placeholder="Add moving task..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="sm:col-span-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
          />
          <select
            value={assignedToName}
            onChange={(e) => setAssignedToName(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
          >
            <option value="All Members">All Members</option>
            {household.members.map((m) => (
              <option key={m.userId} value={m.displayName}>
                {m.displayName}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="px-3 py-2 rounded-xl bg-[#1D7AFC] hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Task</span>
          </button>
        </form>
      </div>

      <div className="space-y-2.5">
        {items.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-xs text-slate-500">
            No items on this checklist yet. Add your first task above!
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className={`w-full p-3.5 rounded-2xl border flex items-start justify-between gap-3 transition ${
                item.completed
                  ? 'bg-emerald-50/50 border-emerald-200/70'
                  : 'bg-white border-slate-200/80 hover:border-blue-200'
              }`}
            >
              <button
                type="button"
                onClick={() => onToggleChecklistItem(item.id, !item.completed)}
                className="flex items-start gap-3 flex-1 min-w-0 text-left"
              >
                <span
                  className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                    item.completed
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-white border-slate-300'
                  }`}
                >
                  {item.completed && <Check className="w-3.5 h-3.5" />}
                </span>
                <div className="flex-1 min-w-0">
                  <p
                    className={`text-xs font-bold ${
                      item.completed ? 'line-through text-slate-500' : 'text-slate-900'
                    }`}
                  >
                    {item.title}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Assigned to: {item.assignedToName}
                    {item.notes ? ` • ${item.notes}` : ''}
                  </p>
                </div>
              </button>
              {onDeleteChecklistItem && (
                <button
                  type="button"
                  onClick={() => onDeleteChecklistItem(item.id)}
                  aria-label={`Delete task ${item.title}`}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

interface AgreementProps {
  household: HouseholdSpace;
  currentUserId: string;
  onSaveAgreement: (next: RoommateAgreementData) => void;
}

export function RoommateAgreementTab({
  household,
  currentUserId,
  onSaveAgreement,
}: AgreementProps) {
  const [draft, setDraft] = useState<RoommateAgreementData>(household.agreement);
  const [savedNotice, setSavedNotice] = useState(false);

  const isAcknowledged = draft.acknowledgedUserIds.includes(currentUserId);

  const handleSave = (nextAgreement: RoommateAgreementData) => {
    const stamped = { ...nextAgreement, updatedAt: new Date().toISOString() };
    setDraft(stamped);
    onSaveAgreement(stamped);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleExport = () => {
    const text = formatAgreementExportText(household, draft);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${household.name.toLowerCase().replace(/\s+/g, '-')}-agreement-summary.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-blue-600" />
            <span>Roommate Expectations &amp; Agreement Builder</span>
          </h3>
          <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200/70 rounded-lg px-2.5 py-1.5 mt-1.5">
            <strong>Planning Aid Only:</strong> Helps flatmates align on house expectations. This summary is not a substitute for formal legal advice or a rental lease.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export</span>
        </button>
      </div>

      <div className="space-y-3 text-xs">
        {(
          [
            ['rentSchedule', 'Rent Schedule & Payment Tracking'],
            ['billsSplitRule', 'Utilities, Wi-Fi & Bills Split'],
            ['choreExpectations', 'Chores & Cleaning Cadence'],
            ['guestPolicy', 'Guests & Overnight Visitors'],
            ['quietHours', 'Quiet Hours & Work Calls'],
            ['sharedSpacesRule', 'Kitchen, Fridge & Shared Spaces'],
          ] as [keyof RoommateAgreementData, string][]
        ).map(([field, label]) => (
          <div key={field}>
            <label className="block font-bold text-slate-700 mb-1">{label}</label>
            <textarea
              rows={2}
              value={String(draft[field] || '')}
              onChange={(e) => setDraft({ ...draft, [field]: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs outline-none focus:border-blue-500 resize-none"
            />
          </div>
        ))}
      </div>

      {/* Acknowledgements */}
      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2">
        <p className="text-[11px] font-bold text-slate-600">
          Member Acknowledgements ({draft.acknowledgedUserIds.length}/{household.members.length})
        </p>
        <div className="flex flex-wrap gap-1.5">
          {household.members.map((m) => {
            const ack = draft.acknowledgedUserIds.includes(m.userId);
            return (
              <span
                key={m.userId}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  ack ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {m.displayName} {ack ? '✓' : 'Pending'}
              </span>
            );
          })}
        </div>
      </div>

      {savedNotice && (
        <p className="text-xs font-bold text-emerald-700">Agreement summary saved!</p>
      )}

      <div className="flex flex-col sm:flex-row gap-2.5">
        <button
          type="button"
          onClick={() => handleSave(draft)}
          className="flex-1 py-2.5 rounded-xl bg-[#1D7AFC] hover:bg-blue-700 text-white text-xs font-bold"
        >
          Save Expectations
        </button>
        <button
          type="button"
          onClick={() => {
            const nextAck = isAcknowledged
              ? draft.acknowledgedUserIds.filter((id) => id !== currentUserId)
              : [...draft.acknowledgedUserIds, currentUserId];
            handleSave({ ...draft, acknowledgedUserIds: nextAck });
          }}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold border transition ${
            isAcknowledged
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-slate-900 border-slate-900 text-white'
          }`}
        >
          {isAcknowledged ? 'Acknowledged by You ✓' : 'Acknowledge Summary'}
        </button>
      </div>
    </div>
  );
}
