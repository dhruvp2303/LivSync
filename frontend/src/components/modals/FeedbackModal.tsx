import { useRef, useState } from 'react';
import { Camera, MessageSquarePlus, X } from 'lucide-react';
import type { FeedbackSubmissionItem } from '@/types';
import { uploadMediaImage } from '@/services/storageService';
import { useModalA11y } from '@/hooks/useModalA11y';

interface Props {
  isOpen: boolean;
  userId: string;
  isDemo?: boolean;
  previousSubmissions: FeedbackSubmissionItem[];
  onClose: () => void;
  onSubmit: (item: Pick<FeedbackSubmissionItem, 'category' | 'description' | 'attachmentUrl'>) => void;
}

export function FeedbackModal({
  isOpen,
  userId,
  isDemo = false,
  previousSubmissions,
  onClose,
  onSubmit,
}: Props) {
  const [category, setCategory] =
    useState<FeedbackSubmissionItem['category']>('Feature Idea');
  const [description, setDescription] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useModalA11y(isOpen, onClose);
  if (!isOpen) return null;

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    const { url, error: upErr } = await uploadMediaImage(file, {
      userId,
      folder: 'listings',
      isDemo,
    });
    setUploading(false);
    if (upErr || !url) setError(upErr || 'Unable to upload attachment.');
    else setAttachmentUrl(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[120] bg-[#181614]/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
    >
      <div className="w-full max-w-md bg-white rounded-t-[28px] sm:rounded-[28px] p-5 shadow-2xl space-y-3.5 max-h-[88vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-[#181614] flex items-center gap-2">
            <MessageSquarePlus className="w-4 h-4 text-[#FAA75B]" />
            <span>Feedback &amp; Suggestions</span>
          </h3>
          <button
            type="button"
            aria-label="Close feedback modal"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F5F4F2] text-[#181614] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs">
            {error}
          </div>
        )}

        {submitted && (
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-semibold">
            Thank you! Your feedback has been logged for review.
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!description.trim()) {
              setError('Please enter your suggestion or bug description.');
              return;
            }
            onSubmit({
              category,
              description: description.trim(),
              attachmentUrl: attachmentUrl || undefined,
            });
            setDescription('');
            setAttachmentUrl('');
            setError('');
            setSubmitted(true);
            setTimeout(() => setSubmitted(false), 3000);
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="block font-bold text-[#646561] mb-1">Category</label>
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as FeedbackSubmissionItem['category'])
              }
              className="w-full px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3]"
            >
              <option value="Feature Idea">Feature Idea</option>
              <option value="Bug Report">Bug Report</option>
              <option value="Safety Suggestion">Safety Suggestion</option>
              <option value="UX Feedback">UX Feedback</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-[#646561] mb-1">Details *</label>
            <textarea
              rows={3}
              placeholder="Tell us what works well or what we should improve..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] resize-none outline-none focus:border-[#FAA75B]"
            />
          </div>

          <div>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="px-3 py-1.5 rounded-xl bg-[#F5F4F2] hover:bg-[#EAE8E3] text-[#181614] font-bold inline-flex items-center gap-1.5"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>
                {uploading ? 'Uploading...' : attachmentUrl ? 'Screenshot Attached ✓' : 'Attach Screenshot (Optional)'}
              </span>
            </button>
          </div>

          <button
            type="submit"
            disabled={uploading}
            className="w-full py-2.5 rounded-xl bg-[#FAA75B] hover:bg-[#F2923E] text-[#181614] text-sm font-bold shadow-[0_6px_16px_rgba(250,167,91,0.3)]"
          >
            Submit Feedback
          </button>
        </form>

        {previousSubmissions.length > 0 && (
          <div className="pt-3 border-t border-[#F1EFEA] space-y-2">
            <p className="text-[11px] font-bold uppercase text-[#8E8F8B]">Your Previous Notes</p>
            {previousSubmissions.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="p-2.5 rounded-xl bg-[#FAFAFB] text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#181614]">{item.category}</span>
                  <span className="text-[10px] font-bold uppercase text-[#DD6F2E]">{item.status}</span>
                </div>
                <p className="text-[#646561] mt-0.5 line-clamp-2">{item.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
