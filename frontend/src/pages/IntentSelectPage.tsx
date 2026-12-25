import { useState } from 'react';
import { Search, Home, ArrowLeft, ArrowRight, Check } from 'lucide-react';
import type { AuthPage } from '@/types/navigation';
import type { UserIntent } from '@/types';
import { Logo } from '@/components/ui/Logo';

interface Props {
  onNavigate: (page: AuthPage) => void;
  onSelectIntent: (intent: UserIntent) => void;
}

export function IntentSelectPage({ onNavigate, onSelectIntent }: Props) {
  const [selected, setSelected] = useState<UserIntent | null>(null);

  const handleContinue = () => {
    if (selected) {
      onSelectIntent(selected);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFB] flex flex-col justify-between text-[#181614] relative">
      <div className="pointer-events-none fixed top-0 inset-x-0 h-72 bg-gradient-to-b from-[#FCEAD7]/45 to-transparent z-0" />
      {/* Header */}
      <div className="relative z-10 px-6 pt-8 pb-4 max-w-xl mx-auto w-full">
        <div className="flex items-center justify-between mb-5">
          <button
            onClick={() => onNavigate('welcome')}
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
            <div className="w-8 h-1.5 rounded-full bg-[#EAE8E3]" />
            <div className="w-8 h-1.5 rounded-full bg-[#EAE8E3]" />
          </div>
          <span className="text-[#646561] text-xs font-semibold">Step 1 of 3 • Living Intent</span>
        </div>

        <h1 className="text-3xl font-black text-[#181614] tracking-tight leading-tight">
          What are you looking for?
        </h1>
        <p className="mt-1.5 text-[#646561] text-sm leading-relaxed">
          Select your goal so we can configure your feed with relevant roommate and room profiles.
        </p>
      </div>

      {/* Intent cards */}
      <div className="relative z-10 px-6 py-2 flex flex-col gap-3.5 max-w-xl mx-auto w-full">
        {/* Seeking Room */}
        <button
          onClick={() => setSelected('seeking-room')}
          className={`w-full text-left p-6 rounded-[24px] border-2 transition-all duration-200 ${
            selected === 'seeking-room'
              ? 'border-[#FAA75B] bg-[#FDF1E4]/65 shadow-[0_12px_30px_rgba(250,167,91,0.18)] ring-4 ring-[#FDF1E4]'
              : 'border-transparent bg-white hover:border-[#FAD8B5] shadow-[0_10px_28px_rgba(24,22,20,0.05)]'
          }`}
        >
          <div className="flex items-start gap-4">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors shrink-0 ${
              selected === 'seeking-room' ? 'bg-[#FAA75B] text-[#181614]' : 'bg-[#F5F4F2] text-[#646561]'
            }`}>
              <Search className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#181614]">I need a room</h3>
                <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${
                  selected === 'seeking-room' ? 'border-[#FAA75B] bg-[#FAA75B] text-[#181614]' : 'border-[#D6D3CB]'
                }`}>
                  {selected === 'seeking-room' && <Check className="w-3 h-3 stroke-[3]" />}
                </div>
              </div>
              <p className="text-[#646561] text-xs sm:text-sm mt-1 leading-relaxed">
                I am looking for a private or shared room with flatmates who match my schedule and lifestyle.
              </p>
              <div className="flex flex-wrap gap-1.5 mt-3">
                {['Find Verified Rooms', 'Lifestyle Matching', 'Join Cohorts'].map(tag => (
                  <span key={tag} className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#F5F4F2] text-[#181614]">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </button>

        {/* Has Place */}
        <button
          onClick={() => setSelected('has-place')}
          className={`w-full text-left p-6 rounded-[24px] border-2 transition-all duration-200 ${
            selected === 'has-place'
              ? 'border-[#FAA75B] bg-[#FDF1E4]/65 shadow-[0_12px_30px_rgba(250,167,91,0.18)] ring-4 ring-[#FDF1E4]'
              : 'border-transparent bg-white hover:border-[#FAD8B5] shadow-[0_10px_28px_rgba(24,22,20,0.05)]'
          }`}
        >
          <div className="flex items-start gap-4">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-colors shrink-0 ${
              selected === 'has-place' ? 'bg-[#FAA75B] text-[#181614]' : 'bg-[#F5F4F2] text-[#646561]'
            }`}>
              <Home className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#181614]">I have a place</h3>
                <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${
                  selected === 'has-place' ? 'border-[#FAA75B] bg-[#FAA75B] text-[#181614]' : 'border-[#D6D3CB]'
                }`}>
                  {selected === 'has-place' && <Check className="w-3 h-3 stroke-[3]" />}
                </div>
              </div>
              <p className="text-[#646561] text-xs sm:text-sm mt-1 leading-relaxed">
                I have an apartment or spare bedroom and want to find a compatible flatmate to move in.
              </p>
              <div className="flex flex-wrap gap-1.5 mt-3">
                {['List Vacant Room', 'Filter Applicants', 'Split Living Expenses'].map(tag => (
                  <span key={tag} className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#F5F4F2] text-[#181614]">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </button>
      </div>

      {/* CTA Bottom Bar */}
      <div className="relative z-10 px-6 py-6 max-w-xl mx-auto w-full">
        <button
          onClick={handleContinue}
          disabled={!selected}
          className="w-full py-3.5 px-6 rounded-2xl bg-[#FAA75B] hover:bg-[#F2923E] disabled:opacity-50 text-[#181614] font-bold text-sm shadow-[0_8px_20px_rgba(250,167,91,0.32)] transition-all flex items-center justify-center gap-2"
        >
          <span>Continue</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
