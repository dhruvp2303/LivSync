import { useState } from 'react';
import { ArrowRight, Send, ShieldCheck, Sparkles, X } from 'lucide-react';
import { LogoIcon } from '@/components/ui/Logo';
import type { UserProfile } from '@/types';
import type { Page } from '@/types/navigation';
import { answerAssistantQuery, type AssistantReply } from '@/utils/aiPhase6';
import { useModalA11y } from '@/hooks/useModalA11y';

interface Props {
  isOpen: boolean;
  currentUser: UserProfile;
  savedCount: number;
  pendingRequestsCount: number;
  householdsCount: number;
  onClose: () => void;
  onNavigatePage: (page: Page) => void;
}

interface Turn {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  reply?: AssistantReply;
}

const SUGGESTED_PROMPTS = [
  'How do I find private AC rooms under 10k?',
  'How do I compare saved roommates?',
  'Where can I split household expenses & chores?',
  'How do I check pending requests or icebreakers?',
];

export function AIAssistantModal({
  isOpen,
  currentUser,
  savedCount,
  pendingRequestsCount,
  householdsCount,
  onClose,
  onNavigatePage,
}: Props) {
  const [input, setInput] = useState('');
  const [turns, setTurns] = useState<Turn[]>([
    {
      id: 'init',
      sender: 'assistant',
      text: `Hi ${currentUser.displayName.split(' ')[0]}! I can help you navigate LivSync, refine room searches, prepare roommate discussion checklists, or jump to your Living Space.`,
      reply: answerAssistantQuery('', currentUser, {
        savedCount,
        pendingRequestsCount,
        householdsCount,
      }),
    },
  ]);

  useModalA11y(isOpen, onClose);
  if (!isOpen) return null;

  const askQuestion = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const reply = answerAssistantQuery(clean, currentUser, {
      savedCount,
      pendingRequestsCount,
      householdsCount,
    });
    setTurns((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text: clean },
      { id: `a-${Date.now() + 1}`, sender: 'assistant', text: reply.answer, reply },
    ]);
    setInput('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[95] bg-[#222222]/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
    >
      <div className="w-full max-w-md bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EBEBEB] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <LogoIcon size={36} />
            <div>
              <h2 className="text-sm font-extrabold text-[#222222]">LivSync AI Assistant</h2>
              <p className="text-[10px] text-[#6A6A6A] flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                <span>Scoped strictly to your own account context</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close AI Assistant"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#F7F7F7] text-[#222222] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F7F7F7]">
          {turns.map((t) => (
            <div
              key={t.id}
              className={`flex flex-col ${t.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-[20px] px-3.5 py-2.5 text-xs leading-relaxed ${
                  t.sender === 'user'
                    ? 'bg-[#363E47] text-white shadow-xs'
                    : 'bg-white text-[#222222] shadow-[0_6px_18px_rgba(24,22,20,0.04)] space-y-2'
                }`}
              >
                <p>{t.text}</p>
                {t.reply?.clarifyingQuestion && (
                  <p className="text-[11px] text-[#6A6A6A] italic">{t.reply.clarifyingQuestion}</p>
                )}
                {t.reply?.suggestedAction && (
                  <button
                    type="button"
                    onClick={() => {
                      onNavigatePage(t.reply!.suggestedAction!.targetPage);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFF1F3] hover:bg-[#FFD6DE]/60 text-[#FF385C] text-[11px] font-bold"
                  >
                    <span>{t.reply.suggestedAction.label}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
                {t.reply && t.reply.basedOnFacts.length > 0 && (
                  <p className="text-[10px] text-[#6A6A6A] border-t border-[#EBEBEB] pt-1.5">
                    Verified context: {t.reply.basedOnFacts.join(' • ')}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Starter Prompts */}
        <div className="px-3 py-2 bg-white border-t border-[#EBEBEB] flex flex-wrap gap-1.5">
          {SUGGESTED_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => askQuestion(p)}
              className="px-2.5 py-1 rounded-full bg-[#FFF1F3] hover:bg-[#FFD6DE]/60 text-[#C81E45] text-[10px] font-bold flex items-center gap-1 text-left"
            >
              <Sparkles className="w-2.5 h-2.5 text-[#E00B41] shrink-0" />
              <span>{p}</span>
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            askQuestion(input);
          }}
          className="p-3 bg-white border-t border-[#EBEBEB] flex items-center gap-2"
        >
          <input
            type="text"
            aria-label="Ask LivSync Assistant"
            placeholder="Ask LivSync Assistant..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1 px-3 py-2 rounded-xl bg-[#F7F7F7] border border-[#EBEBEB] text-xs outline-none focus:border-[#FF385C]"
          />
          <button
            type="submit"
            aria-label="Send message"
            disabled={!input.trim()}
            className="p-2.5 rounded-xl bg-[#FF385C] hover:bg-[#E00B41] disabled:opacity-40 text-[#222222]"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
