import { useState } from 'react';
import { User, Mail, Lock, Phone, ChevronLeft, Sparkles, ArrowRight, X } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { useModalA11y } from '@/hooks/useModalA11y';
import type { AuthPage } from '@/types/navigation';

interface Props {
  onNavigate: (page: AuthPage) => void;
  onSuccess: (userData?: { name: string; email: string }) => void;
  onDemoLogin?: () => void;
}

export function RegisterPage({ onNavigate, onSuccess, onDemoLogin }: Props) {
  const { signUp } = useAuth();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<'name' | 'email' | 'password' | 'confirmPassword' | 'terms', string>>
  >({});
  const [infoNotice, setInfoNotice] = useState('');
  const [policyModal, setPolicyModal] = useState<'terms' | 'privacy' | null>(null);

  useModalA11y(Boolean(policyModal), () => setPolicyModal(null));

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
    if (key in fieldErrors) {
      setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    }
    setError('');
  };

  const validate = () => {
    const next: Partial<Record<'name' | 'email' | 'password' | 'confirmPassword' | 'terms', string>> = {};
    if (!form.name.trim()) next.name = 'Full name is required';
    if (!form.email.trim()) next.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Enter a valid email address';
    if (!form.password) next.password = 'Password is required';
    else if (form.password.length < 6) next.password = 'Password must be at least 6 characters';
    if (!form.confirmPassword) next.confirmPassword = 'Please confirm your password';
    else if (form.password !== form.confirmPassword) next.confirmPassword = 'Passwords do not match';
    if (!agreed) next.terms = 'Please agree to the Terms & Conditions and Privacy Policy';
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) {
      setError('');
      return;
    }
    setError('');
    setInfoNotice('');
    setLoading(true);
    const result = await signUp(form.email, form.password, form.name, form.phone);
    setLoading(false);
    if (result.error) {
      if (
        result.error.toLowerCase().includes('already registered') ||
        result.error.toLowerCase().includes('already exists')
      ) {
        setError('An account with this email already exists.');
      } else {
        setError(result.error);
      }
    } else if (result.needsEmailConfirmation) {
      setInfoNotice(
        `Confirmation email sent to ${form.email}. Please verify your email and then sign in to complete setup.`
      );
    } else {
      onSuccess({ name: form.name, email: form.email });
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#222222] flex flex-col justify-between pt-safe pb-safe relative">
      {/* Header */}
      <div className="relative z-10 max-w-4xl mx-auto w-full px-6 pt-6 pb-2 flex items-center justify-between">
        <button
          onClick={() => onNavigate('welcome')}
          className="p-2 -ml-2 rounded-full text-[#6A6A6A] hover:text-[#222222] hover:bg-[#F7F7F7] transition-colors inline-flex items-center gap-1 text-xs font-semibold"
        >
          <ChevronLeft size={18} />
          <span>Back</span>
        </button>
        <Logo size="md" />
      </div>

      <div className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 py-4 max-w-4xl mx-auto w-full">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 bg-white lg:border lg:border-[#EBEBEB] lg:rounded-2xl lg:shadow-[0_8px_28px_rgba(0,0,0,0.08)] overflow-hidden">
          <div className="hidden lg:block lg:col-span-5 relative bg-[#222222]">
            <img
              src="https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=900&auto=format&fit=crop&q=80"
              alt="Shared apartment"
              className="w-full h-full object-cover opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent p-6 flex flex-col justify-end text-white">
              <p className="text-lg font-bold leading-snug">
                Join the verified roommate community.
              </p>
              <p className="text-xs text-white/85 mt-1">
                Create your account to match by lifestyle, habits, and budget.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 p-2 sm:p-6 lg:p-8 flex flex-col gap-4 justify-center">
            <div className="text-center lg:text-left">
              <h1 className="text-2xl font-bold text-[#222222] tracking-tight">Create Account</h1>
              <p className="mt-1 text-[#6A6A6A] text-xs">Join the verified roommate community</p>
            </div>

            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                handleRegister();
              }}
              className="bg-white p-5 sm:p-0 rounded-2xl border border-[#EBEBEB] lg:border-0 flex flex-col gap-3.5"
            >
          <Input
            label="Full Name"
            placeholder="e.g. Rohan Verma"
            icon={<User size={16} />}
            value={form.name}
            error={fieldErrors.name}
            onChange={set('name')}
            autoComplete="name"
          />
          <Input
            label="Email Address"
            placeholder="e.g. rohan@example.com"
            type="email"
            icon={<Mail size={16} />}
            value={form.email}
            error={fieldErrors.email}
            onChange={set('email')}
            autoComplete="email"
          />
          <Input
            label="Phone Number (optional)"
            placeholder="+91 98765 43210"
            type="tel"
            icon={<Phone size={16} />}
            value={form.phone}
            onChange={set('phone')}
            autoComplete="tel"
          />
          <Input
            label="Password"
            placeholder="At least 6 characters"
            type="password"
            icon={<Lock size={16} />}
            value={form.password}
            error={fieldErrors.password}
            onChange={set('password')}
            autoComplete="new-password"
          />
          <Input
            label="Confirm Password"
            placeholder="Re-enter your password"
            type="password"
            icon={<Lock size={16} />}
            value={form.confirmPassword}
            error={fieldErrors.confirmPassword}
            onChange={set('confirmPassword')}
            autoComplete="new-password"
          />

          <div>
            <label htmlFor="register-terms" className="flex items-start gap-3 cursor-pointer select-none pt-1">
              <div className="relative mt-0.5 flex-shrink-0">
                <input
                  id="register-terms"
                  name="register-terms"
                  type="checkbox"
                  checked={agreed}
                  onChange={() => {
                    setAgreed((v) => !v);
                    setFieldErrors((prev) => ({ ...prev, terms: undefined }));
                  }}
                  className="sr-only"
                />
                <div
                  className={`w-4 h-4 rounded border flex items-center justify-center transition-colors
                    ${agreed ? 'bg-[#FF385C] border-[#FF385C]' : 'border-[#DDDDDD] bg-white'}`}
                >
                  {agreed && (
                    <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                      <path
                        d="M1 4l3 3 5-6"
                        stroke="white"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </div>
              </div>
              <p className="text-xs text-[#6A6A6A] leading-relaxed">
                I agree to the{' '}
                <button
                  type="button"
                  onClick={() => setPolicyModal('terms')}
                  className="text-[#008CFF] font-semibold hover:underline"
                >
                  Terms &amp; Conditions
                </button>{' '}
                and{' '}
                <button
                  type="button"
                  onClick={() => setPolicyModal('privacy')}
                  className="text-[#008CFF] font-semibold hover:underline"
                >
                  Privacy Policy
                </button>
              </p>
            </label>
            {fieldErrors.terms && (
              <p className="text-xs text-red-600 mt-1">{fieldErrors.terms}</p>
            )}
          </div>

          {infoNotice && (
            <div className="bg-[#EBF5FF] border border-[#008CFF]/30 rounded-xl p-3.5 text-xs text-[#222222] font-medium space-y-2">
              <p>{infoNotice}</p>
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="px-3 py-1.5 rounded-full bg-[#FF385C] text-white font-bold text-xs"
              >
                Go to Log In
              </button>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 space-y-2.5">
              <p className="text-xs text-red-700 font-medium">{error}</p>
              {error.includes('already exists') && (
                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate('login')}
                    className="flex-1 py-2 px-3 rounded-full bg-[#FF385C] hover:bg-[#E00B41] text-white text-xs font-bold transition shadow-xs text-center"
                  >
                    Log In to Existing Account
                  </button>
                  <button
                    type="button"
                    onClick={() => (onDemoLogin ? onDemoLogin() : onSuccess())}
                    className="flex-1 py-2 px-3 rounded-full bg-white border border-[#DDDDDD] hover:bg-[#F7F7F7] text-[#222222] text-xs font-semibold transition text-center"
                  >
                    Continue as Demo Profile
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#FF385C] to-[#E00B41] hover:brightness-105 text-white font-bold text-sm shadow-[0_8px_20px_rgba(255,56,92,0.3)] transition active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 mt-1"
          >
            <span>{loading ? 'Creating Account...' : 'Continue to Profile Setup'}</span>
            <ArrowRight size={16} />
          </button>

          {/* Instant Demo Mode explore button */}
          <button
            type="button"
            onClick={() => (onDemoLogin ? onDemoLogin() : onSuccess())}
            className="w-full py-2.5 rounded-full bg-[#F7F7F7] hover:bg-[#EBEBEB] border border-[#DDDDDD] text-xs text-[#222222] font-bold transition flex items-center justify-center gap-1.5"
          >
            <Sparkles size={14} className="text-[#FF385C]" />
            <span>Continue as Demo Profile</span>
          </button>
        </form>

        <p className="text-center lg:text-left text-xs text-[#6A6A6A]">
          Already have an account?{' '}
          <button
            onClick={() => onNavigate('login')}
            className="text-[#008CFF] font-bold hover:underline"
          >
            Log in
          </button>
        </p>
          </div>
        </div>
      </div>

      <div className="relative z-10 pb-6 text-center text-xs text-[#6A6A6A]">
        LivSync — Compatibility before commitment
      </div>

      {policyModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={policyModal === 'terms' ? 'LivSync Terms & Conditions' : 'LivSync Privacy Policy'}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#181614]/50 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-md bg-white rounded-[28px] p-5 shadow-2xl space-y-3 animate-fade-in">
            <div className="flex items-center justify-between border-b border-[#F1EFEA] pb-2.5">
              <h2 className="text-base font-extrabold text-[#181614]">
                {policyModal === 'terms' ? 'LivSync Terms & Conditions' : 'LivSync Privacy Policy'}
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setPolicyModal(null)}
                className="p-1.5 rounded-full text-[#8E8F8B] hover:bg-[#F5F4F2]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs text-[#646561] space-y-2 leading-relaxed max-h-72 overflow-y-auto">
              {policyModal === 'terms' ? (
                <>
                  <p>
                    LivSync connects seekers and hosts for shared accommodation based on lifestyle compatibility and declared housing preferences.
                  </p>
                  <p>
                    Users must provide accurate room pricing, honest identity details, and respectful communication. Spam, harassment, or fraudulent listings may be reported and moderated.
                  </p>
                  <p>
                    In-app tools such as the Roommate Agreement Builder and AI suggestions are planning aids only and do not constitute legal or financial advice.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    Your exact street address is kept private in protected storage and only approximate neighborhood zones are displayed on discovery maps.
                  </p>
                  <p>
                    Privacy toggles inside Trust &amp; Privacy let you hide exact age, occupation, and budget. Household expenses, chores, and checklists are accessible only to approved household members.
                  </p>
                  <p>
                    You can export your JSON data archive or permanently delete your account at any time from Profile → Trust, Verification &amp; Privacy.
                  </p>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setPolicyModal(null)}
              className="w-full py-2.5 rounded-xl bg-[#FAA75B] hover:bg-[#F2923E] text-white text-xs font-bold"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
