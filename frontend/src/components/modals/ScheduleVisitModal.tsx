import { useState } from 'react';
import { X, Calendar, Video, MapPin, CheckCircle2 } from 'lucide-react';
import { useModalA11y } from '@/hooks/useModalA11y';

interface Props {
  isOpen: boolean;
  listingTitle: string;
  ownerName: string;
  slots: string[];
  onClose: () => void;
  onSubmit: (data: { visitMode: 'in-person' | 'virtual'; proposedSlot: string; note: string }) => void;
}

const DEFAULT_SLOTS = [
  'Tomorrow • 6:00 PM - 7:00 PM',
  'Saturday • 11:00 AM - 1:00 PM',
  'Sunday • 3:00 PM - 5:00 PM',
];

const CUSTOM_TIMES = [
  '10:00 AM - 11:00 AM',
  '12:00 PM - 2:00 PM',
  '4:00 PM - 6:00 PM',
  '6:30 PM - 8:00 PM',
];

export function ScheduleVisitModal({
  isOpen,
  listingTitle,
  ownerName,
  slots,
  onClose,
  onSubmit,
}: Props) {
  const availableSlots = slots.length > 0 ? slots : DEFAULT_SLOTS;
  const [visitMode, setVisitMode] = useState<'in-person' | 'virtual'>('in-person');
  const [selectedSlot, setSelectedSlot] = useState(availableSlots[0]);
  const [useCustomSlot, setUseCustomSlot] = useState(false);
  const [customDate, setCustomDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [customTime, setCustomTime] = useState(CUSTOM_TIMES[0]);
  const [slotError, setSlotError] = useState('');
  const [note, setNote] = useState('');

  useModalA11y(isOpen, onClose);
  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let finalSlot = selectedSlot;
    if (useCustomSlot) {
      if (!customDate) {
        setSlotError('Please pick a preferred visit date.');
        return;
      }
      const parsed = new Date(`${customDate}T00:00:00`);
      const label = Number.isNaN(parsed.getTime())
        ? customDate
        : parsed.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
      finalSlot = `${label} • ${customTime}`;
    }
    setSlotError('');
    onSubmit({ visitMode, proposedSlot: finalSlot, note: note.trim() });
    setNote('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-[#181614]/45 backdrop-blur-xs"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-white rounded-t-[28px] sm:rounded-[28px] p-5 shadow-2xl space-y-4 animate-fade-in"
      >
        <div className="flex items-start justify-between border-b border-[#F1EFEA] pb-3">
          <div>
            <h3 className="text-base font-extrabold text-[#181614]">Schedule a Room Visit</h3>
            <p className="text-xs text-[#646561] mt-0.5">
              {listingTitle} • Hosted by {ownerName}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close schedule visit modal"
            onClick={onClose}
            className="p-1.5 rounded-full text-[#8E8F8B] hover:bg-[#F5F4F2]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode */}
        <div>
          <label className="text-[11px] font-bold uppercase text-[#8E8F8B] block mb-1.5">
            Viewing Mode
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setVisitMode('in-person')}
              className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition ${
                visitMode === 'in-person'
                  ? 'bg-[#FDF1E4] border-[#FAA75B] text-[#DD6F2E]'
                  : 'bg-white border-[#EAE8E3] text-[#646561]'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>In-Person Tour</span>
            </button>
            <button
              type="button"
              onClick={() => setVisitMode('virtual')}
              className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition ${
                visitMode === 'virtual'
                  ? 'bg-[#FDF1E4] border-[#FAA75B] text-[#DD6F2E]'
                  : 'bg-white border-[#EAE8E3] text-[#646561]'
              }`}
            >
              <Video className="w-3.5 h-3.5" />
              <span>Virtual Video Tour</span>
            </button>
          </div>
        </div>

        {/* Time Slots */}
        <div>
          <label className="text-[11px] font-bold uppercase text-[#8E8F8B] block mb-1.5">
            Select Owner Slot
          </label>
          <div className="space-y-2">
            {availableSlots.map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => {
                  setUseCustomSlot(false);
                  setSelectedSlot(slot);
                }}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition ${
                  !useCustomSlot && selectedSlot === slot
                    ? 'bg-[#FDF1E4] border-[#FAA75B] text-[#9A471A]'
                    : 'bg-white border-[#EAE8E3] text-[#181614] hover:bg-[#FAFAFB]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-[#FAA75B] shrink-0" />
                  <span>{slot}</span>
                </span>
                {!useCustomSlot && selectedSlot === slot && (
                  <CheckCircle2 className="w-4 h-4 text-[#FAA75B]" />
                )}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setUseCustomSlot(true)}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition ${
                useCustomSlot
                  ? 'bg-[#FDF1E4] border-[#FAA75B] text-[#9A471A]'
                  : 'bg-white border-[#EAE8E3] text-[#181614] hover:bg-[#FAFAFB]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-[#FAA75B] shrink-0" />
                <span>Pick custom date &amp; time slot</span>
              </span>
              {useCustomSlot && <CheckCircle2 className="w-4 h-4 text-[#FAA75B]" />}
            </button>

            {useCustomSlot && (
              <div className="grid grid-cols-2 gap-2 pt-1 animate-fade-in">
                <input
                  type="date"
                  min={new Date().toISOString().slice(0, 10)}
                  value={customDate}
                  onChange={(e) => {
                    setSlotError('');
                    setCustomDate(e.target.value);
                  }}
                  className="px-3 py-2 rounded-xl border border-[#EAE8E3] text-xs outline-none focus:border-[#FAA75B]"
                />
                <select
                  value={customTime}
                  onChange={(e) => setCustomTime(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#EAE8E3] text-xs bg-white outline-none focus:border-[#FAA75B]"
                >
                  {CUSTOM_TIMES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {slotError && <p className="text-[11px] font-semibold text-rose-600">{slotError}</p>}
          </div>
        </div>

        <div>
          <label className="text-[11px] font-bold uppercase text-[#8E8F8B] block mb-1.5">
            Optional Note
          </label>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Share your preferred move-in date or questions for the visit..."
            className="w-full px-3.5 py-2 rounded-xl border border-[#EAE8E3] text-xs outline-none resize-none focus:border-[#FAA75B]"
          />
        </div>

        <p className="text-[11px] text-[#8E8F8B]">
          Exact property address is shared only after the host confirms your visit.
        </p>

        <button
          type="submit"
          className="w-full py-3 rounded-xl bg-[#363E47] hover:bg-[#282E35] text-white text-sm font-bold shadow-[0_8px_20px_rgba(54,62,71,0.28)] transition"
        >
          Send Visit Request
        </button>
      </form>
    </div>
  );
}
