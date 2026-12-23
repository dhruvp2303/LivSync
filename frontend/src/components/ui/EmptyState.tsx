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
      className={`text-center py-12 px-6 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-3 ${className}`}
    >
      <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 text-[#1D7AFC] flex items-center justify-center mx-auto">
        {icon}
      </div>
      <div className="space-y-1">
        <h3 className="text-slate-900 font-bold text-base">{title}</h3>
        <p className="text-slate-500 text-xs max-w-sm mx-auto leading-relaxed">{description}</p>
      </div>
      {(actionLabel || secondaryLabel) && (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1D7AFC] hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition active:scale-95"
            >
              {actionIcon}
              <span>{actionLabel}</span>
            </button>
          )}
          {secondaryLabel && onSecondary && (
            <button
              type="button"
              onClick={onSecondary}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition"
            >
              {secondaryLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
