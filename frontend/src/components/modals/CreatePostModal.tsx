import { useState, useRef, useEffect } from 'react';
import {
  X,
  Home,
  Users,
  Calendar,
  ChevronRight,
  ChevronLeft,
  Camera,
  Check,
  MapPin,
  Lock,
  Sparkles,
} from 'lucide-react';
import type { UserListingPost } from '@/types';
import { uploadMediaImage } from '@/services/storageService';
import { geocodeLocalityNominatim, resolveApproximateCoords } from '@/utils/geocode';
import { generateListingDraftFromFacts } from '@/utils/aiPhase6';
import { useModalA11y } from '@/hooks/useModalA11y';

interface Props {
  isOpen: boolean;
  editingPost?: UserListingPost | null;
  userId: string;
  isDemo?: boolean;
  defaultCity: string;
  onClose: () => void;
  onPublish: (post: UserListingPost) => void | Promise<void>;
}

const PRESET_PHOTOS = {
  room: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=900&auto=format&fit=crop&q=80',
  roommate: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=900&auto=format&fit=crop&q=80',
  event: 'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?w=900&auto=format&fit=crop&q=80',
};

const AMENITY_OPTIONS = [
  'Wi-Fi',
  'AC',
  'TV',
  'Elevator',
  'Furniture',
  'Washing Machine',
  'Parking',
  'Kitchen',
];

