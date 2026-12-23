import { X, MapPin, Clock, Users2, Heart, CheckCircle2, Bell } from 'lucide-react';
import type { CommunityEvent } from '@/types';
import { Avatar } from '@/components/ui/Avatar';
import { useModalA11y } from '@/hooks/useModalA11y';

interface Props {
  event: CommunityEvent | null;
  isSaved: boolean;
  isRsvped: boolean;
  isReminded?: boolean;
  onToggleSave: (id: string) => void;
  onToggleRsvp: (id: string) => void;
  onToggleReminder?: (id: string) => void;
  onClose: () => void;
}

export function EventDetailModal({
  event,
  isSaved,
  isRsvped,
  isReminded = false,
  onToggleSave,
  onToggleRsvp,
  onToggleReminder,
  onClose,
}: Props) {
  useModalA11y(Boolean(event), onClose);
  if (!event) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs"
    >
      <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col animate-fade-in">
        <div className="relative h-52 bg-slate-100 shrink-0">
          <img src={event.photoUrl} alt={event.title} className="w-full h-full object-cover" />
          <button
            onClick={onClose}
            aria-label="Close event modal"
            className="absolute top-3 left-3 w-9 h-9 rounded-full bg-white/95 backdrop-blur-md flex items-center justify-center text-slate-700 shadow"
          >
            <X className="w-4 h-4" />
          </button>
          <button
            onClick={() => onToggleSave(event.id)}
            aria-label={isSaved ? 'Unsave event' : 'Save event'}
            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 backdrop-blur-md flex items-center justify-center shadow"
          >
            <Heart
              className={`w-4 h-4 ${isSaved ? 'fill-blue-600 text-blue-600' : 'text-slate-700'}`}
            />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-600 text-[11px] font-bold">
                {event.category}
              </span>
              <span className="text-sm font-extrabold text-blue-600">
                {event.price === 0 ? 'Free Entry' : `₹${event.price}`}
              </span>
            </div>
            <h2 className="text-lg font-extrabold text-slate-900 mt-2">{event.title}</h2>
            <div className="mt-2 space-y-1 text-xs text-slate-500">
              <p className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>{event.locality}</span>
              </p>
              <p className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  {event.dateLabel}, {event.timeLabel}
                </span>
              </p>
              <p className="flex items-center gap-1.5">
                <Users2 className="w-3.5 h-3.5 text-slate-400" />
                <span>{event.attendeesCount + (isRsvped ? 1 : 0)} flatmates attending</span>
              </p>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{event.description}</p>

          <div className="flex flex-wrap gap-1.5">
            {event.tags.map((tag) => (
              <span
                key={tag}
                className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-medium"
              >
                {tag}
              </span>
            ))}
          </div>

          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center gap-3">
            <Avatar src={event.organizerAvatar} name={event.organizerName} size="md" className="rounded-full" />
            <div>
              <div className="text-[11px] text-slate-400 font-semibold uppercase">Hosted by</div>
              <div className="text-xs font-bold text-slate-900">{event.organizerName}</div>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-100 bg-white flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onToggleRsvp(event.id)}
            className={`flex-1 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition ${
              isRsvped
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-[#1D7AFC] hover:bg-blue-700 text-white shadow-sm'
            }`}
          >
            {isRsvped ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>RSVP Confirmed (Cancel)</span>
              </>
            ) : (
              <span>RSVP to Event</span>
            )}
          </button>
          {onToggleReminder && (
            <button
              type="button"
              onClick={() => onToggleReminder(event.id)}
              aria-label={isReminded ? 'Disable reminder' : 'Set reminder'}
              className={`px-3.5 py-3 rounded-xl border font-bold text-xs flex items-center gap-1.5 transition shrink-0 ${
                isReminded
                  ? 'bg-blue-50 border-blue-200 text-blue-700'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Bell className={`w-4 h-4 ${isReminded ? 'fill-blue-600 text-blue-600' : ''}`} />
              <span>{isReminded ? 'Reminder On' : 'Remind Me'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
