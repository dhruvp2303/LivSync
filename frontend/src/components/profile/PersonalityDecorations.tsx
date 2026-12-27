import type { UserProfile } from '@/types';
import { getPersonalityTheme } from '@/utils/personalityTheme';

export function PersonalityBadge({
  owner,
  className = '',
}: {
  owner: Pick<UserProfile, 'interests' | 'pets'>;
  className?: string;
}) {
  const theme = getPersonalityTheme(owner);
  const Icon = theme.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${theme.accentBg} ${theme.accentText} ${theme.borderTint} ${className}`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span>{theme.label}</span>
    </span>
  );
}

/**
 * Subtle, tasteful corner motif for profile headers & cards.
 */
export function PersonalityCornerMotif({
  owner,
}: {
  owner: Pick<UserProfile, 'interests' | 'pets'>;
}) {
  const theme = getPersonalityTheme(owner);
  const Icon = theme.Icon;
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none w-16 h-16 rounded-2xl ${theme.accentBg} ${theme.accentText} opacity-65 flex items-center justify-center`}
    >
      <Icon className="w-8 h-8 stroke-[1.5]" />
    </div>
  );
}
