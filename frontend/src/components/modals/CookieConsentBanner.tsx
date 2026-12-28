import { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';

const CONSENT_KEY = 'livsync_cookie_consent_v1';

export interface CookieConsentState {
  essential: true;
  analyticsOptIn: boolean;
  decidedAt: string;
}

function loadConsent(): CookieConsentState | null {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    return raw ? (JSON.parse(raw) as CookieConsentState) : null;
  } catch {
    return null;
  }
}

interface CookieConsentBannerProps {
  onOpenLegal: (tab: 'cookies' | 'privacy') => void;
}

export function CookieConsentBanner({ onOpenLegal }: CookieConsentBannerProps) {
  const [consent, setConsent] = useState<CookieConsentState | null>(() => loadConsent());
  const [analyticsChecked, setAnalyticsChecked] = useState(false); // Never preselected

  if (consent) return null;

  const saveDecision = (analyticsOptIn: boolean) => {
    const next: CookieConsentState = {
      essential: true,
      analyticsOptIn,
      decidedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
    setConsent(next);
  };

  return (
    <aside
      aria-label="Cookie and storage consent"
      className="fixed bottom-20 md:bottom-4 left-3 right-3 md:left-auto md:right-6 md:max-w-md z-[110] bg-white rounded-2xl border border-[#EBEBEB] shadow-[0_14px_36px_rgba(15,23,42,0.16)] p-4 space-y-3 animate-fade-in"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#FF385C] shrink-0" />
          <h3 className="text-xs font-extrabold text-[#222222]">
            Privacy &amp; Storage Notice
          </h3>
        </div>
        <button
          type="button"
          aria-label="Accept essential storage only"
          onClick={() => saveDecision(false)}
          className="text-[#6A6A6A] hover:text-[#222222]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-[11px] text-[#3F3F3F] leading-relaxed">
        LivSync uses essential browser storage for authentication sessions, city selection, and Demo Mode. Optional usage analytics are off by default.{' '}
        <button
          type="button"
          onClick={() => onOpenLegal('cookies')}
          className="text-[#008CFF] font-semibold hover:underline"
        >
          Read Cookie Notice
        </button>
        .
      </p>

      <label className="flex items-center gap-2 text-[11px] text-[#222222] cursor-pointer select-none">
        <input
          type="checkbox"
          checked={analyticsChecked}
          onChange={(e) => setAnalyticsChecked(e.target.checked)}
          className="rounded border-[#DDDDDD] accent-[#FF385C]"
        />
        <span>Allow optional product performance &amp; usage analytics</span>
      </label>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          fullWidth
          onClick={() => saveDecision(false)}
        >
          Essential Only
        </Button>
        <Button
          variant="primary"
          size="sm"
          fullWidth
          onClick={() => saveDecision(analyticsChecked)}
        >
          Save Preferences
        </Button>
      </div>
    </aside>
  );
}
