import { useState } from 'react';
import { Home, Users, Sparkles, ChevronRight, CheckCircle2 } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import type { AuthPage } from '@/types/navigation';

interface Props {
  onNavigate: (page: AuthPage) => void;
  onExploreDemo?: () => void;
}

const SLIDES = [
  {
    icon: Home,
    title: 'Not just a room.',
    subtitle: 'A compatible home.',
    description: 'LivSync helps you find verified flats and compatible roommates who match the way you live.',
    tag: 'Verified Listings',
  },
  {
    icon: Users,
    title: 'Lifestyle matching.',
    subtitle: 'Beyond rent and location.',
    description: 'We evaluate sleeping routines, cleanliness standards, work styles, and habits before you commit.',
    tag: 'Compatibility Engine',
  },
  {
    icon: Sparkles,
    title: 'Balanced living.',
    subtitle: 'Similar and complementary.',
    description: 'Find flatmates who complement your routine, share household duties, and respect your personal space.',
    tag: 'Complementary Matching',
  },
];

export function WelcomePage({ onNavigate, onExploreDemo }: Props) {
  const [slide, setSlide] = useState(0);
  const current = SLIDES[slide];
  const IconComponent = current.icon;

  const handleNext = () => {
    if (slide < SLIDES.length - 1) {
      setSlide(slide + 1);
    } else {
      onNavigate('register');
    }
  };

  return (
    <div className="min-h-screen supports-[height:100dvh]:min-h-[100dvh] bg-white flex flex-col justify-between py-3 px-4 sm:py-5 sm:px-6 lg:px-10 pt-safe pb-safe relative overflow-hidden">
      {/* Top Header / Skip */}
      <div className="relative z-10 flex items-center justify-between max-w-md lg:max-w-5xl mx-auto w-full pt-1">
        <Logo size="md" />

        {slide < SLIDES.length - 1 ? (
          <button
            onClick={() => onNavigate('register')}
            className="text-xs font-bold text-[#6A6A6A] hover:text-[#222222] px-3 py-1.5 rounded-full hover:bg-[#F7F7F7] transition-colors"
          >
            Skip
          </button>
        ) : (
          <div className="w-12" aria-hidden="true" />
        )}
      </div>

      {/* Main Content Area: single-column on mobile/tablet, spacious 2-col hero on desktop */}
      <div className="relative z-10 max-w-md lg:max-w-5xl mx-auto w-full my-auto py-3 lg:grid lg:grid-cols-12 lg:gap-10 lg:items-center">
        {/* Desktop-only left hero copy & CTAs */}
        <div className="hidden lg:flex lg:col-span-6 flex-col items-start text-left space-y-5">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFF1F3] text-[#E00B41] text-xs font-bold">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#FF385C]" />
            <span>Web &amp; Mobile App • {current.tag}</span>
          </div>
          <h1 className="text-4xl xl:text-5xl font-extrabold text-[#222222] tracking-tight leading-[1.12] text-balance">
            Find a roommate who matches the way you <span className="text-[#FF385C]">live.</span>
          </h1>
          <p className="text-sm xl:text-base text-[#6A6A6A] leading-relaxed max-w-lg">
            Verified rooms, deterministic compatibility scoring, and shared living tools — use LivSync in any browser or install it on your phone.
          </p>
          <div className="w-full max-w-sm space-y-2.5 pt-2">
            <button
              onClick={handleNext}
              className="w-full py-3.5 px-6 rounded-full bg-[#FF385C] hover:bg-[#E00B41] text-white font-bold text-sm shadow-[0_8px_22px_rgba(255,56,92,0.28)] transition-all active:scale-98 flex items-center justify-center gap-2"
            >
              <span>{slide < SLIDES.length - 1 ? 'Next' : 'Get Started'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
            {onExploreDemo && (
              <button
                onClick={onExploreDemo}
                className="w-full py-3 px-6 rounded-full bg-white hover:bg-[#F8FAFC] border border-[#CBD5E1] text-[#222222] font-bold text-xs transition-all"
              >
                Continue as Demo Profile
              </button>
            )}
            <p className="text-left text-xs text-[#6A6A6A] pt-1">
              Already have an account?{' '}
              <button
                onClick={() => onNavigate('login')}
                className="text-[#FF385C] font-bold hover:underline"
              >
                Log in
              </button>
            </p>
          </div>
        </div>

        {/* Slide Card Area (mobile hero card + desktop right showcase) */}
        <div className="lg:col-span-6">
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 lg:p-10 flex flex-col items-center text-center">
            {/* Badge */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#E2E8F0] text-[#FF385C] text-xs font-bold mb-5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#FF385C]" />
              <span>{current.tag}</span>
            </div>

            {/* Icon Circle */}
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#FFF1F3] flex items-center justify-center text-[#FF385C] mb-5 border border-[#FF385C]/15">
              <IconComponent className="w-8 h-8 sm:w-9 sm:h-9" strokeWidth={1.8} />
            </div>

            {/* Headline & Subtitle */}
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#222222] tracking-tight leading-snug text-balance">
              {current.title}
              <br />
              <span className="text-[#FF385C] font-extrabold">{current.subtitle}</span>
            </h2>

            <p className="mt-3 text-sm text-[#6A6A6A] leading-relaxed max-w-sm text-balance">
              {current.description}
            </p>

            {/* Slide dots */}
            <div className="flex items-center gap-2 mt-6">
              {SLIDES.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setSlide(i)}
                  className={`h-2 rounded-full transition-all duration-200 ${
                    i === slide ? 'w-6 bg-[#FF385C]' : 'w-2 bg-[#CBD5E1] hover:bg-[#94A3B8]'
                  }`}
                  aria-label={`Slide ${i + 1}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile/Tablet Action Buttons Section (hidden on desktop since CTAs sit inside hero) */}
      <div className="lg:hidden relative z-10 max-w-md mx-auto w-full space-y-2.5 pb-2">
        {/* Next / Get Started */}
        <button
          onClick={handleNext}
          className="w-full py-3.5 px-6 rounded-full bg-[#FF385C] hover:bg-[#E00B41] text-white font-bold text-sm shadow-[0_8px_22px_rgba(255,56,92,0.28)] transition-all active:scale-98 flex items-center justify-center gap-2"
        >
          <span>{slide < SLIDES.length - 1 ? 'Next' : 'Get Started'}</span>
          <ChevronRight className="w-4 h-4" />
        </button>

        {/* Explore Demo */}
        {onExploreDemo && (
          <button
            onClick={onExploreDemo}
            className="w-full py-3 px-6 rounded-full bg-white hover:bg-[#F8FAFC] border border-[#CBD5E1] text-[#222222] font-bold text-xs transition-all"
          >
            Continue as Demo Profile
          </button>
        )}

        {/* Log in link */}
        <p className="text-center text-xs text-[#6A6A6A] pt-1">
          Already have an account?{' '}
          <button
            onClick={() => onNavigate('login')}
            className="text-[#FF385C] font-bold hover:underline"
          >
            Log in
          </button>
        </p>
      </div>
      <div className="hidden lg:block pb-2 text-center text-xs text-[#6A6A6A] relative z-10">
        LivSync — Compatibility before commitment
      </div>
    </div>
  );
}
