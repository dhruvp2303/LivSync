import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'sage'
  | 'sunset'
  | 'indigo';

export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-to-r from-[#FF385C] to-[#E00B41] hover:brightness-105 text-white shadow-[0_6px_18px_rgba(255,56,92,0.32)] border border-transparent',
  secondary:
    'bg-[#008CFF] hover:bg-[#065AF3] text-white shadow-[0_4px_14px_rgba(0,140,255,0.24)] border border-transparent',
  outline:
    'bg-white hover:bg-[#F7F7F7] text-[#222222] border border-[#DDDDDD] hover:border-[#222222]',
  ghost:
    'bg-transparent hover:bg-[#FFF1F3] text-[#222222] border border-transparent',
  sage:
    'bg-[#EBF5FF] hover:bg-[#DBEAFE] text-[#065AF3] border border-transparent',
  sunset:
    'bg-[#FB7185] hover:bg-[#F43F5E] text-white shadow-[0_4px_14px_rgba(251,113,133,0.28)] border border-transparent',
  indigo:
    'bg-[#6366F1] hover:bg-[#4F46E5] text-white shadow-[0_4px_14px_rgba(99,102,241,0.28)] border border-transparent',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-xs rounded-xl gap-1.5',
  md: 'h-11 px-5 text-sm rounded-xl gap-2',
  lg: 'h-12 px-6 text-sm rounded-2xl gap-2.5',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      leftIcon,
      rightIcon,
      fullWidth = false,
      disabled,
      className = '',
      children,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        className={`inline-flex items-center justify-center font-semibold transition-all duration-150 select-none active:scale-[0.98] disabled:opacity-55 disabled:pointer-events-none ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
        {...props}
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : leftIcon}
        <span>{children}</span>
        {!loading && rightIcon}
      </button>
    );
  }
);

Button.displayName = 'Button';