export function CreatePostModal({
  isOpen,
  editingPost = null,
  userId,
  isDemo = false,
  defaultCity,
  onClose,
  onPublish,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [postType, setPostType] = useState<'room' | 'roommate' | 'event' | null>(null);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [validationError, setValidationError] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [roomType, setRoomType] = useState<'private' | 'shared'>('private');
  const [bathroomType, setBathroomType] = useState<'attached' | 'shared'>('attached');
  const [bedrooms, setBedrooms] = useState(1);
  const [amenities, setAmenities] = useState<string[]>(['Wi-Fi', 'Furniture', 'Kitchen']);
  const [furnishing, setFurnishing] = useState<'fully-furnished' | 'semi-furnished' | 'unfurnished'>(
    'fully-furnished'
  );
  const [price, setPrice] = useState(9000);
  const [deposit, setDeposit] = useState<string>('15000');
  const [maintenanceFee, setMaintenanceFee] = useState<string>('');
  const [utilitiesFee, setUtilitiesFee] = useState<string>('');
  const [internetFee, setInternetFee] = useState<string>('');
  const [otherCharges, setOtherCharges] = useState<string>('');
  const [availableFromDate, setAvailableFromDate] = useState<string>('');
  const [occupiedUntilDate, setOccupiedUntilDate] = useState<string>('');
  const [minStayMonths, setMinStayMonths] = useState<number>(6);
  const [city, setCity] = useState(defaultCity || 'Ahmedabad');
  const [locality, setLocality] = useState('');
  const [privateAddress, setPrivateAddress] = useState('');
  const [aiDraftPreview, setAiDraftPreview] = useState<{
    title: string;
    description: string;
    amenitySummary: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setValidationError('');
    if (editingPost) {
      setPostType(editingPost.type);
      setStep(1);
      setTitle(editingPost.title);
      setDescription(editingPost.description);
      setPhotoUrl(editingPost.photoUrl);
      setRoomType(editingPost.roomType || 'private');
      setBathroomType(editingPost.bathroomType || 'attached');
      setBedrooms(editingPost.bedrooms || 1);
      setAmenities(editingPost.amenities || ['Wi-Fi', 'Furniture']);
      setFurnishing(editingPost.furnishing || 'fully-furnished');
      setPrice(editingPost.price);
      setDeposit(editingPost.deposit != null ? String(editingPost.deposit) : '');
      setMaintenanceFee(editingPost.maintenanceFee != null ? String(editingPost.maintenanceFee) : '');
      setUtilitiesFee(editingPost.utilitiesFee != null ? String(editingPost.utilitiesFee) : '');
      setInternetFee(editingPost.internetFee != null ? String(editingPost.internetFee) : '');
      setOtherCharges(editingPost.otherCharges != null ? String(editingPost.otherCharges) : '');
      setAvailableFromDate(editingPost.availableFromDate || '');
      setOccupiedUntilDate(editingPost.occupiedUntilDate || '');
      setMinStayMonths(editingPost.minStayMonths || 6);
      setCity(editingPost.city || defaultCity || 'Ahmedabad');
      setLocality(editingPost.locality || '');
      setPrivateAddress(editingPost.privateAddress || '');
    } else {
      setPostType(null);
      setStep(1);
      setTitle('');
      setDescription('');
      setPhotoUrl('');
      setDeposit('15000');
      setMaintenanceFee('');
      setUtilitiesFee('');
      setInternetFee('');
      setOtherCharges('');
      setAvailableFromDate('');
      setOccupiedUntilDate('');
      setMinStayMonths(6);
      setCity(defaultCity || 'Ahmedabad');
      setLocality('');
      setPrivateAddress('');
    }
  }, [isOpen, editingPost, defaultCity]);

  const resetAndClose = () => {
    setPostType(null);
    setStep(1);
    setValidationError('');
    onClose();
  };

  useModalA11y(isOpen, resetAndClose);
  if (!isOpen) return null;

  const selectType = (type: 'room' | 'roommate' | 'event') => {
    setPostType(type);
    setStep(1);
    setValidationError('');
    setDescription('');
    setAiDraftPreview(null);
    setPhotoUrl(PRESET_PHOTOS[type]);
    if (type === 'room') {
      setTitle('Sunny private room in modern flat');
      setPrice(9500);
    } else if (type === 'roommate') {
      setTitle('Looking for a clean, easygoing roommate');
      setPrice(8000);
    } else {
      setTitle('Weekend Flatmate Coffee & Flat Tour');
      setPrice(0);
    }
  };

  const toggleAmenity = (item: string) => {
    setAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setValidationError('');
    setUploadingPhoto(true);
    const { url, error } = await uploadMediaImage(file, {
      userId,
      folder: 'listings',
      isDemo,
    });
    setUploadingPhoto(false);
    if (error) {
      setValidationError(error);
    } else if (url) {
      setPhotoUrl(url);
    }
  };

  const handleContinue = () => {
    if (step === 1 && !title.trim()) {
      setValidationError('Please enter a title before continuing.');
      return;
    }
    setValidationError('');
    setStep((s) => (s + 1) as 2 | 3);
  };

  const parseOptionalFee = (val: string): number | null => {
    if (!val.trim()) return null;
    const n = Number(val);
    return Number.isNaN(n) || n < 0 ? null : n;
  };

  const submitPost = async (status: 'active' | 'draft') => {
    if (!postType) return;
    if (!title.trim()) {
      setValidationError('Title cannot be empty.');
      setStep(1);
      return;
    }
    if (status === 'active' && !city.trim()) {
      setValidationError('Please enter a city before publishing.');
      setStep(3);
      return;
    }

    const cleanCity = city.trim() || defaultCity || 'Ahmedabad';
    const cleanLocality = locality.trim() || `${cleanCity} Central`;
    const postId = editingPost?.id || `post-${Date.now()}`;

    let geo = await geocodeLocalityNominatim(`${cleanLocality}, ${cleanCity}`);
    if (!geo) {
      const approx = resolveApproximateCoords(postId, cleanCity, cleanLocality);
      geo = { lat: approx.lat, lng: approx.lng, label: cleanLocality };
    }

    await onPublish({
      id: postId,
      type: postType,
      status,
      title: title.trim(),
      description:
        description.trim() ||
        'Clean, well-maintained living space with compatible flatmates.',
      city: cleanCity,
      locality: cleanLocality,
      price: Number(price) || 0,
      deposit: postType === 'room' && deposit.trim() ? Number(deposit) : undefined,
      maintenanceFee: postType === 'room' ? parseOptionalFee(maintenanceFee) : null,
      utilitiesFee: postType === 'room' ? parseOptionalFee(utilitiesFee) : null,
      internetFee: postType === 'room' ? parseOptionalFee(internetFee) : null,
      otherCharges: postType === 'room' ? parseOptionalFee(otherCharges) : null,
      roomType: postType === 'room' ? roomType : undefined,
      bathroomType: postType === 'room' ? bathroomType : undefined,
      bedrooms: postType === 'room' ? bedrooms : undefined,
      furnishing: postType === 'room' ? furnishing : undefined,
      amenities: postType === 'room' ? amenities : undefined,
      photoUrl: photoUrl || PRESET_PHOTOS[postType],
      availableFrom: availableFromDate || 'Immediate',
      availableFromDate: availableFromDate || undefined,
      occupiedUntilDate: occupiedUntilDate || undefined,
      minimumStay: `${String(minStayMonths).padStart(2, '0')} months`,
      minStayMonths,
      approxLat: geo.lat,
      approxLng: geo.lng,
      privateAddress: privateAddress.trim() || undefined,
      verificationStatus: editingPost?.verificationStatus || 'unverified',
      verificationLevel: editingPost?.verificationLevel,
      createdAt: editingPost?.createdAt || new Date().toISOString(),
    });
    resetAndClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) resetAndClose();
      }}
      className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-[#0F172A]/50 backdrop-blur-xs"
    >
      {!postType ? (
        <div className="w-full max-w-md bg-white rounded-t-[28px] sm:rounded-[28px] p-5 pb-7 shadow-2xl animate-fade-in">
          <div className="w-10 h-1 rounded-full bg-[#E2E8F0] mx-auto mb-4 sm:hidden" />
          <div className="flex items-start justify-between mb-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF385C]">
                List Your Space
              </span>
              <h2 className="text-lg font-extrabold text-[#222222] leading-snug mt-0.5">
                What would you like to share?
              </h2>
            </div>
            <button
              onClick={resetAndClose}
              className="p-1.5 rounded-full text-[#6A6A6A] hover:text-[#222222] hover:bg-[#F8FAFC] transition"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => selectType('room')}
              className="w-full flex items-center justify-between p-4 rounded-2xl bg-[#FF385C] hover:bg-[#E00B41] text-white shadow-[0_8px_20px_rgba(255,56,92,0.25)] transition active:scale-[0.99]"
            >
              <div className="flex items-center gap-3 text-left">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <Home className="w-4 h-4 text-white" />
                </div>
                <div>
                  <div className="text-sm font-bold">List a Room or Flat</div>
                  <div className="text-[11px] text-[#FFF1F3] font-medium">Share a vacant room or shared apartment</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-white" />
            </button>

            <button
              type="button"
              onClick={() => selectType('roommate')}
              className="w-full flex items-center justify-between p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#FF385C] text-[#222222] transition active:scale-[0.99]"
            >
              <div className="flex items-center gap-3 text-left">
                <div className="w-9 h-9 rounded-xl bg-[#FFF1F3] text-[#FF385C] flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-bold">Find a Roommate</div>
                  <div className="text-[11px] text-[#6A6A6A]">Share your budget, habits &amp; preferred area</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#6A6A6A]" />
            </button>

            <button
              type="button"
              onClick={() => selectType('event')}
              className="w-full flex items-center justify-between p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#FF385C] text-[#222222] transition active:scale-[0.99]"
            >
              <div className="flex items-center gap-3 text-left">
                <div className="w-9 h-9 rounded-xl bg-[#FFF1F2] text-[#FB7185] flex items-center justify-center shrink-0">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-bold">Host a Community Event</div>
                  <div className="text-[11px] text-[#6A6A6A]">Organize an open house or flatmate coffee mixer</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#6A6A6A]" />
            </button>
          </div>
        </div>
      ) : (
        <div className="w-full max-w-lg bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl max-h-[90vh] flex flex-col overflow-hidden animate-fade-in">
          <div className="px-5 pt-4 pb-3 border-b border-[#E2E8F0] space-y-2.5">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  if (step === 1) {
                    if (editingPost) resetAndClose();
                    else setPostType(null);
                  } else {
                    setStep((s) => (s - 1) as 1 | 2);
                  }
                }}
                className="w-8 h-8 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#222222] hover:bg-[#FFF1F3]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold text-[#6A6A6A]">
                {editingPost ? 'Edit Listing' : 'List Your Space'} • Step {step} of 3
              </span>
              <button
                type="button"
                onClick={resetAndClose}
                className="w-8 h-8 rounded-xl text-[#6A6A6A] hover:text-[#222222] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {/* 3-Step Progress Bar */}
            <div className="grid grid-cols-3 gap-1.5">
              {[1, 2, 3].map((s) => (
                <div
                  key={s}
                  className={`h-1.5 rounded-full transition-colors ${
                    s <= step ? 'bg-[#FF385C]' : 'bg-[#E2E8F0]'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="p-5 overflow-y-auto space-y-4">
            {validationError && (
              <div className="p-2.5 rounded-xl bg-red-50 text-xs text-red-700 font-medium">
                {validationError}
              </div>
            )}

            {step === 1 && (
              <>
                <h2 className="text-lg font-extrabold text-[#222222]">
                  {postType === 'room'
                    ? 'Room post details'
                    : postType === 'roommate'
                    ? 'Roommate post details'
                    : 'Event post details'}
                </h2>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[#6A6A6A] block mb-1.5">
                    Add Photos
                  </label>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  <div
                    onClick={() => !uploadingPhoto && fileRef.current?.click()}
                    className="relative h-36 rounded-2xl overflow-hidden border border-[#EBEBEB] cursor-pointer group"
                  >
                    <img
                      src={photoUrl || PRESET_PHOTOS[postType]}
                      alt="Post preview"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-[#222222]/40 flex items-center justify-center gap-1.5 text-white text-xs font-bold opacity-90 group-hover:opacity-100 transition">
                      <Camera className="w-4 h-4" />
                      <span>{uploadingPhoto ? 'Uploading...' : 'Change Photo'}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[#6A6A6A] block mb-1.5">
                    Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      setValidationError('');
                    }}
                    placeholder={
                      postType === 'event'
                        ? 'e.g. Navrangpura Flatmate Coffee Mixer'
                        : postType === 'roommate'
                        ? 'e.g. Looking for a tidy flatmate near Navrangpura'
                        : 'e.g. Sunny private room in Navrangpura'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EBEBEB] focus:border-[#FF385C] focus:ring-2 focus:ring-[#FFF1F3] text-sm outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-[#6A6A6A]">
                      Description
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const draft = generateListingDraftFromFacts({
                          type: postType,
                          city,
                          locality,
                          price,
                          roomType,
                          bathroomType,
                          furnishing,
                          amenities,
                          availableFrom: availableFromDate || 'Immediate',
                        });
                        setAiDraftPreview(draft);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFF1F3] hover:bg-[#FFD6DE]/60 text-[#FF385C] text-[11px] font-bold transition"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>AI Draft from Facts</span>
                    </button>
                  </div>
                  {aiDraftPreview && (
                    <div className="mb-2.5 p-3 rounded-2xl bg-[#FFF1F3]/80 space-y-2 text-xs animate-fade-in">
                      <p className="font-bold text-[#C81E45]">
                        AI Listing Draft Preview (uses only your entered facts — approve to apply):
                      </p>
                      <p className="text-[#222222] font-semibold">{aiDraftPreview.title}</p>
                      <p className="text-[#6A6A6A]">{aiDraftPreview.description}</p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (!title.trim()) setTitle(aiDraftPreview.title);
                            setDescription(aiDraftPreview.description.slice(0, 240));
                            setAiDraftPreview(null);
                          }}
                          className="px-3 py-1 rounded-lg bg-[#FF385C] text-white text-[11px] font-bold"
                        >
                          Approve &amp; Apply Draft
                        </button>
                        <button
                          type="button"
                          onClick={() => setAiDraftPreview(null)}
                          className="px-2.5 py-1 rounded-lg bg-white text-[#6A6A6A] text-[11px] font-bold"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  )}
                  <textarea
                    rows={3}
                    maxLength={240}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={
                      postType === 'event'
                        ? 'Describe the meetup vibe, agenda, snacks, or house rules...'
                        : postType === 'roommate'
                        ? 'Share your routine, lifestyle preferences, and target neighborhoods...'
                        : 'Describe the space, vibe, and ideal flatmate...'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EBEBEB] focus:border-[#FF385C] focus:ring-2 focus:ring-[#FFF1F3] text-sm outline-none resize-none"
                  />
                  <p className="text-[11px] text-[#6A6A6A] text-right mt-1">
                    {240 - description.length} characters left
                  </p>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <h2 className="text-lg font-extrabold text-[#222222]">
                  {postType === 'room'
                    ? 'Room specs, rent & availability'
                    : postType === 'roommate'
                    ? 'Budget & availability'
                    : 'Event details'}
                </h2>

                {postType === 'room' && (
                  <>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-wider text-[#6A6A6A] block mb-1.5">
                          Room Type
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(['private', 'shared'] as const).map((rt) => (
                            <button
                              key={rt}
                              type="button"
                              onClick={() => setRoomType(rt)}
                              className={`py-2 rounded-xl text-xs font-bold capitalize border transition ${
                                roomType === rt
                                  ? 'bg-[#FFF1F3] border-[#FF385C] text-[#FF385C]'
                                  : 'bg-white border-[#EBEBEB] text-[#6A6A6A]'
                              }`}
                            >
                              {rt}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="text-[11px] font-bold uppercase tracking-wider text-[#6A6A6A] block mb-1.5">
                          Bathroom
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(['attached', 'shared'] as const).map((bt) => (
                            <button
                              key={bt}
                              type="button"
                              onClick={() => setBathroomType(bt)}
                              className={`py-2 rounded-xl text-xs font-bold capitalize border transition ${
                                bathroomType === bt
                                  ? 'bg-[#FFF1F3] border-[#FF385C] text-[#FF385C]'
                                  : 'bg-white border-[#EBEBEB] text-[#6A6A6A]'
                              }`}
                            >
                              {bt}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-[#6A6A6A] block mb-1.5">
                        Number of Bedrooms
                      </label>
                      <div className="grid grid-cols-4 gap-2">
                        {[1, 2, 3, 4].map((num) => (
                          <button
                            key={num}
                            type="button"
                            onClick={() => setBedrooms(num)}
                            className={`py-2 rounded-xl text-xs font-bold border transition ${
                              bedrooms === num
                                ? 'bg-[#FFF1F3] border-[#FF385C] text-[#FF385C]'
                                : 'bg-white border-[#EBEBEB] text-[#6A6A6A]'
                            }`}
                          >
                            {num} BHK
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-[#6A6A6A] block mb-1.5">
                        Home Amenities
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {AMENITY_OPTIONS.map((item) => {
                          const active = amenities.includes(item);
                          return (
                            <button
                              key={item}
                              type="button"
                              onClick={() => toggleAmenity(item)}
                              className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition ${
                                active
                                  ? 'bg-[#FFF1F3] border-[#FF385C] text-[#C81E45]'
                                  : 'bg-white border-[#EBEBEB] text-[#6A6A6A]'
                              }`}
                            >
                              <span
                                className={`w-4 h-4 rounded flex items-center justify-center ${
                                  active ? 'bg-[#FF385C] text-white' : 'border border-[#D6D3CB]'
                                }`}
                              >
                                {active && <Check className="w-3 h-3" />}
                              </span>
                              <span>{item}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-[#6A6A6A] block mb-1.5">
                        Furnishing
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {(['fully-furnished', 'semi-furnished', 'unfurnished'] as const).map((f) => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => setFurnishing(f)}
                            className={`py-2 px-2 rounded-xl text-[11px] font-semibold capitalize border transition ${
                              furnishing === f
                                ? 'bg-[#FFF1F3] border-[#FF385C] text-[#FF385C]'
                                : 'bg-white border-[#EBEBEB] text-[#6A6A6A]'
                            }`}
                          >
                            {f.replace('-', ' ')}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wider text-[#6A6A6A] block mb-1">
                      {postType === 'room'
                        ? 'Monthly Rent (₹)'
                        : postType === 'roommate'
                        ? 'Monthly Budget (₹)'
                        : 'Entry Fee (₹)'}
                    </label>
                    <input
                      type="number"
                      value={price}
                      onChange={(e) => setPrice(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl border border-[#EBEBEB] focus:border-[#FF385C] text-sm outline-none"
                    />
                  </div>
                  {postType === 'room' && (
                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-[#6A6A6A] block mb-1">
                        Deposit (₹)
                      </label>
                      <input
                        type="number"
                        placeholder="Optional"
                        value={deposit}
                        onChange={(e) => setDeposit(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-[#EBEBEB] focus:border-[#FF385C] text-sm outline-none"
                      />
                    </div>
                  )}
                </div>

                {postType === 'room' && (
                  <div className="p-3 rounded-2xl bg-[#F7F7F7] space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#6A6A6A]">
                      Optional Monthly Charges (leave blank if unknown)
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        placeholder="Maintenance (₹)"
                        value={maintenanceFee}
                        onChange={(e) => setMaintenanceFee(e.target.value)}
                        className="px-3 py-1.5 rounded-lg border border-[#EBEBEB] bg-white text-xs outline-none"
                      />
                      <input
                        type="number"
                        placeholder="Utilities / Elec (₹)"
                        value={utilitiesFee}
                        onChange={(e) => setUtilitiesFee(e.target.value)}
                        className="px-3 py-1.5 rounded-lg border border-[#EBEBEB] bg-white text-xs outline-none"
                      />
                      <input
                        type="number"
                        placeholder="Wi-Fi / Internet (₹)"
                        value={internetFee}
                        onChange={(e) => setInternetFee(e.target.value)}
                        className="px-3 py-1.5 rounded-lg border border-[#EBEBEB] bg-white text-xs outline-none"
                      />
                      <input
                        type="number"
                        placeholder="Other charges (₹)"
                        value={otherCharges}
                        onChange={(e) => setOtherCharges(e.target.value)}
                        className="px-3 py-1.5 rounded-lg border border-[#EBEBEB] bg-white text-xs outline-none"
                      />
                    </div>
                  </div>
                )}

                {postType === 'event' ? (
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wider text-[#6A6A6A] block mb-1.5">
                      Event Date
                    </label>
                    <input
                      type="date"
                      value={availableFromDate}
                      onChange={(e) => setAvailableFromDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#EBEBEB] text-xs outline-none"
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-[10px] font-bold uppercase text-[#6A6A6A] block mb-1">
                        Available From
                      </label>
                      <input
                        type="date"
                        value={availableFromDate}
                        onChange={(e) => setAvailableFromDate(e.target.value)}
                        className="w-full px-2 py-2 rounded-xl border border-[#EBEBEB] text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-[#6A6A6A] block mb-1">
                        Occupied Until
                      </label>
                      <input
                        type="date"
                        value={occupiedUntilDate}
                        onChange={(e) => setOccupiedUntilDate(e.target.value)}
                        className="w-full px-2 py-2 rounded-xl border border-[#EBEBEB] text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-[#6A6A6A] block mb-1">
                        Min Stay (mo)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={36}
                        value={minStayMonths}
                        onChange={(e) => setMinStayMonths(Number(e.target.value))}
                        className="w-full px-2.5 py-2 rounded-xl border border-[#EBEBEB] text-xs outline-none"
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            {step === 3 && (
              <>
                <h2 className="text-lg font-extrabold text-[#222222]">Location &amp; Privacy</h2>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[#6A6A6A] block mb-1.5">
                    City
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => {
                      setCity(e.target.value);
                      setValidationError('');
                    }}
                    placeholder="Enter city"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EBEBEB] focus:border-[#FF385C] text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[#6A6A6A] block mb-1.5">
                    Public Neighborhood / Locality
                  </label>
                  <input
                    type="text"
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    placeholder="e.g. Navrangpura, Near Commerce Six Roads"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EBEBEB] focus:border-[#FF385C] text-sm outline-none"
                  />
                </div>

                {postType === 'room' && (
                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wider text-[#6A6A6A] flex items-center gap-1 mb-1.5">
                      <Lock className="w-3 h-3 text-[#FF385C]" />
                      <span>Exact Street / Flat Address (Private)</span>
                    </label>
                    <input
                      type="text"
                      value={privateAddress}
                      onChange={(e) => setPrivateAddress(e.target.value)}
                      placeholder="Shared only after you confirm a visit"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#EBEBEB] focus:border-[#FF385C] text-sm outline-none"
                    />
                  </div>
                )}

                <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-[#FFF1F3] text-[#FF385C] flex items-center justify-center">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-[#222222]">Approximate Map Pin</div>
                        <div className="text-[11px] text-[#6A6A6A]">
                          Only neighborhood area ({locality || city || 'selected'}) is shown publicly
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-[#047857] bg-[#ECFDF5] px-2.5 py-0.5 rounded-full">
                      Private
                    </span>
                  </div>
                  <div className="pt-2 border-t border-[#E2E8F0] text-[11px] text-[#3F3F3F] flex flex-wrap justify-between gap-2">
                    <span className="font-semibold truncate">{title || 'Untitled space'}</span>
                    <span className="font-bold text-[#FF385C]">₹{Number(price || 0).toLocaleString()}/mo</span>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="p-4 border-t border-[#E2E8F0] bg-white flex gap-2.5">
            {step < 3 ? (
              <>
                <button
                  type="button"
                  onClick={() => submitPost('draft')}
                  className="flex-1 py-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] hover:bg-[#E2E8F0]/50 text-[#222222] text-xs font-bold transition"
                >
                  Save to draft
                </button>
                <button
                  type="button"
                  onClick={handleContinue}
                  className="flex-1 py-3 rounded-xl bg-[#FF385C] hover:bg-[#E00B41] text-white text-xs font-bold shadow-[0_6px_16px_rgba(255,56,92,0.22)] transition"
                >
                  Continue
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => submitPost('draft')}
                  className="flex-1 py-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] hover:bg-[#E2E8F0]/50 text-[#222222] text-xs font-bold transition"
                >
                  Save to draft
                </button>
                <button
                  type="button"
                  onClick={() => submitPost('active')}
                  className="flex-1 py-3 rounded-xl bg-[#FF385C] hover:bg-[#E00B41] text-white text-xs font-bold shadow-[0_6px_16px_rgba(255,56,92,0.25)] transition"
                >
                  {editingPost ? 'Save changes' : 'Publish'}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
