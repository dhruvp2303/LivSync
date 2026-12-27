import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  actionIcon?: ReactNode;
  secondaryLabel?: string;
  onSecondary?: () => void;
  className?: string;
}

/**
 * Reusable centered empty or retry card used across discovery, saved, and inbox states.
 */
export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  actionIcon,
  secondaryLabel,
  onSecondary,
  className = '',
}: EmptyStateProps) {
  return (
    <div
      className={`text-center py-12 px-6 bg-white rounded-2xl shadow-[0_10px_30px_rgba(24,22,20,0.05)] space-y-3 ${className}`}
    >
      <div className="w-12 h-12 rounded-2xl bg-[#FFF1F3] text-[#E00B41] flex items-center justify-center mx-auto">
        {icon}
      </div>
      <div className="space-y-1">
        <h3 className="text-[#222222] font-bold text-base">{title}</h3>
        <p className="text-[#6A6A6A] text-xs max-w-sm mx-auto leading-relaxed">{description}</p>
      </div>
      {(actionLabel || secondaryLabel) && (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF385C] hover:bg-[#E00B41] text-white text-xs font-bold shadow-[0_10px_24px_rgba(250,167,91,0.32)] transition active:scale-95"
            >
              {actionIcon}
              <span>{actionLabel}</span>
            </button>
          )}
          {secondaryLabel && onSecondary && (
            <button
              type="button"
              onClick={onSecondary}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FFF1F3] hover:bg-[#FCEAD7] text-[#FF385C] text-xs font-bold transition"
            >
              {secondaryLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
