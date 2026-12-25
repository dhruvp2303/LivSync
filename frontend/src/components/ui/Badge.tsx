interface BadgeProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function CompatibilityBadge({ score, size = 'md', className = '' }: BadgeProps) {
  const color =
    score >= 80
      ? 'bg-[#22C55E] text-white'
      : score >= 60
      ? 'bg-[#F59E0B] text-white'
      : 'bg-[#EF4444] text-white';

  const sizes = {
    sm: 'text-xs px-2 py-0.5 rounded-full font-bold',
    md: 'text-sm px-3 py-1 rounded-full font-bold',
    lg: 'text-base px-4 py-1.5 rounded-full font-bold',
  };

  return (
    <span className={`inline-flex items-center gap-1 ${color} ${sizes[size]} ${className}`}>
      {score}% Match
    </span>
  );
}

interface TagProps {
  label: string;
  variant?: 'default' | 'blue' | 'purple' | 'green' | 'amber';
  className?: string;
}

export function Tag({ label, variant = 'default', className = '' }: TagProps) {
  const variants = {
    default: 'bg-[#F5F4F2] text-[#646561]',
    blue: 'bg-[#FDF1E4] text-[#DD6F2E]',
    purple: 'bg-[#363E47]/10 text-[#363E47]',
    green: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-[#FDF1E4] text-[#DD6F2E]',
  };

  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold
        ${variants[variant]} ${className}`}
    >
      {label}
    </span>
  );
}
