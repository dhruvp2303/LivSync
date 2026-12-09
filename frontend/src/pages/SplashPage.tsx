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
    <div className="min-h-screen bg-[#F4F7FA] flex flex-col items-center justify-center relative overflow-hidden select-none">
      {/* Brand Icon & Title */}
      <div
        className={`flex flex-col items-center gap-4 transition-all duration-700 ease-out ${
          phase >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
        }`}
      >
        <div className="shadow-[0_12px_32px_rgba(29,122,252,0.28)] rounded-[22px]">
          <LogoIcon size={76} />
        </div>

        <div className="text-center">
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            Liv<span className="text-[#1D7AFC]">Sync</span>
          </h1>
          <p
            className={`mt-1.5 text-slate-500 text-xs font-semibold tracking-wide uppercase transition-all duration-700 delay-200 ${
              phase >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
            }`}
          >
            Rooms • Roommates • Compatibility
          </p>
        </div>
      </div>

      {/* Subtle Loading Indicator */}
      <div
        className={`flex gap-1.5 mt-8 transition-all duration-500 delay-300 ${
          phase >= 1 ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-1.5 h-1.5 rounded-full bg-[#1D7AFC] animate-pulse"
            style={{ animationDelay: `${i * 0.15}s`, animationDuration: '1s' }}
          />
        ))}
      </div>
    </div>
  );
}
