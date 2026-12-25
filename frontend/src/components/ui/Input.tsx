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
          <label htmlFor={inputId} className="text-sm font-semibold text-[#181614]">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {icon && (
            <span className="absolute left-3.5 text-[#FAA75B] pointer-events-none">
              {icon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            name={name || inputId}
            type={inputType}
            className={`w-full rounded-xl border bg-white px-4 py-3 text-[#181614] placeholder:text-[#918978]/70 text-sm shadow-[0_6px_22px_rgba(24,22,20,0.04)]
              transition-all duration-150 outline-none
              ${icon ? 'pl-10' : ''}
              ${isPassword ? 'pr-11' : ''}
              ${error
                ? 'border-red-500 focus:ring-2 focus:ring-red-100'
                : 'border-[#F1EFEA] focus:border-[#FAA75B] focus:ring-2 focus:ring-[#FDF1E4]'
              }
              ${className}`}
            {...props}
          />
          {isPassword && (
            <button
              type="button"
              aria-label={showPass ? 'Hide password' : 'Show password'}
              className="absolute right-3.5 text-[#918978] hover:text-[#FAA75B] transition-colors"
              onClick={() => setShowPass((v) => !v)}
            >
              {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          )}
        </div>
        {error && <p className="text-xs text-red-600 mt-0.5">{error}</p>}
        {helperText && !error && (
          <p className="text-xs text-[#646561] mt-0.5">{helperText}</p>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';
