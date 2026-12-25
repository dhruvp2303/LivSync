import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  children: ReactNode;
  fullWidth?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  children,
  disabled,
  className = '',
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center font-semibold rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed select-none';

  const variants = {
    primary:
      'bg-[#FAA75B] text-[#181614] hover:bg-[#F2923E] focus:ring-[#FAA75B]/50 shadow-[0_10px_24px_rgba(250,167,91,0.32)] active:scale-[0.98]',
    secondary:
      'bg-[#363E47] text-white hover:bg-[#282E35] focus:ring-[#363E47]/40 shadow-[0_8px_20px_rgba(54,62,71,0.24)] active:scale-[0.98]',
    ghost: 'bg-transparent text-[#646561] hover:bg-[#F5F4F2] focus:ring-[#E4E3E1]',
    danger: 'bg-[#EF4444] text-white hover:bg-red-600 focus:ring-red-400 active:scale-[0.98]',
  };

  const sizes = {
    sm: 'px-4 py-2 text-sm gap-1.5',
    md: 'px-6 py-3 text-base gap-2',
    lg: 'px-8 py-4 text-lg gap-2',
  };

  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={`${base} ${variants[variant]} ${sizes[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
    >
      {loading ? (
        <>
          <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
          Loading…
        </>
      ) : (
        children
      )}
    </button>
  );
}
