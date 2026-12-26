import { useEffect, useState } from 'react';
import { LogoIcon } from '@/components/ui/Logo';
import type { AuthPage } from '@/types/navigation';

interface Props {
  onNavigate: (page: AuthPage) => void;
}

export function SplashPage({ onNavigate }: Props) {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 250);
    const t2 = setTimeout(() => setPhase(2), 750);
    const t3 = setTimeout(() => onNavigate('welcome'), 2000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onNavigate]);

  return (
    <div
      onClick={() => onNavigate('welcome')}
      className="min-h-screen supports-[height:100dvh]:min-h-[100dvh] bg-[#FAFAFB] flex flex-col items-center justify-center relative overflow-hidden select-none cursor-pointer px-4 sm:px-6 pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]"
    >
      <div className="pointer-events-none absolute -top-24 -right-24 w-56 h-56 sm:w-80 sm:h-80 lg:w-[28rem] lg:h-[28rem] rounded-full bg-[#FCEAD7]/60 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 w-56 h-56 sm:w-80 sm:h-80 lg:w-[28rem] lg:h-[28rem] rounded-full bg-[#FDF1E4]/70 blur-3xl" />
      {/* Brand Icon & Title */}
      <div
        className={`relative z-10 flex flex-col items-center gap-4 sm:gap-5 transition-all duration-700 ease-out ${
          phase >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
        }`}
      >
        <div className="shadow-[0_14px_34px_rgba(250,167,91,0.24)] rounded-[22px] sm:rounded-[26px] scale-90 sm:scale-100 lg:scale-110 transition-transform">
          <LogoIcon size={88} />
        </div>

        <div className="text-center">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#181614] tracking-[0.18em]">
            LIVSYNC
          </h1>
          <p
            className={`mt-1.5 sm:mt-2 text-[#646561] text-[10px] sm:text-xs lg:text-sm font-semibold tracking-wider uppercase transition-all duration-700 delay-200 ${
              phase >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
            }`}
          >
            Rooms • Roommates • Compatibility
          </p>
        </div>
      </div>

      {/* Subtle Loading Indicator */}
      <div
        className={`relative z-10 flex gap-1.5 sm:gap-2 mt-7 sm:mt-9 transition-all duration-500 delay-300 ${
          phase >= 1 ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#FAA75B] animate-pulse"
            style={{ animationDelay: `${i * 0.15}s`, animationDuration: '1s' }}
          />
        ))}
      </div>
    </div>
  );
}
