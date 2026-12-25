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
      className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-[#181614]/45 backdrop-blur-xs"
    >
      <div className="w-full max-w-md bg-white rounded-t-[28px] sm:rounded-[28px] overflow-hidden shadow-2xl max-h-[90vh] flex flex-col animate-fade-in">
        <div className="relative h-56 bg-[#F5F4F2] shrink-0">
          <img src={event.photoUrl} alt={event.title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#181614]/65 via-transparent to-transparent" />
          <button
            onClick={onClose}
            aria-label="Close event modal"
            className="absolute top-3.5 left-3.5 w-9 h-9 rounded-full bg-white/95 backdrop-blur-md flex items-center justify-center text-[#181614] shadow"
          >
            <X className="w-4 h-4" />
          </button>
          <button
            onClick={() => onToggleSave(event.id)}
            aria-label={isSaved ? 'Unsave event' : 'Save event'}
            className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-white/95 backdrop-blur-md flex items-center justify-center shadow"
          >
            <Heart
              className={`w-4 h-4 ${isSaved ? 'fill-[#FAA75B] text-[#FAA75B]' : 'text-[#181614]'}`}
            />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#FDF1E4] text-[#DD6F2E] text-[11px] font-bold">
                {event.category}
              </span>
              <span className="text-sm font-extrabold text-[#DD6F2E]">
                {event.price === 0 ? 'Free Entry' : `₹${event.price}`}
              </span>
            </div>
            <h2 className="text-lg font-extrabold text-[#181614] mt-2">{event.title}</h2>
            <div className="mt-2 space-y-1 text-xs text-[#646561]">
              <p className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#FAA75B]" />
                <span>{event.locality}</span>
              </p>
              <p className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#8E8F8B]" />
                <span>
                  {event.dateLabel}, {event.timeLabel}
                </span>
              </p>
              <p className="flex items-center gap-1.5">
                <Users2 className="w-3.5 h-3.5 text-[#8E8F8B]" />
                <span>{event.attendeesCount + (isRsvped ? 1 : 0)} flatmates attending</span>
              </p>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-[#646561] leading-relaxed">{event.description}</p>

          <div className="flex flex-wrap gap-1.5">
            {event.tags.map((tag) => (
              <span
                key={tag}
                className="px-2.5 py-1 rounded-lg bg-[#F5F4F2] text-[#181614] text-[11px] font-medium"
              >
                {tag}
              </span>
            ))}
          </div>

          <div className="p-3 rounded-2xl bg-[#FAFAFB] flex items-center gap-3">
            <Avatar src={event.organizerAvatar} name={event.organizerName} size="md" className="rounded-full" />
            <div>
              <div className="text-[11px] text-[#8E8F8B] font-semibold uppercase">Hosted by</div>
              <div className="text-xs font-bold text-[#181614]">{event.organizerName}</div>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-[#F1EFEA] bg-white flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onToggleRsvp(event.id)}
            className={`flex-1 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition ${
              isRsvped
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-[#FAA75B] hover:bg-[#F2923E] text-[#181614] shadow-[0_6px_16px_rgba(250,167,91,0.32)]'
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
              className={`px-3.5 py-3 rounded-xl font-bold text-xs flex items-center gap-1.5 transition shrink-0 ${
                isReminded
                  ? 'bg-[#FDF1E4] text-[#DD6F2E]'
                  : 'bg-[#F5F4F2] text-[#646561] hover:bg-[#EAE8E3]'
              }`}
            >
              <Bell className={`w-4 h-4 ${isReminded ? 'fill-[#FAA75B] text-[#FAA75B]' : ''}`} />
              <span>{isReminded ? 'Reminder On' : 'Remind Me'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
