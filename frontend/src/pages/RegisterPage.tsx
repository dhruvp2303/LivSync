import { useEffect, useState } from 'react';
import {
  User,
  Mail,
  Lock,
  Phone,
  ChevronLeft,
  Sparkles,
  ArrowRight,
  X,
  CheckCircle2,
  ShieldCheck,
  AtSign,
  RefreshCw,
} from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { useModalA11y } from '@/hooks/useModalA11y';
import { supabase } from '@/lib/supabase';
import type { AuthPage } from '@/types/navigation';

interface Props {
  onNavigate: (page: AuthPage) => void;
  onSuccess: (userData?: { name: string; email: string }) => void;
  onDemoLogin?: () => void;
}

type RegisterStep = 'details' | 'otp' | 'credentials';

const COUNTRY_CODES = [
  { code: '+91', label: 'India (+91)' },
  { code: '+1', label: 'United States / Canada (+1)' },
  { code: '+44', label: 'United Kingdom (+44)' },
  { code: '+971', label: 'UAE (+971)' },
  { code: '+65', label: 'Singapore (+65)' },
  { code: '+61', label: 'Australia (+61)' },
  { code: '+49', label: 'Germany (+49)' },
] as const;

function normalizePhone(raw: string, countryCode = '+91'): string {
  const cleaned = raw.trim().replace(/[\s\-()]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('+')) return cleaned;
  const ccDigits = countryCode.replace('+', '');
  const digits = cleaned.replace(/^0+/, '');
  if (digits.startsWith(ccDigits) && digits.length > 10) {
    return `+${digits}`;
  }
  return `${countryCode}${digits}`;
}

