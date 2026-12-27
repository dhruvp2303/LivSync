import { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Calendar,
  CheckCircle2,
  Compass,
  Heart,
  Home,
  LocateFixed,
  MapPin,
  MessageCircle,
  Music,
  Search,
  ShieldCheck,
  Sparkles,
  Sprout,
  Users,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';

interface Props {
  onBackToApp: () => void;
}

const BRAND_SWATCHES = [
  { name: 'Primary Forest', hex: '#FF385C', text: 'text-white', role: 'Primary CTAs, brand anchors' },
  { name: 'Dark Pine', hex: '#E00B41', text: 'text-white', role: 'Hover states, deep accents' },
  { name: 'Soft Sage', hex: '#FFF1F3', text: 'text-[#E00B41]', role: 'Secondary surfaces, focus rings' },
  { name: 'Warm Cream', hex: '#F8FAFC', text: 'text-[#222222]', role: 'Editorial & lifestyle sections' },
  { name: 'Terracotta', hex: '#FF385C', text: 'text-white', role: 'Warm selected highlights' },
  { name: 'Charcoal Ink', hex: '#222222', text: 'text-white', role: 'Primary headings & body text' },
];

const SEMANTIC_SWATCHES = [
  { name: 'Emerald Teal (Verified)', hex: '#10B981', tint: '#ECFDF5', role: 'Verified badges, Available Now, high match %' },
  { name: 'Electric Indigo (AI / Vibe)', hex: '#6366F1', tint: '#EEF2FF', role: 'AI Match pills, score rings, smart tags' },
  { name: 'Warm Sunset (Community)', hex: '#FB7185', tint: '#FFF1F2', role: 'Swipe likes, RSVP chips, heart saves' },
  { name: 'Ice Sky (City & Filter)', hex: '#38BDF8', tint: '#E0F2FE', role: 'Active city pill, selected filter borders' },
  { name: 'Cool Alabaster (Canvas)', hex: '#F8FAFC', tint: '#FFFFFF', role: 'Page canvas so #FFFFFF cards pop' },
  { name: 'Midnight Slate (Dark)', hex: '#0F172A', tint: '#1E293B', role: 'Footer surface, dark cards, hero overlay' },
];

export function DesignSystemPreview({ onBackToApp }: Props) {
  const [searchMode, setSearchMode] = useState<'home' | 'roommate' | 'together'>('home');
  const [liked, setLiked] = useState(false);
  const [selectedCity, setSelectedCity] = useState('Bengaluru');

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#222222] pb-16">
      {/* Sticky Preview Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Logo size="sm" subtitle="Phase 1 Design System" />
          </div>
          <div className="flex items-center gap-2.5">
            <Badge variant="sage">Live With Your Vibe</Badge>
            <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-3.5 h-3.5" />} onClick={onBackToApp}>
              Back to App
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-12">
        {/* Intro */}
        <section className="space-y-2">
          <Badge variant="ai" icon={<Sparkles className="w-3 h-3" />}>
            Phase 1 — Visual Direction &amp; Design System
          </Badge>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#222222]">
            LivSync Unified Design Language
          </h1>
          <p className="text-sm sm:text-base text-[#6A6A6A] max-w-2xl">
            Light-first architecture pairing Deep Forest Green (<code className="text-[#FF385C] font-semibold">#FF385C</code>) and Cool Alabaster (<code className="font-semibold">#F8FAFC</code>) with semantic Emerald, Electric Indigo, Warm Sunset, Ice Sky, and Midnight Slate accents.
          </p>
        </section>

        {/* 1. Color Palette */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[#222222]">1. Color Palette</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {BRAND_SWATCHES.map((s) => (
              <Card key={s.hex} padding="none" className="overflow-hidden">
                <div className={`h-20 p-3 flex items-end ${s.text}`} style={{ backgroundColor: s.hex }}>
                  <span className="text-xs font-bold tracking-wide">{s.hex}</span>
                </div>
                <div className="p-3">
                  <p className="text-xs font-bold text-[#222222]">{s.name}</p>
                  <p className="text-[11px] text-[#6A6A6A] mt-0.5">{s.role}</p>
                </div>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {SEMANTIC_SWATCHES.map((s) => (
              <Card key={s.hex} padding="sm" className="flex items-center gap-3.5">
                <div className="flex -space-x-2 shrink-0">
                  <span
                    className="w-10 h-10 rounded-xl border border-[#E2E8F0] shadow-xs"
                    style={{ backgroundColor: s.hex }}
                  />
                  <span
                    className="w-10 h-10 rounded-xl border border-[#E2E8F0]"
                    style={{ backgroundColor: s.tint }}
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#222222] truncate">
                    {s.name} · <span className="font-mono text-[#6A6A6A]">{s.hex}</span>
                  </p>
                  <p className="text-[11px] text-[#6A6A6A] mt-0.5 line-clamp-2">{s.role}</p>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* 2. Typography & Components */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-5 space-y-4">
            <h2 className="text-lg font-bold text-[#222222]">2. Typography Scale</h2>
            <div className="space-y-3 divide-y divide-[#E2E8F0]">
              <div className="pt-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6A6A6A]">Display / Hero</span>
                <p className="text-3xl font-extrabold tracking-tight text-[#222222]">Find a place that feels like you.</p>
              </div>
              <div className="pt-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6A6A6A]">Section Heading</span>
                <p className="text-xl font-bold text-[#222222]">Explore homes in Bengaluru</p>
              </div>
              <div className="pt-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6A6A6A]">Body Copy</span>
                <p className="text-sm text-[#3F3F3F] leading-relaxed">
                  Discover verified flats and compatible roommates who match your daily routine, budget, and lifestyle.
                </p>
              </div>
              <div className="pt-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6A6A6A]">Metadata / Caption</span>
                <p className="text-xs font-medium text-[#6A6A6A]">Indiranagar · 2 BHK Private Room · Available 1 Jan</p>
              </div>
            </div>
          </Card>

          <Card className="lg:col-span-7 space-y-5">
            <h2 className="text-lg font-bold text-[#222222]">3. Buttons, Badges &amp; Inputs</h2>

            <div className="flex flex-wrap gap-2.5">
              <Button variant="primary">Primary Action</Button>
              <Button variant="sage">Soft Sage</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="secondary">Midnight</Button>
              <Button variant="indigo" size="sm" leftIcon={<Sparkles className="w-3.5 h-3.5" />}>
                AI Match
              </Button>
              <Button variant="sunset" size="sm" leftIcon={<Heart className="w-3.5 h-3.5" />}>
                Save Vibe
              </Button>
            </div>

            <div className="flex flex-wrap gap-2">
              <Badge variant="verified" icon={<ShieldCheck className="w-3.5 h-3.5" />}>
                Verified Space
              </Badge>
              <Badge variant="ai" icon={<Sparkles className="w-3.5 h-3.5" />}>
                94% Vibe Match
              </Badge>
              <Badge variant="community" icon={<Calendar className="w-3.5 h-3.5" />}>
                Community Event
              </Badge>
              <Badge variant="city" icon={<MapPin className="w-3.5 h-3.5" />}>
                Bengaluru
              </Badge>
              <Badge variant="terracotta">Warm Highlight</Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Search City or Locality"
                placeholder="e.g. Indiranagar, Koramangala"
                icon={<Search className="w-4 h-4" />}
              />
              <Input
                label="Monthly Budget (₹)"
                placeholder="e.g. ₹14,000"
                helperText="Inclusive of maintenance where listed"
              />
            </div>
          </Card>
        </section>

        {/* 4. Representative Navigation + Hero Search Panel */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[#222222]">4. Representative Navigation &amp; 3-Mode Search Panel</h2>
          <Card padding="none" className="overflow-hidden">
            {/* Desktop Header Preview */}
            <div className="px-5 h-[68px] border-b border-[#E2E8F0] bg-white flex items-center justify-between gap-4">
              <div className="flex items-center gap-6">
                <Logo size="sm" />
                <nav className="hidden md:flex items-center gap-5 text-sm font-semibold text-[#3F3F3F]">
                  <span className="text-[#FF385C] border-b-2 border-[#FF385C] py-5">Discover</span>
                  <span className="hover:text-[#FF385C] cursor-pointer">Find a Home</span>
                  <span className="hover:text-[#FF385C] cursor-pointer">Find Roommates</span>
                  <span className="hover:text-[#FF385C] cursor-pointer">Community</span>
                  <span className="hover:text-[#FF385C] cursor-pointer">How It Works</span>
                </nav>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E0F2FE] border border-[#38BDF8]/50 text-[#0369A1] text-xs font-bold"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{selectedCity}</span>
                </button>
                <button
                  type="button"
                  aria-label="Notifications"
                  className="w-9 h-9 rounded-full border border-[#E2E8F0] flex items-center justify-center text-[#3F3F3F] hover:bg-[#F8FAFC]"
                >
                  <Bell className="w-4 h-4" />
                </button>
                <Button variant="primary" size="sm">
                  List Your Space
                </Button>
              </div>
            </div>

            {/* Structured Search Panel Preview */}
            <div className="p-6 sm:p-8 bg-[#F8FAFC]">
              <div className="max-w-4xl mx-auto space-y-4">
                <div className="inline-flex p-1 rounded-2xl bg-white border border-[#E2E8F0] shadow-xs">
                  {(
                    [
                      { id: 'home', label: 'Find a Home', icon: Home },
                      { id: 'roommate', label: 'Find a Roommate', icon: Users },
                      { id: 'together', label: 'Find Together', icon: Compass },
                    ] as const
                  ).map((tab) => {
                    const Icon = tab.icon;
                    const active = searchMode === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setSearchMode(tab.id)}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                          active
                            ? 'bg-[#FF385C] text-white shadow-xs'
                            : 'text-[#6A6A6A] hover:text-[#222222]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_10px_32px_rgba(15,23,42,0.08)] p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-center">
                  <div className="px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                    <p className="text-[11px] font-semibold text-[#6A6A6A]">City / Area</p>
                    <p className="text-sm font-bold text-[#222222] mt-0.5">{selectedCity}, Indiranagar</p>
                  </div>
                  <div className="px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                    <p className="text-[11px] font-semibold text-[#6A6A6A]">
                      {searchMode === 'together' ? 'Combined Budget' : 'Monthly Budget'}
                    </p>
                    <p className="text-sm font-bold text-[#222222] mt-0.5">
                      {searchMode === 'together' ? '₹32,000 – ₹45,000' : '₹10,000 – ₹18,000'}
                    </p>
                  </div>
                  <div className="px-3 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                    <p className="text-[11px] font-semibold text-[#6A6A6A]">
                      {searchMode === 'home'
                        ? 'Accommodation'
                        : searchMode === 'roommate'
                        ? 'Lifestyle Fit'
                        : 'Group Size'}
                    </p>
                    <p className="text-sm font-bold text-[#222222] mt-0.5">
                      {searchMode === 'home'
                        ? 'Private Room · Furnished'
                        : searchMode === 'roommate'
                        ? 'Non-smoker · Early Bird'
                        : '3 Friends · 3 BHK'}
                    </p>
                  </div>
                  <Button variant="primary" size="lg" fullWidth leftIcon={<Search className="w-4 h-4" />}>
                    Search
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        </section>

        {/* 5. Representative Cards & City Selector Preview */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Listing Card */}
          <Card padding="none" hoverable className="lg:col-span-4 overflow-hidden">
            <div className="relative aspect-[4/3] bg-[#FFF1F3]">
              <img
                src="https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=900&auto=format&fit=crop&q=80"
                alt="Sunlit 2BHK in Indiranagar"
                className="w-full h-full object-cover"
              />
              <div className="absolute top-3 left-3 flex gap-1.5">
                <Badge variant="verified" icon={<CheckCircle2 className="w-3 h-3" />}>
                  Verified
                </Badge>
                <Badge variant="ai" icon={<Sparkles className="w-3 h-3" />}>
                  94% Match
                </Badge>
              </div>
              <button
                type="button"
                onClick={() => setLiked((v) => !v)}
                aria-label="Save listing"
                className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-sm transition-colors ${
                  liked ? 'bg-[#FFF1F2] text-[#FB7185]' : 'bg-white/90 text-[#222222]'
                }`}
              >
                <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
              </button>
            </div>
            <div className="p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#222222]">Sunlit Room in 2 BHK</h3>
                  <p className="text-xs text-[#6A6A6A] flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-[#FF385C]" />
                    Indiranagar, Bengaluru
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-base font-extrabold text-[#222222]">₹14,500</p>
                  <p className="text-[11px] text-[#6A6A6A]">per month</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <Badge variant="neutral">Private Bath</Badge>
                <Badge variant="neutral">Wi-Fi · Kitchen</Badge>
                <Badge variant="verified">Available Now</Badge>
              </div>
            </div>
          </Card>

          {/* Personality-Led Roommate Card */}
          <Card hoverable className="lg:col-span-4 relative overflow-hidden flex flex-col justify-between">
            {/* Subtle interest-driven botanical & music accents */}
            <div className="absolute -top-3 -right-3 w-20 h-20 rounded-full bg-[#FFF1F3]/70 flex items-center justify-center pointer-events-none">
              <Sprout className="w-8 h-8 text-[#FF385C]/35" />
            </div>
            <div className="space-y-3 relative z-10">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-[#FFF1F3] flex items-center justify-center font-extrabold text-lg text-[#FF385C]">
                  AK
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-base font-bold text-[#222222]">Ananya Kapoor, 25</h3>
                    <ShieldCheck className="w-4 h-4 text-[#10B981]" />
                  </div>
                  <p className="text-xs text-[#6A6A6A]">Product Designer · Bengaluru</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Badge variant="ai" icon={<Sparkles className="w-3 h-3" />}>
                  92% Vibe Match
                </Badge>
                <Badge variant="sage" icon={<Music className="w-3 h-3" />}>
                  Vinyl &amp; Plants
                </Badge>
              </div>

              <p className="text-xs text-[#3F3F3F] leading-relaxed">
                Early bird, loves indoor plants, weekend acoustic sessions, and keeping shared spaces calm and tidy.
              </p>
            </div>

            <div className="pt-4 mt-4 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] text-[#6A6A6A]">Preferred Budget</p>
                <p className="text-sm font-bold text-[#222222]">₹12k – ₹16k/mo</p>
              </div>
              <Button variant="primary" size="sm" leftIcon={<MessageCircle className="w-3.5 h-3.5" />}>
                Connect
              </Button>
            </div>
          </Card>

          {/* City Selector Preview */}
          <Card className="lg:col-span-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#222222]">City Selector Preview</h3>
              <span className="text-xs font-semibold text-[#FF385C] inline-flex items-center gap-1">
                <LocateFixed className="w-3.5 h-3.5" />
                Detect Location
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {['Mumbai', 'Delhi-NCR', 'Bengaluru', 'Hyderabad', 'Ahmedabad', 'Pune'].map((city) => {
                const active = selectedCity === city;
                return (
                  <button
                    key={city}
                    type="button"
                    onClick={() => setSelectedCity(city)}
                    className={`p-2.5 rounded-xl border text-center transition-all ${
                      active
                        ? 'bg-[#E0F2FE] border-[#38BDF8] text-[#0369A1] font-bold'
                        : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#3F3F3F] hover:border-[#CBD5E1]'
                    }`}
                  >
                    <p className="text-xs truncate">{city}</p>
                  </button>
                );
              })}
            </div>
            <div className="rounded-xl bg-[#0F172A] text-white p-3.5 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold">Midnight Slate Footer Surface</p>
                <p className="text-[11px] text-slate-300">High-contrast dark anchor (#0F172A)</p>
              </div>
              <Badge variant="dark">LivSync</Badge>
            </div>
          </Card>
        </section>
      </main>
    </div>
  );
}
