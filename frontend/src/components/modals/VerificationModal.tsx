import { useState, useRef } from 'react';
import { X, ShieldCheck, Upload, CheckCircle2, Clock } from 'lucide-react';
import type { VerificationStatus } from '@/types';
import { uploadMediaImage } from '@/services/storageService';
import { useModalA11y } from '@/hooks/useModalA11y';

interface Props {
  isOpen: boolean;
  entityType: 'profile' | 'listing';
  targetName: string;
  currentStatus: VerificationStatus;
  currentLevel?: string;
  userId: string;
  isDemo?: boolean;
  onClose: () => void;
  onSubmit: (data: { verificationType: string; evidenceUrl: string; notes: string }) => void;
}

export function VerificationModal({
  isOpen,
  entityType,
  targetName,
  currentStatus,
  currentLevel,
  userId,
  isDemo = false,
  onClose,
  onSubmit,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const types =
    entityType === 'profile'
      ? ['Contact / Phone Confirmed', 'Work / College ID Submitted', 'Government ID Submitted']
      : ['Lease Agreement Submitted', 'Utility Bill Proof Submitted', 'Owner Authorization Letter'];

  const [verificationType, setVerificationType] = useState(types[0]);
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  useModalA11y(isOpen, onClose);
  if (!isOpen) return null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    const { url, error: upErr } = await uploadMediaImage(file, {
      userId,
      folder: 'avatars',
      isDemo,
    });
    setUploading(false);
    if (upErr || !url) setError(upErr || 'Unable to upload verification file.');
    else setEvidenceUrl(url);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evidenceUrl && !notes.trim()) {
      setError('Please upload supporting proof or add verification details.');
      return;
    }
    onSubmit({ verificationType, evidenceUrl, notes: notes.trim() });
    setNotes('');
    setEvidenceUrl('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-[#222222]/45 backdrop-blur-xs"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-white rounded-t-[28px] sm:rounded-[28px] p-5 shadow-2xl space-y-4 animate-fade-in"
      >
        <div className="flex items-start justify-between border-b border-[#EBEBEB] pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#FF385C]" />
            <div>
              <h3 className="text-base font-extrabold text-[#222222]">
                {entityType === 'profile' ? 'Verify Your Profile' : 'Verify Your Listing'}
              </h3>
              <p className="text-xs text-[#6A6A6A]">{targetName}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close verification modal"
            onClick={onClose}
            className="p-1.5 rounded-full text-[#6A6A6A] hover:bg-[#F7F7F7]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Banner */}
        <div className="p-3 rounded-2xl bg-[#F7F7F7] flex items-center justify-between text-xs">
          <span className="font-semibold text-[#6A6A6A]">Current Status:</span>
          {currentStatus === 'approved' ? (
            <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {currentLevel || 'Verified'}
            </span>
          ) : currentStatus === 'pending' ? (
            <span className="inline-flex items-center gap-1 font-bold text-[#FF385C] bg-[#FFF1F3] px-2.5 py-0.5 rounded-full">
              <Clock className="w-3.5 h-3.5" />
              Pending Review ({currentLevel || verificationType})
            </span>
          ) : (
            <span className="font-bold text-[#6A6A6A]">Unverified</span>
          )}
        </div>

        <div>
          <label className="text-[11px] font-bold uppercase text-[#6A6A6A] block mb-1.5">
            Verification Method
          </label>
          <div className="space-y-1.5">
            {types.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setVerificationType(t)}
                className={`w-full text-left px-3 py-2 rounded-xl border text-xs font-semibold transition ${
                  verificationType === t
                    ? 'bg-[#FFF1F3] border-[#FF385C] text-[#C81E45]'
                    : 'bg-white border-[#EBEBEB] text-[#222222]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-[11px] font-bold uppercase text-[#6A6A6A] block mb-1.5">
            Upload Supporting Document (Private)
          </label>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFile}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="w-full py-3 px-4 rounded-xl border-2 border-dashed border-[#EBEBEB] hover:border-[#FF385C] text-xs font-semibold text-[#6A6A6A] flex items-center justify-center gap-2 transition"
          >
            <Upload className="w-4 h-4 text-[#FF385C]" />
            <span>
              {uploading
                ? 'Uploading...'
                : evidenceUrl
                ? 'Document Attached ✓ (Tap to replace)'
                : 'Attach JPEG/PNG/WebP proof (max 5 MB)'}
            </span>
          </button>
        </div>

        <div>
          <label className="text-[11px] font-bold uppercase text-[#6A6A6A] block mb-1.5">
            Notes for Reviewer
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={
              entityType === 'profile'
                ? 'e.g. Company email or college ID reference'
                : 'e.g. Landlord NOC / recent electricity bill matching locality'
            }
            className="w-full px-3 py-2 rounded-xl border border-[#EBEBEB] text-xs outline-none focus:border-[#FF385C]"
          />
        </div>

        {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

        <p className="text-[11px] text-[#6A6A6A] leading-relaxed">
          Verification badges state strictly what document or contact was checked and never represent a background check.
        </p>

        <button
          type="submit"
          className="w-full py-3 rounded-xl bg-[#FF385C] hover:bg-[#E00B41] text-white text-sm font-bold shadow-[0_6px_16px_rgba(250,167,91,0.3)] transition"
        >
          Submit for Verification
        </button>
      </form>
    </div>
  );
}
