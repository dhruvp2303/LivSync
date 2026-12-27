import { useState } from 'react';
import {
  Bot,
  Calendar,
  Compass,
  Home,
  MapPin,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type { UserProfile } from '@/types';
import { Button } from '@/components/ui/Button';

export type SearchPanelMode = 'home' | 'roommate' | 'together';

interface HomeHeroSearchProps {
  currentUser: UserProfile;
  cityFilter: string;
  search: string;
  maxBudgetFilter: number;
  roomTypeFilter: 'all' | 'private' | 'shared';
  furnishingFilter: 'all' | 'fully-furnished' | 'semi-furnished' | 'unfurnished';
  moveInFilter: string;
  hideDealbreakers: boolean;
  activeFilterCount: number;
  hasRealSession?: boolean;
  onSearchChange: (q: string) => void;
  onMaxBudgetChange: (val: number) => void;
  onRoomTypeChange: (val: 'all' | 'private' | 'shared') => void;
  onFurnishingChange: (val: 'all' | 'fully-furnished' | 'semi-furnished' | 'unfurnished') => void;
  onMoveInChange: (val: string) => void;
  onHideDealbreakersChange: (val: boolean) => void;
  onOpenCityPicker?: () => void;
  onOpenFilters: () => void;
  onSubmitSearch: (mode: SearchPanelMode, groupSize?: number) => void;
  onOpenAIAssistant?: () => void;
  onToggleDemoMode?: () => void;
  onResetDemoData?: () => void;
  onNavigateAuth?: (page: 'welcome' | 'register' | 'login') => void;
}

export function HomeHeroSearch({
  currentUser,
  cityFilter,
  search,
  maxBudgetFilter,
  roomTypeFilter,
  furnishingFilter,
  moveInFilter,
  hideDealbreakers,
  activeFilterCount,
  hasRealSession,
  onSearchChange,
  onMaxBudgetChange,
  onRoomTypeChange,
  onFurnishingChange,
  onMoveInChange,
  onHideDealbreakersChange,
  onOpenCityPicker,
  onOpenFilters,
  onSubmitSearch,
  onOpenAIAssistant,
  onToggleDemoMode,
  onResetDemoData,
  onNavigateAuth,
}: HomeHeroSearchProps) {
  const [mode, setMode] = useState<SearchPanelMode>('home');
  const [groupSize, setGroupSize] = useState<number>(3);
  const [demoResetDone, setDemoResetDone] = useState(false);

  return (
    <section
      aria-label="Homepage hero and search"
      className="relative pt-5 pb-12 px-3 sm:px-6 bg-cover bg-center"
      style={{
        backgroundImage:
          'linear-gradient(180deg, rgba(15,23,42,0.82) 0%, rgba(15,23,42,0.62) 60%, rgba(248,250,252,1) 100%), url("https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1600&auto=format&fit=crop&q=80")',
      }}
    >
      <div className="max-w-6xl mx-auto space-y-5">
        {/* Account Mode Strip + Quick AI Match */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          {currentUser.isDemo ? (
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#1E293B]/85 border border-white/15 text-white backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
              <span className="text-[11px]">
                <strong>Demo Preview</strong> · Curated profiles &amp; live scoring
              </span>
              {onResetDemoData && (
                <button
                  type="button"
                  onClick={() => {
                    onResetDemoData();
                    setDemoResetDone(true);
                    setTimeout(() => setDemoResetDone(false), 2000);
                  }}
                  className="text-[11px] font-bold text-[#FFF1F3] hover:underline"
                >
                  {demoResetDone ? 'Reset ✓' : 'Reset'}
                </button>
              )}
              {hasRealSession && onToggleDemoMode ? (
                <button
                  type="button"
                  onClick={onToggleDemoMode}
                  className="text-[11px] font-bold text-[#10B981] hover:underline"
                >
                  Back to Live
                </button>
              ) : (
                onNavigateAuth && (
                  <button
                    type="button"
                    onClick={() => onNavigateAuth('register')}
                    className="text-[11px] font-bold text-[#008CFF] hover:underline"
                  >
                    Sign up
                  </button>
                )
              )}
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#ECFDF5]/15 border border-[#10B981]/35 text-emerald-100 backdrop-blur-sm text-[11px]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
              <span>
                <strong>Live Network</strong> · Supabase verified visibility
              </span>
              {onToggleDemoMode && (
                <button
                  type="button"
                  onClick={onToggleDemoMode}
                  className="font-bold text-white/90 hover:underline ml-1"
                >
                  Demo mode
                </button>
              )}
            </div>
          )}

          {onOpenAIAssistant && (
            <button
              type="button"
              onClick={onOpenAIAssistant}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#EEF2FF] text-[#4338CA] text-xs font-bold shadow-xs hover:bg-white transition"
            >
              <Bot className="w-3.5 h-3.5 text-[#6366F1]" />
              <span>AI Vibe Assistant</span>
            </button>
          )}
        </div>

        {/* Hero Headline */}
        <div className="max-w-2xl space-y-2 pt-1">
          <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold text-white tracking-tight leading-[1.12]">
            Find a place that feels like you.
          </h1>
          <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
            Discover your next home and the people you&apos;ll love sharing it with.
          </p>
        </div>

        {/* 3-Mode Structured Search Panel */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_12px_36px_rgba(15,23,42,0.16)] p-4 sm:p-5 space-y-4">
          {/* Mode Tabs + Dealbreaker Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Search mode"
              className="inline-flex flex-wrap p-1 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] gap-1"
            >
              {(
                [
                  { id: 'home', label: 'Find a Home', Icon: Home },
                  { id: 'roommate', label: 'Find a Roommate', Icon: Users },
                  { id: 'together', label: 'Find Together', Icon: Compass },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = mode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMode(id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition ${
                      active
                        ? 'bg-[#008CFF] text-white shadow-xs'
                        : 'text-[#6A6A6A] hover:text-[#222222]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onHideDealbreakersChange(!hideDealbreakers)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                  hideDealbreakers
                    ? 'bg-[#ECFDF5] border-[#10B981]/40 text-[#047857]'
                    : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#6A6A6A] hover:text-[#222222]'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>No Dealbreakers</span>
              </button>

              <button
                type="button"
                onClick={onOpenFilters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border border-[#E2E8F0] bg-white hover:border-[#008CFF] text-[#008CFF] transition"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#008CFF]" />
                <span>
                  Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                </span>
              </button>
            </div>
          </div>

          {/* Mode-Adaptive Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-stretch">
            {/* Field 1: City / Area */}
            <div className="lg:col-span-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-white transition p-3 flex flex-col justify-between">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#6A6A6A] uppercase tracking-wider">
                <span>City / Area</span>
                {onOpenCityPicker && (
                  <button
                    type="button"
                    onClick={onOpenCityPicker}
                    className="text-[#FF385C] font-bold normal-case hover:underline"
                  >
                    Pick city
                  </button>
                )}
              </div>
              <div className="flex items-center gap-1.5 mt-1">
                <MapPin className="w-4 h-4 text-[#FF385C] shrink-0" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={
                    cityFilter === 'all' ? 'City, locality or vibe...' : `${cityFilter} · locality...`
                  }
                  aria-label="City or locality"
                  className="w-full min-w-0 bg-transparent text-sm font-bold text-[#222222] placeholder:text-[#6A6A6A] placeholder:font-normal outline-none"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Clear search"
                    className="text-[#6A6A6A] hover:text-[#222222]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Field 2: Budget */}
            <div className="lg:col-span-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 flex flex-col justify-between">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#6A6A6A] uppercase tracking-wider">
                <span>{mode === 'together' ? 'Combined Budget' : 'Monthly Budget'}</span>
                <span className="font-bold text-[#FF385C] normal-case">
                  Up to ₹{(mode === 'together' ? maxBudgetFilter * groupSize : maxBudgetFilter).toLocaleString()}
                </span>
              </div>
              <input
                type="range"
                min={4000}
                max={35000}
                step={1000}
                value={maxBudgetFilter}
                onChange={(e) => onMaxBudgetChange(Number(e.target.value))}
                aria-label="Maximum monthly budget"
                className="w-full mt-2"
              />
            </div>

            {/* Field 3: Move-in Date */}
            <div className="lg:col-span-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 flex flex-col justify-between">
              <label
                htmlFor="hero-move-in"
                className="text-[11px] font-semibold text-[#6A6A6A] uppercase tracking-wider flex items-center gap-1"
              >
                <Calendar className="w-3 h-3 text-[#FF385C]" />
                <span>{mode === 'together' ? 'Timeline' : 'Move-in'}</span>
              </label>
              <input
                id="hero-move-in"
                type="date"
                value={moveInFilter}
                onChange={(e) => onMoveInChange(e.target.value)}
                className="mt-1 bg-transparent text-xs sm:text-sm font-bold text-[#222222] outline-none"
              />
            </div>

            {/* Field 4: Mode-specific selector */}
            <div className="lg:col-span-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 flex flex-col justify-between">
              {mode === 'home' && (
                <>
                  <span className="text-[11px] font-semibold text-[#6A6A6A] uppercase tracking-wider">
                    Room &amp; Furnishing
                  </span>
                  <select
                    aria-label="Room preference"
                    value={`${roomTypeFilter}:${furnishingFilter}`}
                    onChange={(e) => {
                      const [rt, ff] = e.target.value.split(':');
                      onRoomTypeChange(rt as 'all' | 'private' | 'shared');
                      onFurnishingChange(
                        ff as 'all' | 'fully-furnished' | 'semi-furnished' | 'unfurnished'
                      );
                    }}
                    className="mt-1 bg-transparent text-xs sm:text-sm font-bold text-[#222222] outline-none cursor-pointer"
                  >
                    <option value="all:all">Any Room</option>
                    <option value="private:fully-furnished">Private · Furnished</option>
                    <option value="private:all">Private Room</option>
                    <option value="shared:all">Shared Room</option>
                    <option value="all:semi-furnished">Semi-Furnished</option>
                  </select>
                </>
              )}

              {mode === 'roommate' && (
                <>
                  <span className="text-[11px] font-semibold text-[#6A6A6A] uppercase tracking-wider">
                    Sharing Preference
                  </span>
                  <select
                    aria-label="Room-sharing preference"
                    value={roomTypeFilter}
                    onChange={(e) =>
                      onRoomTypeChange(e.target.value as 'all' | 'private' | 'shared')
                    }
                    className="mt-1 bg-transparent text-xs sm:text-sm font-bold text-[#222222] outline-none cursor-pointer"
                  >
                    <option value="all">Any Sharing</option>
                    <option value="private">Private Roommates</option>
                    <option value="shared">Twin / Shared</option>
                  </select>
                </>
              )}

              {mode === 'together' && (
                <>
                  <span className="text-[11px] font-semibold text-[#6A6A6A] uppercase tracking-wider">
                    Group Size
                  </span>
                  <select
                    aria-label="Group size"
                    value={groupSize}
                    onChange={(e) => setGroupSize(Number(e.target.value))}
                    className="mt-1 bg-transparent text-xs sm:text-sm font-bold text-[#222222] outline-none cursor-pointer"
                  >
                    <option value={2}>2 Friends (2 BHK)</option>
                    <option value={3}>3 Friends (3 BHK)</option>
                    <option value={4}>4 Friends (3–4 BHK)</option>
                  </select>
                </>
              )}
            </div>

            {/* Search CTA */}
            <div className="lg:col-span-2 flex">
              <Button
                variant="primary"
                size="lg"
                fullWidth
                leftIcon={<Search className="w-4 h-4" />}
                onClick={() => onSubmitSearch(mode, groupSize)}
                className="h-full min-h-[52px]"
              >
                Search
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