export function RegisterPage({ onNavigate, onSuccess, onDemoLogin }: Props) {
  const {
    user,
    profile,
    requestSignupOtps,
    verifyEmailOtpCode,
    requestPhoneOtpCode,
    verifyPhoneOtpCode,
    completeAccountSetup,
  } = useAuth();

  const [step, setStep] = useState<RegisterStep>('details');
  const [countryCode, setCountryCode] = useState<string>('+91');
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    username: '',
    password: '',
    confirmPassword: '',
  });
  const [agreed, setAgreed] = useState(false);

  // OTP state
  const [emailOtp, setEmailOtp] = useState('');
  const [phoneOtp, setPhoneOtp] = useState('');
  const [emailVerified, setEmailVerified] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [testPhoneOtp, setTestPhoneOtp] = useState('');
  const [emailOtpLoading, setEmailOtpLoading] = useState(false);
  const [phoneOtpLoading, setPhoneOtpLoading] = useState(false);

  // Username availability state
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const [usernameMessage, setUsernameMessage] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoNotice, setInfoNotice] = useState('');
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<'name' | 'email' | 'phone' | 'username' | 'password' | 'confirmPassword' | 'terms', string>>
  >({});
  const [policyModal, setPolicyModal] = useState<'terms' | 'privacy' | null>(null);

  useModalA11y(Boolean(policyModal), () => setPolicyModal(null));

  // Resume flow automatically if the user clicked the email verification link and came back authenticated
  useEffect(() => {
    if (!user) return;
    if (profile && profile.auth_setup_complete) return;

    const metaName =
      (user.user_metadata?.full_name as string | undefined) ||
      (user.user_metadata?.display_name as string | undefined) ||
      profile?.full_name ||
      profile?.display_name ||
      '';
    const metaPhone =
      (user.user_metadata?.phone as string | undefined) ||
      profile?.phone ||
      '';

    setForm((prev) => ({
      ...prev,
      name: prev.name || metaName,
      email: prev.email || user.email || '',
      phone: prev.phone || metaPhone,
    }));

    if (user.email) {
      setEmailVerified(true);
    }
    if (profile?.phone_verified) {
      setPhoneVerified(true);
    }

    if (step === 'details' && user.email) {
      if (profile?.phone_verified) {
        setStep('credentials');
      } else {
        setStep('otp');
        if (metaPhone && !testPhoneOtp) {
          requestPhoneOtpCode(normalizePhone(metaPhone, countryCode)).then((res) => {
            if (res.testPhoneOtp) setTestPhoneOtp(res.testPhoneOtp);
          });
        }
      }
    }
  }, [user, profile]);

  // Debounced live username availability check on step 3
  useEffect(() => {
    if (step !== 'credentials') return;
    const raw = form.username.trim().toLowerCase();
    if (!raw) {
      setUsernameStatus('idle');
      setUsernameMessage('');
      return;
    }
    if (!/^[a-z0-9_]{3,24}$/.test(raw)) {
      setUsernameStatus('invalid');
      setUsernameMessage('Use 3-24 characters: lowercase letters, numbers, or underscores.');
      return;
    }

    setUsernameStatus('checking');
    const timer = setTimeout(async () => {
      const { data, error: rpcErr } = await supabase.rpc('check_username_available', {
        p_username: raw,
      });
      if (rpcErr) {
        setUsernameStatus('idle');
        setUsernameMessage('');
        return;
      }
      const res = data as { valid?: boolean; available?: boolean; reason?: string } | null;
      if (res?.valid && res?.available) {
        setUsernameStatus('available');
        setUsernameMessage('Username is available!');
      } else {
        setUsernameStatus(res?.valid === false ? 'invalid' : 'taken');
        setUsernameMessage(res?.reason || 'This username is already taken.');
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [form.username, step]);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
    if (key in fieldErrors) {
      setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    }
    setError('');
  };

  const validateDetails = () => {
    const next: typeof fieldErrors = {};
    if (!form.name.trim()) next.name = 'Full name is required';
    if (!form.email.trim()) next.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Enter a valid email address';
    }
    const normPhone = normalizePhone(form.phone, countryCode);
    if (!form.phone.trim()) next.phone = 'Phone number is required';
    else if (!/^\+[1-9][0-9]{7,14}$/.test(normPhone)) {
      next.phone = 'Enter a valid mobile number (e.g. 98765 43210)';
    }
    if (!agreed) next.terms = 'Please agree to the Terms & Conditions and Privacy Policy';
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSendOtps = async () => {
    if (!validateDetails()) {
      setError('');
      return;
    }
    const normPhone = normalizePhone(form.phone, countryCode);
    setError('');
    setInfoNotice('');
    setLoading(true);
    const res = await requestSignupOtps({
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: normPhone,
    });
    setLoading(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    if (res.testPhoneOtp) {
      setTestPhoneOtp(res.testPhoneOtp);
    }
    setInfoNotice(`Verification sent to ${form.email.trim()} and ${normPhone}.`);
    setStep('otp');
  };

  const handleVerifyEmailCode = async () => {
    if (!emailOtp.trim() || !/^[0-9]{6}$/.test(emailOtp.trim())) {
      setError('Enter the 6-digit code from your email, or click the verification link in your inbox.');
      return;
    }
    setError('');
    setEmailOtpLoading(true);
    const res = await verifyEmailOtpCode(form.email, emailOtp);
    setEmailOtpLoading(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setEmailVerified(true);
    setInfoNotice('Email verified successfully!');
  };

  const handleCheckEmailSession = async () => {
    setError('');
    setEmailOtpLoading(true);
    const { data } = await supabase.auth.getUser();
    setEmailOtpLoading(false);
    if (data?.user?.email?.toLowerCase() === form.email.trim().toLowerCase()) {
      setEmailVerified(true);
      setInfoNotice('Email verified successfully!');
    } else {
      setError('Email not verified yet. Please click the sign-in link in your inbox or enter the 6-digit code.');
    }
  };

  const handleResendEmail = async () => {
    setError('');
    setEmailOtpLoading(true);
    const { error: resendErr } = await supabase.auth.signInWithOtp({
      email: form.email.trim().toLowerCase(),
      options: {
        shouldCreateUser: true,
        emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
        data: {
          full_name: form.name.trim(),
          display_name: form.name.trim(),
          phone: normalizePhone(form.phone, countryCode),
        },
      },
    });
    setEmailOtpLoading(false);
    if (resendErr) setError(resendErr.message);
    else setInfoNotice(`Verification email resent to ${form.email.trim()}.`);
  };

  const handleVerifyPhoneCode = async () => {
    const normPhone = normalizePhone(form.phone, countryCode);
    if (!/^[0-9]{6}$/.test(phoneOtp.trim())) {
      setError('Enter the 6-digit Phone OTP.');
      return;
    }
    setError('');
    setPhoneOtpLoading(true);
    const res = await verifyPhoneOtpCode(normPhone, phoneOtp);
    setPhoneOtpLoading(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setPhoneVerified(true);
    setInfoNotice('Phone number verified successfully!');
  };

  const handleResendPhoneOtp = async () => {
    setError('');
    setPhoneOtpLoading(true);
    const res = await requestPhoneOtpCode(normalizePhone(form.phone, countryCode));
    setPhoneOtpLoading(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    if (res.testPhoneOtp) setTestPhoneOtp(res.testPhoneOtp);
    setInfoNotice(`New Phone OTP sent to ${normalizePhone(form.phone, countryCode)}.`);
  };

  const handleCompleteCredentials = async () => {
    const next: typeof fieldErrors = {};
    const cleanUser = form.username.trim().toLowerCase();
    if (!cleanUser) next.username = 'Username is required';
    else if (!/^[a-z0-9_]{3,24}$/.test(cleanUser)) {
      next.username = '3-24 characters using letters, numbers, or underscores only';
    } else if (usernameStatus === 'taken') {
      next.username = 'This username is already taken';
    }
    if (!form.password) next.password = 'Password is required';
    else if (form.password.length < 6) next.password = 'Password must be at least 6 characters';
    if (!form.confirmPassword) next.confirmPassword = 'Please confirm your password';
    else if (form.password !== form.confirmPassword) next.confirmPassword = 'Passwords do not match';

    setFieldErrors(next);
    if (Object.keys(next).length > 0) return;

    setError('');
    setLoading(true);
    const res = await completeAccountSetup({
      username: cleanUser,
      password: form.password,
      fullName: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: normalizePhone(form.phone, countryCode),
      phoneVerified,
    });
    setLoading(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    onSuccess({ name: form.name.trim(), email: form.email.trim().toLowerCase() });
  };

  const stepIndex = step === 'details' ? 1 : step === 'otp' ? 2 : 3;

  return (
    <div className="min-h-screen bg-white text-[#222222] flex flex-col justify-between pt-safe pb-safe relative">
      {/* Header */}
      <div className="relative z-10 max-w-4xl mx-auto w-full px-6 pt-6 pb-2 flex items-center justify-between">
        <button
          onClick={() => {
            if (step === 'otp') setStep('details');
            else if (step === 'credentials') setStep('otp');
            else onNavigate('welcome');
          }}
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
                Verified identity, safer calls &amp; matches.
              </p>
              <p className="text-xs text-white/85 mt-1">
                Verify your email and phone number, then choose your unique username and password.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 p-2 sm:p-6 lg:p-8 flex flex-col gap-4 justify-center">
            <div className="text-center lg:text-left">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#FF385C] bg-[#FFF0F3] px-2.5 py-1 rounded-full mb-2">
                <ShieldCheck size={13} />
                <span>Step {stepIndex} of 3</span>
              </div>
              <h1 className="text-2xl font-bold text-[#222222] tracking-tight">
                {step === 'details' && 'Create Account'}
                {step === 'otp' && 'Verify Email & Phone'}
                {step === 'credentials' && 'Set Username & Password'}
              </h1>
              <p className="mt-1 text-[#6A6A6A] text-xs">
                {step === 'details' && 'Enter your name, email, and phone number to get started'}
                {step === 'otp' && 'Verify any one OTP (Phone/Call or Email) to continue'}
                {step === 'credentials' && 'Pick a unique username and create a strong password'}
              </p>
            </div>

            {/* Step 1: Name, Email, Phone */}
            {step === 'details' && (
              <form
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendOtps();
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
                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1.5">
                    Mobile Number
                  </label>
                  <div className="flex gap-2">
                    <select
                      aria-label="Country code"
                      value={countryCode}
                      onChange={(e) => {
                        setCountryCode(e.target.value);
                        setFieldErrors((prev) => ({ ...prev, phone: undefined }));
                        setError('');
                      }}
                      className="px-3 py-2.5 rounded-xl border border-[#DDDDDD] bg-[#FAFAFA] text-xs font-semibold text-[#222222] outline-none focus:border-[#222222] shrink-0"
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.label} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <div className="relative flex-1">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8E8F8B] pointer-events-none">
                        <Phone size={16} />
                      </span>
                      <input
                        type="tel"
                        placeholder="98765 43210"
                        value={form.phone}
                        onChange={(e) => {
                          setForm((prev) => ({ ...prev, phone: e.target.value }));
                          setFieldErrors((prev) => ({ ...prev, phone: undefined }));
                          setError('');
                        }}
                        autoComplete="tel-national"
                        className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm text-[#222222] bg-white outline-none transition-colors ${
                          fieldErrors.phone
                            ? 'border-red-400 focus:border-red-500'
                            : 'border-[#DDDDDD] focus:border-[#222222]'
                        }`}
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-[#6A6A6A] mt-1">
                    Full number:{' '}
                    <span className="font-mono font-semibold">
                      {normalizePhone(form.phone || '9876543210', countryCode)}
                    </span>
                  </p>
                  {fieldErrors.phone && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.phone}</p>
                  )}
                </div>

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

                {error && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 space-y-2.5">
                    <p className="text-xs text-red-700 font-medium">{error}</p>
                    {error.includes('already exists') && (
                      <button
                        type="button"
                        onClick={() => onNavigate('login')}
                        className="w-full py-2 px-3 rounded-full bg-[#FF385C] hover:bg-[#E00B41] text-white text-xs font-bold transition text-center"
                      >
                        Log In to Existing Account
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#FF385C] to-[#E00B41] hover:brightness-105 text-white font-bold text-sm shadow-[0_8px_20px_rgba(255,56,92,0.3)] transition active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 mt-1"
                >
                  <span>{loading ? 'Sending Verification OTPs...' : 'Send Verification OTPs'}</span>
                  <ArrowRight size={16} />
                </button>

                <button
                  type="button"
                  onClick={() => (onDemoLogin ? onDemoLogin() : onSuccess())}
                  className="w-full py-2.5 rounded-full bg-[#F7F7F7] hover:bg-[#EBEBEB] border border-[#DDDDDD] text-xs text-[#222222] font-bold transition flex items-center justify-center gap-1.5"
                >
                  <Sparkles size={14} className="text-[#FF385C]" />
                  <span>Continue as Demo Profile</span>
                </button>
              </form>
            )}

            {/* Step 2: Dual OTP Verification */}
            {step === 'otp' && (
              <div className="bg-white p-5 sm:p-0 rounded-2xl border border-[#EBEBEB] lg:border-0 flex flex-col gap-4">
                {infoNotice && (
                  <div className="bg-[#EBF5FF] border border-[#008CFF]/30 rounded-xl px-3.5 py-2.5 text-xs text-[#1E3A5F] font-medium">
                    {infoNotice}
                  </div>
                )}

                {/* Email Verification Card */}
                <div className="rounded-2xl border border-[#EBEBEB] p-4 space-y-3 bg-[#FAFAFA]">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Mail size={16} className="text-[#FF385C]" />
                      <div>
                        <p className="text-xs font-bold text-[#222222]">Email Verification</p>
                        <p className="text-[11px] text-[#6A6A6A]">{form.email}</p>
                      </div>
                    </div>
                    {emailVerified ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                        <CheckCircle2 size={12} /> Verified
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-full">
                        Pending
                      </span>
                    )}
                  </div>

                  {!emailVerified && (
                    <>
                      <p className="text-[11px] text-[#6A6A6A] leading-relaxed">
                        Open the verification email sent to <strong>{form.email}</strong> and click the sign-in link (or enter the 6-digit code if shown).
                      </p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="6-digit email OTP"
                          value={emailOtp}
                          onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          className="flex-1 px-3 py-2 rounded-xl border border-[#DDDDDD] bg-white text-xs font-mono tracking-widest outline-none focus:border-[#FF385C]"
                        />
                        <button
                          type="button"
                          disabled={emailOtpLoading}
                          onClick={handleVerifyEmailCode}
                          className="px-3.5 py-2 rounded-xl bg-[#222222] text-white text-xs font-bold hover:bg-black disabled:opacity-50"
                        >
                          Verify
                        </button>
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <button
                          type="button"
                          disabled={emailOtpLoading}
                          onClick={handleCheckEmailSession}
                          className="text-[11px] font-bold text-[#008CFF] hover:underline inline-flex items-center gap-1"
                        >
                          <RefreshCw size={12} /> I clicked the email link
                        </button>
                        <button
                          type="button"
                          disabled={emailOtpLoading}
                          onClick={handleResendEmail}
                          className="text-[11px] font-semibold text-[#6A6A6A] hover:text-[#222222]"
                        >
                          Resend Email
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {/* Phone OTP Card */}
                <div className="rounded-2xl border border-[#EBEBEB] p-4 space-y-3 bg-[#FAFAFA]">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Phone size={16} className="text-[#FF385C]" />
                      <div>
                        <p className="text-xs font-bold text-[#222222]">Phone OTP Verification</p>
                        <p className="text-[11px] text-[#6A6A6A]">{normalizePhone(form.phone, countryCode)}</p>
                      </div>
                    </div>
                    {phoneVerified ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                        <CheckCircle2 size={12} /> Verified
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-full">
                        Pending
                      </span>
                    )}
                  </div>

                  {!phoneVerified && (
                    <>
                      {testPhoneOtp && (
                        <div className="bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-[11px] text-amber-900">
                          <strong>SMS Test Mode:</strong> Your 6-digit Phone OTP is{' '}
                          <span className="font-mono font-bold tracking-wider">{testPhoneOtp}</span>
                        </div>
                      )}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="6-digit phone OTP"
                          value={phoneOtp}
                          onChange={(e) => setPhoneOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          className="flex-1 px-3 py-2 rounded-xl border border-[#DDDDDD] bg-white text-xs font-mono tracking-widest outline-none focus:border-[#FF385C]"
                        />
                        <button
                          type="button"
                          disabled={phoneOtpLoading}
                          onClick={handleVerifyPhoneCode}
                          className="px-3.5 py-2 rounded-xl bg-[#222222] text-white text-xs font-bold hover:bg-black disabled:opacity-50"
                        >
                          Verify
                        </button>
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={phoneOtpLoading}
                          onClick={handleResendPhoneOtp}
                          className="text-[11px] font-semibold text-[#6A6A6A] hover:text-[#222222]"
                        >
                          Resend Phone OTP
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {error && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-700 font-medium">
                    {error}
                  </div>
                )}

                <button
                  type="button"
                  disabled={!emailVerified && !phoneVerified}
                  onClick={() => {
                    setError('');
                    setStep('credentials');
                  }}
                  className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#FF385C] to-[#E00B41] hover:brightness-105 text-white font-bold text-sm shadow-[0_8px_20px_rgba(255,56,92,0.3)] transition active:scale-[0.98] disabled:opacity-40 flex items-center justify-center gap-2"
                >
                  <span>Continue to Username &amp; Password</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            )}

            {/* Step 3: Username & Password */}
            {step === 'credentials' && (
              <form
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  handleCompleteCredentials();
                }}
                className="bg-white p-5 sm:p-0 rounded-2xl border border-[#EBEBEB] lg:border-0 flex flex-col gap-3.5"
              >
                <div>
                  <Input
                    label="Choose a Username"
                    placeholder="e.g. rohan_verma"
                    icon={<AtSign size={16} />}
                    value={form.username}
                    error={fieldErrors.username}
                    onChange={(e) => {
                      const clean = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '');
                      setForm((prev) => ({ ...prev, username: clean }));
                      setFieldErrors((prev) => ({ ...prev, username: undefined }));
                      setError('');
                    }}
                    autoComplete="username"
                  />
                  {usernameMessage && !fieldErrors.username && (
                    <p
                      className={`text-[11px] mt-1 font-medium ${
                        usernameStatus === 'available'
                          ? 'text-emerald-600'
                          : usernameStatus === 'checking'
                          ? 'text-[#6A6A6A]'
                          : 'text-red-600'
                      }`}
                    >
                      {usernameStatus === 'checking' ? 'Checking availability...' : usernameMessage}
                    </p>
                  )}
                </div>

                <Input
                  label="Create Password"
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

                {error && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-700 font-medium">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || usernameStatus === 'taken' || usernameStatus === 'invalid'}
                  className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#FF385C] to-[#E00B41] hover:brightness-105 text-white font-bold text-sm shadow-[0_8px_20px_rgba(255,56,92,0.3)] transition active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 mt-1"
                >
                  <span>{loading ? 'Saving Credentials...' : 'Continue to Profile Setup'}</span>
                  <ArrowRight size={16} />
                </button>
              </form>
            )}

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
