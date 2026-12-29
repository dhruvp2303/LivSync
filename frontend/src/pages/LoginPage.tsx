import { useState } from 'react';
import { UserCheck, Lock, ChevronLeft, Sparkles, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import type { AuthPage } from '@/types/navigation';

interface Props {
  onNavigate: (page: AuthPage) => void;
  onSuccess: () => void | Promise<string | void>;
  onDemoLogin?: () => void;
}

export function LoginPage({ onNavigate, onSuccess, onDemoLogin }: Props) {
  const { signIn, requestLoginOtp, verifyEmailOtpCode, sendPasswordReset } = useAuth();
  const [loginMode, setLoginMode] = useState<'password' | 'otp'>('password');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [otpEmail, setOtpEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ identifier?: string; password?: string }>({});
  const [resetMessage, setResetMessage] = useState('');

  const validate = () => {
    const next: { identifier?: string; password?: string } = {};
    if (!identifier.trim()) {
      next.identifier = 'Username, email, or phone number is required';
    }
    if (loginMode === 'password' && !password) next.password = 'Password is required';
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleLogin = async () => {
    if (!validate()) {
      setError('');
      return;
    }
    setError('');
    setResetMessage('');
    setLoading(true);

    if (loginMode === 'otp') {
      if (!otpSent) {
        const res = await requestLoginOtp(identifier.trim());
        setLoading(false);
        if (res.error) {
          setError(res.error);
          return;
        }
        setOtpEmail(res.email || '');
        setOtpSent(true);
        setResetMessage(
          `Login OTP / sign-in link sent to ${res.email || 'your registered email'}.`
        );
        return;
      }

      if (!/^[0-9]{6}$/.test(otpCode.trim())) {
        setLoading(false);
        setError('Enter the 6-digit OTP from your email, or click the sign-in link in your inbox.');
        return;
      }

      const verifyRes = await verifyEmailOtpCode(otpEmail, otpCode);
      if (verifyRes.error) {
        setLoading(false);
        setError(verifyRes.error);
        return;
      }
      const postErr = await onSuccess();
      setLoading(false);
      if (typeof postErr === 'string' && postErr) {
        setError(postErr);
      }
      return;
    }

    const result = await signIn(identifier.trim(), password);
    if (result.error) {
      setLoading(false);
      setError(
        result.error.toLowerCase().includes('invalid')
          ? 'Incorrect credentials. Please check your username/email/phone and password.'
          : result.error
      );
      return;
    }
    const postErr = await onSuccess();
    setLoading(false);
    if (typeof postErr === 'string' && postErr) {
      setError(postErr);
    }
  };

  const handleForgotPassword = async () => {
    if (!identifier.trim()) {
      setFieldErrors((prev) => ({
        ...prev,
        identifier: 'Enter your username, email, or phone number above first so we can send a reset link.',
      }));
      setError('');
      return;
    }
    setError('');
    setResetMessage('');
    setResetLoading(true);
    const res = await sendPasswordReset(identifier.trim());
    setResetLoading(false);
    if (res.error) {
      setError(res.error);
    } else {
      setResetMessage(
        `Password reset email sent to ${res.sentTo || 'your registered email'}. Check your inbox!`
      );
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

      {/* Split-screen card on desktop, clean mobile flow */}
      <div className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 py-6 max-w-4xl mx-auto w-full">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 bg-white lg:border lg:border-[#EBEBEB] lg:rounded-2xl lg:shadow-[0_8px_28px_rgba(0,0,0,0.08)] overflow-hidden">
          <div className="hidden lg:block lg:col-span-5 relative bg-[#222222]">
            <img
              src="https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=900&auto=format&fit=crop&q=80"
              alt="Shared living space"
              className="w-full h-full object-cover opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent p-6 flex flex-col justify-end text-white">
              <p className="text-lg font-bold leading-snug">
                Compatibility before commitment.
              </p>
              <p className="text-xs text-white/85 mt-1">
                Sign in to view matched rooms, roommates, and conversations.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 p-2 sm:p-6 lg:p-8 flex flex-col gap-5 justify-center">
            <div className="text-center lg:text-left">
              <h1 className="text-2xl font-bold text-[#222222] tracking-tight">Sign in to LivSync</h1>
              <p className="mt-1 text-[#6A6A6A] text-xs">
                Access your matched rooms, roommates, and chats
              </p>
            </div>

            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                handleLogin();
              }}
              className="bg-white p-5 sm:p-0 rounded-2xl border border-[#EBEBEB] lg:border-0 flex flex-col gap-4"
            >
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F5F4F2] border border-[#EBEBEB]">
                <button
                  type="button"
                  onClick={() => {
                    setLoginMode('password');
                    setError('');
                    setResetMessage('');
                  }}
                  className={`py-2 rounded-lg text-xs font-bold transition ${
                    loginMode === 'password'
                      ? 'bg-white text-[#222222] shadow-xs'
                      : 'text-[#6A6A6A] hover:text-[#222222]'
                  }`}
                >
                  Password
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginMode('otp');
                    setError('');
                    setResetMessage('');
                  }}
                  className={`py-2 rounded-lg text-xs font-bold transition ${
                    loginMode === 'otp'
                      ? 'bg-white text-[#222222] shadow-xs'
                      : 'text-[#6A6A6A] hover:text-[#222222]'
                  }`}
                >
                  One-Time OTP
                </button>
              </div>

              <Input
                label="Username, Email, or Phone Number"
                placeholder="e.g. rohan_verma, rohan@example.com, or +91 98765 43210"
                type="text"
                icon={<UserCheck size={16} />}
                value={identifier}
                error={fieldErrors.identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, identifier: undefined }));
                  setError('');
                  setOtpSent(false);
                }}
                autoComplete="username"
              />
              {loginMode === 'password' ? (
                <div>
                  <Input
                    label="Password"
                    placeholder="Enter your password"
                    type="password"
                    icon={<Lock size={16} />}
                    value={password}
                    error={fieldErrors.password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, password: undefined }));
                      setError('');
                    }}
                    autoComplete="current-password"
                  />
                  <div className="flex justify-end mt-1.5">
                    <button
                      type="button"
                      disabled={resetLoading}
                      onClick={handleForgotPassword}
                      className="text-xs text-[#008CFF] font-semibold hover:underline disabled:opacity-50"
                    >
                      {resetLoading ? 'Sending...' : 'Forgot Password?'}
                    </button>
                  </div>
                </div>
              ) : (
                otpSent && (
                  <div className="space-y-2">
                    <Input
                      label="6-Digit Email OTP"
                      placeholder="Enter 6-digit code"
                      type="text"
                      icon={<Lock size={16} />}
                      value={otpCode}
                      onChange={(e) => {
                        setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                        setError('');
                      }}
                    />
                    <div className="flex items-center justify-between text-[11px]">
                      <button
                        type="button"
                        onClick={async () => {
                          setError('');
                          const postErr = await onSuccess();
                          if (typeof postErr === 'string' && postErr) setError(postErr);
                        }}
                        className="text-[#008CFF] font-bold hover:underline"
                      >
                        I clicked the email sign-in link
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOtpSent(false);
                          setOtpCode('');
                        }}
                        className="text-[#6A6A6A] hover:text-[#222222]"
                      >
                        Resend OTP
                      </button>
                    </div>
                  </div>
                )
              )}

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-xs text-red-700 font-medium">
                  {error}
                </div>
              )}

              {resetMessage && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-xs text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{resetMessage}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#FF385C] to-[#E00B41] hover:brightness-105 text-white font-bold text-sm shadow-[0_8px_20px_rgba(255,56,92,0.3)] transition active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 mt-1"
              >
                <span>
                  {loading
                    ? 'Please wait...'
                    : loginMode === 'otp'
                    ? otpSent
                      ? 'Verify OTP & Log in'
                      : 'Send Login OTP'
                    : 'Log in'}
                </span>
                <ArrowRight size={16} />
              </button>

              <div className="flex items-center gap-3 my-1">
                <div className="h-px flex-1 bg-[#EBEBEB]" />
                <span className="text-[11px] text-[#6A6A6A] font-medium">Or continue with</span>
                <div className="h-px flex-1 bg-[#EBEBEB]" />
              </div>

              <button
                type="button"
                onClick={() => (onDemoLogin ? onDemoLogin() : onSuccess())}
                className="w-full py-3 rounded-full bg-[#F7F7F7] hover:bg-[#EBEBEB] border border-[#DDDDDD] text-xs text-[#222222] font-bold transition flex items-center justify-center gap-2"
              >
                <Sparkles size={15} className="text-[#FF385C]" />
                <span>Continue as Demo Profile</span>
              </button>
            </form>

            <p className="text-center lg:text-left text-xs text-[#6A6A6A]">
              Don&apos;t have an account?{' '}
              <button
                onClick={() => onNavigate('register')}
                className="text-[#008CFF] font-bold hover:underline"
              >
                Sign up
              </button>
            </p>
          </div>
        </div>
      </div>

      <div className="relative z-10 pb-6 text-center text-xs text-[#6A6A6A]">
        LivSync — Compatibility before commitment
      </div>
    </div>
  );
}
