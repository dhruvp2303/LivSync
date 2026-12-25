import { useState } from 'react';
import { Calendar, X } from 'lucide-react';
import type { CommunityEvent } from '@/types';
import { useModalA11y } from '@/hooks/useModalA11y';

interface Props {
  isOpen: boolean;
  defaultCity: string;
  onClose: () => void;
  onCreateEvent: (
    event: Omit<CommunityEvent, 'id' | 'attendeesCount' | 'organizerName' | 'organizerAvatar'>
  ) => void;
}

const DEFAULT_EVENT_IMG =
  'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?w=900&auto=format&fit=crop&q=80';

export function CreateEventModal({ isOpen, defaultCity, onClose, onCreateEvent }: Props) {
  const [title, setTitle] = useState('');
  const [city, setCity] = useState(defaultCity || 'Ahmedabad');
  const [locality, setLocality] = useState('');
  const [dateLabel, setDateLabel] = useState('This Saturday');
  const [timeLabel, setTimeLabel] = useState('5:30 PM');
  const [price, setPrice] = useState('0');
  const [category, setCategory] = useState<CommunityEvent['category']>('Mixer');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  useModalA11y(isOpen, onClose);
  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !locality.trim()) {
      setError('Please enter both an event title and neighborhood location.');
      return;
    }

    onCreateEvent({
      title: title.trim(),
      city: city.trim() || 'Ahmedabad',
      locality: locality.trim(),
      dateLabel: dateLabel.trim() || 'Upcoming Weekend',
      timeLabel: timeLabel.trim() || '6:00 PM',
      price: Math.max(0, Number(price) || 0),
      category,
      photoUrl: DEFAULT_EVENT_IMG,
      description:
        description.trim() ||
        'Local roommate meetup and flat-hunting social organized by LivSync members.',
      tags: [category, city.trim() || 'Community'],
    });

    setTitle('');
    setLocality('');
    setDescription('');
    setError('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[120] bg-[#181614]/45 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md bg-white rounded-[28px] p-5 shadow-2xl space-y-3.5 animate-fade-in">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-[#181614] flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#FAA75B]" />
            <span>Host a Local Community Event</span>
          </h3>
          <button
            type="button"
            aria-label="Close event creation modal"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F5F4F2] text-[#181614] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-[11px] font-bold text-[#646561] mb-1">
              Event Title *
            </label>
            <input
              type="text"
              placeholder="e.g., Bodakdev Coliving Coffee Meetup"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] text-xs outline-none focus:border-[#FAA75B]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-[#646561] mb-1">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#646561] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CommunityEvent['category'])}
                className="w-full px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] text-xs"
              >
                <option value="Mixer">Mixer</option>
                <option value="Open House">Open House</option>
                <option value="Coliving">Coliving</option>
                <option value="Workshop">Workshop</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#646561] mb-1">
              Public Venue / Neighborhood *
            </label>
            <input
              type="text"
              placeholder="e.g., Roastery Cultur, Navrangpura"
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] text-xs outline-none focus:border-[#FAA75B]"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-[#646561] mb-1">Date</label>
              <input
                type="text"
                value={dateLabel}
                onChange={(e) => setDateLabel(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#646561] mb-1">Time</label>
              <input
                type="text"
                value={timeLabel}
                onChange={(e) => setTimeLabel(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#646561] mb-1">Entry (₹)</label>
              <input
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#646561] mb-1">
              Description
            </label>
            <textarea
              rows={2}
              placeholder="What flatmates or hosts should expect..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] text-xs outline-none resize-none"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#FAA75B] hover:bg-[#F2923E] text-[#181614] text-sm font-bold shadow-[0_6px_16px_rgba(250,167,91,0.3)]"
          >
            Publish Local Event
          </button>
        </form>
      </div>
    </div>
  );
}
