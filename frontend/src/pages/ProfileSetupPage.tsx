import { useState, useRef } from 'react';
import { ArrowLeft, ArrowRight, User, Briefcase, Calendar, Camera, Trash2 } from 'lucide-react';
import type { AuthPage } from '@/types/navigation';
import { Avatar } from '@/components/ui/Avatar';
import { Logo } from '@/components/ui/Logo';
import { useAuth } from '@/context/AuthContext';
import { uploadMediaImage } from '@/services/storageService';

interface Props {
  onNavigate: (page: AuthPage) => void;
  onSaveProfile: (data: ProfileData) => void;
  initialData?: Partial<ProfileData>;
}

export interface ProfileData {
  displayName: string;
  avatarUrl?: string;
  age: number;
  gender: 'male' | 'female' | 'non-binary';
  city: string;
  occupation: string;
  bio: string;
}

const CITIES = ['Ahmedabad', 'Mumbai', 'Bengaluru', 'Pune', 'Delhi', 'Hyderabad', 'Chennai', 'Kolkata', 'Jaipur', 'Lucknow'];

export function ProfileSetupPage({ onNavigate, onSaveProfile, initialData }: Props) {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [validationError, setValidationError] = useState('');
  const [form, setForm] = useState<ProfileData>({
    displayName: initialData?.displayName || '',
    avatarUrl: initialData?.avatarUrl || '',
    age: initialData?.age || 23,
    gender: initialData?.gender || 'male',
    city: initialData?.city || 'Ahmedabad',
    occupation: initialData?.occupation || '',
    bio: initialData?.bio || '',
  });

  const handleSubmit = () => {
    if (!form.displayName.trim()) {
      setValidationError('Please enter your display name to continue.');
      return;
    }
    if (!Number.isFinite(form.age) || form.age < 18 || form.age > 60) {
      setValidationError('Please enter a valid age between 18 and 60.');
      return;
    }
    if (!form.occupation.trim()) {
      setValidationError('Please enter your profession or field of study.');
      return;
    }
    if (!form.city.trim()) {
      setValidationError('Please select or enter your target city.');
      return;
    }
    setValidationError('');
    onSaveProfile({ ...form, city: form.city.trim() });
  };

  const update = (key: keyof ProfileData, value: string | number) => {
    setValidationError('');
    setForm(prev => ({ ...prev, [key]: value }));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoError('');
    setUploadingPhoto(true);
    const { url, error } = await uploadMediaImage(file, {
      userId: user?.id || 'guest',
      folder: 'avatars',
      isDemo: !user,
    });
    setUploadingPhoto(false);
    if (error) {
      setPhotoError(error);
    } else if (url) {
      update('avatarUrl', url);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFB] flex flex-col justify-between text-[#181614] relative">
      <div className="pointer-events-none fixed top-0 inset-x-0 h-72 bg-gradient-to-b from-[#FCEAD7]/45 to-transparent z-0" />
      {/* Header */}
      <div className="relative z-10 px-6 pt-7 pb-3 max-w-xl mx-auto w-full">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => onNavigate('intent-select')}
            className="text-[#646561] text-sm flex items-center gap-2 hover:text-[#181614] transition-colors font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <Logo size="sm" />
        </div>

        <div className="flex items-center gap-2 mb-3">
          <div className="flex gap-1.5">
            <div className="w-8 h-1.5 rounded-full bg-[#FAA75B]" />
            <div className="w-8 h-1.5 rounded-full bg-[#FAA75B]" />
            <div className="w-8 h-1.5 rounded-full bg-[#EAE8E3]" />
          </div>
          <span className="text-[#646561] text-xs font-semibold">Step 2 of 3 • Basic Details</span>
        </div>

        <h1 className="text-3xl font-black text-[#181614] tracking-tight">
          Tell us about yourself
        </h1>
        <p className="mt-1 text-[#646561] text-sm">
          Add your profile photo and personal details for verified roommates to see.
        </p>
      </div>

      {/* Form */}
      <div className="relative z-10 flex-1 px-6 pb-4 overflow-y-auto max-w-xl mx-auto w-full space-y-4">
        {/* Profile Picture Upload Section */}
        <div className="bg-white p-4 rounded-[24px] shadow-[0_10px_28px_rgba(24,22,20,0.05)]">
          <span className="text-[#646561] text-xs font-bold uppercase tracking-wider mb-3 block">
            Profile Picture
          </span>
          <div className="flex items-center gap-4">
            {/* Avatar Preview with Camera badge */}
            <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()} title="Click to upload profile picture">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
              <Avatar
                src={form.avatarUrl || undefined}
                name={form.displayName || 'U'}
                size="2xl"
                className="rounded-2xl border-2 border-[#FDF1E4] shadow-sm"
              />
              <div className="absolute inset-0 bg-black/25 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                <Camera className="w-5 h-5" />
              </div>
              <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-lg bg-[#FAA75B] text-[#181614] flex items-center justify-center shadow-xs border-2 border-white">
                <Camera className="w-3.5 h-3.5" />
              </div>
            </div>

            <div className="flex-1 space-y-2">
              {form.avatarUrl ? (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FDF1E4] hover:bg-[#FAD8B5]/60 text-[#DD6F2E] text-xs font-bold transition shadow-xs"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Change Photo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => update('avatarUrl', '')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-rose-600 hover:bg-rose-50 text-xs font-semibold transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Use Initial Letter</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-emerald-600 font-medium">
                    Custom photo uploaded successfully.
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FAA75B] hover:bg-[#F2923E] text-[#181614] text-xs font-bold transition shadow-xs disabled:opacity-60"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{uploadingPhoto ? 'Uploading...' : 'Add your profile picture'}</span>
                  </button>
                  {photoError && (
                    <p className="text-[11px] text-rose-600 font-medium">{photoError}</p>
                  )}
                  <p className="text-[11px] text-[#646561]">
                    We display the first letter of your name ({form.displayName.trim() ? form.displayName.trim().charAt(0).toUpperCase() : 'your initial'}) by default, or you can add your custom photo.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Name */}
        <div>
          <label htmlFor="setup-display-name" className="text-[#646561] text-xs font-bold uppercase tracking-wider mb-1.5 block">
            Full Name
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-[#FAA75B] absolute left-3.5 top-3.5" />
            <input
              id="setup-display-name"
              name="displayName"
              type="text"
              placeholder="e.g. Rohan Verma"
              value={form.displayName}
              onChange={e => update('displayName', e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white border border-[#EAE8E3] text-[#181614] placeholder:text-[#8E8F8B] focus:border-[#FAA75B] focus:ring-2 focus:ring-[#FDF1E4] outline-none transition-all text-sm shadow-[0_4px_14px_rgba(24,22,20,0.03)]"
            />
          </div>
        </div>

        {/* Age & Gender row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="setup-age" className="text-[#646561] text-xs font-bold uppercase tracking-wider mb-1.5 block">
              Age
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-[#FAA75B] absolute left-3.5 top-3.5" />
              <input
                id="setup-age"
                name="age"
                type="number"
                min={18}
                max={60}
                placeholder="e.g. 23"
                value={form.age || ''}
                onChange={e => update('age', parseInt(e.target.value) || 0)}
                className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white border border-[#EAE8E3] text-[#181614] placeholder:text-[#8E8F8B] focus:border-[#FAA75B] focus:ring-2 focus:ring-[#FDF1E4] outline-none transition-all text-sm shadow-[0_4px_14px_rgba(24,22,20,0.03)]"
              />
            </div>
          </div>
          <div>
            <span className="text-[#646561] text-xs font-bold uppercase tracking-wider mb-1.5 block">
              Gender
            </span>
            <div className="flex gap-1.5">
              {(['male', 'female', 'non-binary'] as const).map(g => (
                <button
                  key={g}
                  type="button"
                  onClick={() => update('gender', g)}
                  className={`flex-1 py-3 px-2 rounded-2xl text-xs font-semibold capitalize transition-all ${
                    form.gender === g
                      ? 'bg-[#FAA75B] text-white shadow-[0_6px_16px_rgba(250,167,91,0.3)]'
                      : 'bg-white border border-[#EAE8E3] text-[#646561] hover:border-[#FAA75B]'
                  }`}
                >
                  {g === 'non-binary' ? 'Other' : g}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Occupation */}
        <div>
          <label htmlFor="setup-occupation" className="text-[#646561] text-xs font-bold uppercase tracking-wider mb-1.5 block">
            Profession / Occupation
          </label>
          <div className="relative">
            <Briefcase className="w-4 h-4 text-[#FAA75B] absolute left-3.5 top-3.5" />
            <input
              id="setup-occupation"
              name="occupation"
              type="text"
              placeholder="e.g. Software Engineer, Architecture Student, Designer"
              value={form.occupation}
              onChange={e => update('occupation', e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white border border-[#EAE8E3] text-[#181614] placeholder:text-[#8E8F8B] focus:border-[#FAA75B] focus:ring-2 focus:ring-[#FDF1E4] outline-none transition-all text-sm shadow-[0_4px_14px_rgba(24,22,20,0.03)]"
            />
          </div>
        </div>

        {/* City */}
        <div>
          <label htmlFor="setup-custom-city" className="text-[#646561] text-xs font-bold uppercase tracking-wider mb-1.5 block">
            Target City
          </label>
          <div className="flex flex-wrap gap-2">
            {CITIES.map(city => (
              <button
                key={city}
                type="button"
                onClick={() => update('city', city)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  form.city === city
                    ? 'bg-[#363E47] text-white shadow-xs'
                    : 'bg-white border border-[#EAE8E3] text-[#646561] hover:border-[#FAA75B]'
                }`}
              >
                {city}
              </button>
            ))}
          </div>
          <input
            id="setup-custom-city"
            name="customCity"
            type="text"
            placeholder="Or enter another city (e.g. Surat, Vadodara, Kochi)"
            value={CITIES.includes(form.city) ? '' : form.city}
            onChange={(e) => update('city', e.target.value)}
            className="mt-2.5 w-full px-3.5 py-2.5 rounded-2xl bg-white border border-[#EAE8E3] text-[#181614] placeholder:text-[#8E8F8B] focus:border-[#FAA75B] focus:ring-2 focus:ring-[#FDF1E4] outline-none text-xs"
          />
        </div>

        {/* Bio */}
        <div>
          <label htmlFor="setup-bio" className="text-[#646561] text-xs font-bold uppercase tracking-wider mb-1.5 block">
            Short Bio (Optional)
          </label>
          <div className="relative">
            <textarea
              id="setup-bio"
              name="bio"
              rows={2}
              placeholder="Tell future flatmates about your daily routine, habits, hobbies, and vibe..."
              value={form.bio}
              onChange={e => update('bio', e.target.value)}
              className="w-full p-3.5 rounded-2xl bg-white border border-[#EAE8E3] text-[#181614] placeholder:text-[#8E8F8B] focus:border-[#FAA75B] focus:ring-2 focus:ring-[#FDF1E4] outline-none transition-all text-sm"
            />
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className="relative z-10 px-6 py-5 max-w-xl mx-auto w-full border-t border-[#F1EFEA] bg-white sm:bg-transparent space-y-2.5">
        {validationError && (
          <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-medium text-center">
            {validationError}
          </div>
        )}
        <button
          type="button"
          onClick={handleSubmit}
          className="w-full py-3.5 px-6 rounded-2xl bg-[#FAA75B] hover:bg-[#F2923E] text-[#181614] font-bold text-sm shadow-[0_8px_20px_rgba(250,167,91,0.32)] transition-all flex items-center justify-center gap-2"
        >
          <span>Continue to Lifestyle Quiz</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
