import { type InputHTMLAttributes, type ReactNode, forwardRef, useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: ReactNode;
  helperText?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, icon, helperText, type = 'text', className = '', id, name, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const [showPass, setShowPass] = useState(false);
    const isPassword = type === 'password';
    const inputType = isPassword ? (showPass ? 'text' : 'password') : type;

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="text-sm font-semibold text-[#222222]">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {icon && (
            <span className="absolute left-3.5 text-[#FF385C] pointer-events-none">
              {icon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            name={name || inputId}
            type={inputType}
            className={`w-full rounded-xl border bg-white px-4 py-3 text-[#222222] placeholder:text-[#6A6A6A]/75 text-sm shadow-[0_2px_10px_rgba(15,23,42,0.03)]
              transition-all duration-150 outline-none
              ${icon ? 'pl-10' : ''}
              ${isPassword ? 'pr-11' : ''}
              ${error
                ? 'border-red-500 focus:ring-2 focus:ring-red-100'
                : 'border-[#DDDDDD] focus:border-[#FF385C] focus:ring-2 focus:ring-[#FFF1F3]'
              }
              ${className}`}
            {...props}
          />
          {isPassword && (
            <button
              type="button"
              aria-label={showPass ? 'Hide password' : 'Show password'}
              className="absolute right-3.5 text-[#6A6A6A] hover:text-[#FF385C] transition-colors"
              onClick={() => setShowPass((v) => !v)}
            >
              {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          )}
        </div>
        {error && <p className="text-xs text-red-600 mt-0.5">{error}</p>}
        {helperText && !error && (
          <p className="text-xs text-[#6A6A6A] mt-0.5">{helperText}</p>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';
