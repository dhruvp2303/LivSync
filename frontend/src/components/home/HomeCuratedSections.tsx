import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Heart,
  Home,
  MapPin,
  Plus,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import type { CandidateCard } from '@/types';
import { Logo } from '@/components/ui/Logo';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Avatar } from '@/components/ui/Avatar';

const DEFAULT_ROOM_IMG =
  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=900&auto=format&fit=crop&q=80';

interface HomeCuratedSectionsProps {
  allCandidates: CandidateCard[];
  selectedCity: string;
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onViewProfile: (candidate: CandidateCard) => void;
  onSelectCity: (city: string) => void;
  onOpenCommunity?: () => void;
  onOpenCreatePost?: () => void;
}

export function HomeCuratedSections({
  allCandidates,
  selectedCity,
  savedIds,
  onToggleSave,
  onViewProfile,
  onSelectCity,
  onOpenCommunity,
  onOpenCreatePost,
}: HomeCuratedSectionsProps) {
  const homesInCity = allCandidates
    .filter(
      (c) =>
        c.profile.intent === 'has-place' &&
        (selectedCity === 'all' ||
          c.profile.city.toLowerCase() === selectedCity.toLowerCase())
    )
    .slice(0, 4);

  const recommendedLifestyle = [...allCandidates]
    .sort((a, b) => b.vibeMatch.overallScore - a.vibeMatch.overallScore)
    .slice(0, 4);

  const compatibleRoommates = allCandidates
    .filter((c) => c.profile.intent === 'seeking-room')
    .sort((a, b) => b.vibeMatch.overallScore - a.vibeMatch.overallScore)
    .slice(0, 4);

  const verifiedSpaces = allCandidates
    .filter(
      (c) =>
        c.profile.intent === 'has-place' &&
        (c.profile.verificationStatus === 'approved' ||
          c.profile.roomInfo?.verificationStatus === 'approved')
    )
    .slice(0, 4);

  const renderMiniListingCard = (c: CandidateCard) => {
    const isSaved = savedIds.includes(c.profile.id);
    const isVerified =
      c.profile.verificationStatus === 'approved' ||
      c.profile.roomInfo?.verificationStatus === 'approved';
    const price = c.profile.roomInfo?.rentPerPerson ?? c.profile.budget;
    const photo = c.profile.roomInfo?.photoUrls?.[0] || DEFAULT_ROOM_IMG;

    return (
      <Card
        key={c.profile.id}
        padding="none"
        hoverable
        className="overflow-hidden cursor-pointer flex flex-col"
        onClick={() => onViewProfile(c)}
      >
        <div className="relative aspect-[4/3] bg-[#FFF1F3]">
          <img
            src={photo}
            alt={c.profile.roomInfo?.title || c.profile.displayName}
            loading="lazy"
            className="w-full h-full object-cover"
          />
          <div className="absolute top-2.5 left-2.5 flex gap-1.5">
            {isVerified && (
              <Badge variant="verified" icon={<CheckCircle2 className="w-3 h-3" />}>
                Verified
              </Badge>
            )}
            <Badge variant="ai" icon={<Sparkles className="w-3 h-3" />}>
              {c.vibeMatch.overallScore}%
            </Badge>
          </div>
          <button
            type="button"
            aria-label={isSaved ? 'Remove from saved' : 'Save listing'}
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(c.profile.id);
            }}
            className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center transition ${
              isSaved ? 'bg-[#FFF1F2] text-[#FB7185]' : 'bg-white/90 text-[#222222]'
            }`}
          >
            <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>
        <div className="p-3.5 space-y-1.5 flex-1 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#222222] truncate">
              {c.profile.roomInfo?.title || `Room with ${c.profile.displayName}`}
            </h3>
            <p className="text-xs text-[#6A6A6A] flex items-center gap-1 mt-0.5 truncate">
              <MapPin className="w-3 h-3 text-[#FF385C] shrink-0" />
              <span>
                {c.profile.roomInfo?.locality || c.profile.city}, {c.profile.city}
              </span>
            </p>
          </div>
          <div className="pt-2 flex items-center justify-between border-t border-[#E2E8F0]">
            <span className="text-sm font-extrabold text-[#222222]">
              ₹{price.toLocaleString()}
              <span className="text-[11px] font-normal text-[#6A6A6A]">/mo</span>
            </span>
            <span className="text-xs font-semibold text-[#FF385C]">View →</span>
          </div>
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-10 mt-10">
      {/* Explore Homes in Selected City */}
      {homesInCity.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#222222]">
                {selectedCity === 'all'
                  ? 'Explore homes across India'
                  : `Explore homes in ${selectedCity}`}
              </h2>
              <p className="text-xs text-[#6A6A6A]">
                Curated shared flats and private rooms ready for move-in
              </p>
            </div>
            {selectedCity !== 'all' && (
              <button
                type="button"
                onClick={() => onSelectCity('all')}
                className="text-xs font-semibold text-[#FF385C] hover:underline"
              >
                Show all cities
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {homesInCity.map(renderMiniListingCard)}
          </div>
        </section>
      )}

      {/* Recommended for Your Lifestyle */}
      {recommendedLifestyle.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-[#222222]">Recommended for your lifestyle</h2>
            <p className="text-xs text-[#6A6A6A]">
              Ranked by sleep schedule, cleanliness, noise, and shared interests
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recommendedLifestyle.map((c) => (
              <Card
                key={c.profile.id}
                hoverable
                className="cursor-pointer flex flex-col justify-between gap-3"
                onClick={() => onViewProfile(c)}
              >
                <div className="flex items-center gap-3">
                  <Avatar
                    src={c.profile.avatarUrl || undefined}
                    name={c.profile.displayName}
                    size="md"
                    className="rounded-xl shrink-0"
                  />
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#222222] truncate">
                      {c.profile.displayName}
                    </h3>
                    <p className="text-xs text-[#6A6A6A] truncate">
                      {c.profile.city} · ₹{c.profile.budget.toLocaleString()}/mo
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0]">
                  <Badge variant="ai" icon={<Sparkles className="w-3 h-3" />}>
                    {c.vibeMatch.overallScore}% Match
                  </Badge>
                  <span className="text-xs font-semibold text-[#FF385C]">Profile →</span>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Compatible Roommates + Group Accommodation Banner */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <Card className="lg:col-span-7 bg-[#F8FAFC] border-[#E2E8F0] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#222222]">Compatible roommates</h2>
              <p className="text-xs text-[#6A6A6A]">
                People actively looking to share a home in your budget
              </p>
            </div>
            <Badge variant="sage">{compatibleRoommates.length} highlights</Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {compatibleRoommates.map((c) => (
              <button
                key={c.profile.id}
                type="button"
                onClick={() => onViewProfile(c)}
                className="text-left p-3 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#FF385C] transition flex items-center gap-3"
              >
                <Avatar
                  src={c.profile.avatarUrl || undefined}
                  name={c.profile.displayName}
                  size="sm"
                  className="rounded-full shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#222222] truncate">
                    {c.profile.displayName}
                  </p>
                  <p className="text-[11px] text-[#6A6A6A] truncate">
                    {c.profile.city} · {c.vibeMatch.overallScore}% Vibe
                  </p>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-[#FF385C] shrink-0" />
              </button>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-5 bg-[#FFF1F3]/70 border-[#FF385C]/20 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <Badge variant="sage" icon={<Users className="w-3 h-3" />}>
              Group Accommodation
            </Badge>
            <h2 className="text-lg font-bold text-[#E00B41]">
              Moving with friends or looking for a group?
            </h2>
            <p className="text-xs text-[#3F3F3F] leading-relaxed">
              Form a living group, pool your combined budget, and discover 2 BHK / 3 BHK homes together.
            </p>
          </div>
          {onOpenCommunity && (
            <Button
              variant="primary"
              size="md"
              rightIcon={<Compass className="w-4 h-4" />}
              onClick={onOpenCommunity}
            >
              Explore Community &amp; Groups
            </Button>
          )}
        </Card>
      </section>

      {/* Verified Living Spaces (only if verified items exist) */}
      {verifiedSpaces.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#10B981]" />
            <div>
              <h2 className="text-xl font-bold text-[#222222]">Verified living spaces</h2>
              <p className="text-xs text-[#6A6A6A]">
                Listings with verified identity and property checks
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {verifiedSpaces.map(renderMiniListingCard)}
          </div>
        </section>
      )}

      {/* How LivSync Works & Why Trust LivSync */}
      <section
        id="how-it-works-section"
        className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-12 gap-5"
      >
        <Card className="lg:col-span-7 space-y-4">
          <h2 className="text-xl font-bold text-[#222222]">How LivSync works</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {[
              {
                step: '01',
                title: 'Share your vibe',
                body: 'Set your budget, city, sleep rhythm, cleanliness, and dealbreakers.',
              },
              {
                step: '02',
                title: 'Match with clarity',
                body: 'See transparent compatibility scores and privacy-protected neighborhood maps.',
              },
              {
                step: '03',
                title: 'Visit & move in',
                body: 'Chat safely, schedule visits, and manage shared expenses in My Home.',
              },
            ].map((item) => (
              <div key={item.step} className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <span className="text-xs font-extrabold text-[#FF385C]">{item.step}</span>
                <h3 className="text-sm font-bold text-[#222222] mt-1">{item.title}</h3>
                <p className="text-xs text-[#6A6A6A] mt-1 leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-5 space-y-4 bg-[#F8FAFC]">
          <h2 className="text-xl font-bold text-[#222222]">Why trust LivSync</h2>
          <ul className="space-y-2.5 text-xs text-[#3F3F3F]">
            <li className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
              <span>Exact street addresses stay private until you confirm a visit.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
              <span>Verification badges appear only when identity/property checks are approved.</span>
            </li>
            <li className="flex items-start gap-2">
              <Home className="w-4 h-4 text-[#FF385C] shrink-0 mt-0.5" />
              <span>Built-in dealbreakers, reporting, and blocking keep you in control.</span>
            </li>
          </ul>
          {onOpenCreatePost && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={onOpenCreatePost}
            >
              List Your Space
            </Button>
          )}
        </Card>
      </section>

      {/* Midnight Slate Footer */}
      <footer className="rounded-2xl bg-[#0F172A] text-white p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <Logo size="sm" textClassName="text-white" />
            <p className="text-xs text-slate-300">
              Live With Your Vibe. · India-first roommate &amp; living-space discovery.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href="/download"
              className="px-3.5 py-2 rounded-xl bg-[#1E293B] hover:bg-slate-700 text-xs font-semibold text-white transition"
            >
              Get Android App
            </a>
            {onOpenCreatePost && (
              <button
                type="button"
                onClick={onOpenCreatePost}
                className="px-3.5 py-2 rounded-xl bg-[#FF385C] hover:bg-[#E00B41] text-xs font-semibold text-white transition"
              >
                List Your Space
              </button>
            )}
          </div>
        </div>
        <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row flex-wrap items-start sm:items-center justify-between gap-3 text-[11px] text-slate-400">
          <span>© {new Date().getFullYear()} LivSync. All rights reserved.</span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <a href="#privacy" className="hover:text-white transition">Privacy Policy</a>
            <a href="#cookies" className="hover:text-white transition">Cookie Notice</a>
            <a href="#terms" className="hover:text-white transition">Terms</a>
            <a href="#safety" className="hover:text-white transition">Safety</a>
            <a href="#deletion" className="hover:text-white transition">Data &amp; Deletion</a>
            <a href="#contact" className="hover:text-white transition">Grievance &amp; Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
