import type { ReactNode } from 'react';

export type BadgeVariant =
  | 'verified'
  | 'ai'
  | 'community'
  | 'city'
  | 'sage'
  | 'terracotta'
  | 'neutral'
  | 'dark';

interface BadgeProps {
  variant?: BadgeVariant;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

const VARIANT_STYLES: Record<BadgeVariant, string> = {
  verified: 'bg-[#ECFDF5] text-[#047857] border-[#10B981]/30',
  ai: 'bg-[#EEF2FF] text-[#4338CA] border-[#6366F1]/30',
  community: 'bg-[#FFF1F2] text-[#BE123C] border-[#FB7185]/35',
  city: 'bg-[#E0F2FE] text-[#0369A1] border-[#38BDF8]/40',
  sage: 'bg-[#EBF5FF] text-[#065AF3] border-[#008CFF]/25',
  terracotta: 'bg-[#FFF1F3] text-[#E00B41] border-[#FF385C]/30',
  neutral: 'bg-[#F8FAFC] text-[#3F3F3F] border-[#E2E8F0]',
  dark: 'bg-[#0F172A] text-white border-[#1E293B]',
};

export function Badge({
  variant = 'neutral',
  icon,
  children,
  className = '',
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border leading-none whitespace-nowrap ${VARIANT_STYLES[variant]} ${className}`}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}
