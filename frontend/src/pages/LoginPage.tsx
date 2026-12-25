import { useState } from 'react';
import { Mail, Lock, ChevronLeft, Sparkles, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { AuthPage } from '@/types/navigation';

interface Props {
  onNavigate: (page: AuthPage) => void;
  onSuccess: () => void | Promise<string | void>;
  onDemoLogin?: () => void;
}

export function LoginPage({ onNavigate, onSuccess, onDemoLogin }: Props) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [resetMessage, setResetMessage] = useState('');

  const validate = () => {
    const next: { email?: string; password?: string } = {};
    if (!email.trim()) next.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email address';
    if (!password) next.password = 'Password is required';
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
    const result = await signIn(email.trim(), password);
    if (result.error) {
      setLoading(false);
      setError(
        result.error.includes('Invalid')
          ? 'Incorrect email or password. Please try again.'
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
    if (!email.trim()) {
      setFieldErrors((prev) => ({
        ...prev,
        email: 'Enter your email address above first so we can send a reset link.',
      }));
      setError('');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFieldErrors((prev) => ({
        ...prev,
        email: 'Enter a valid email address first.',
      }));
      setError('');
      return;
    }
    setError('');
    setResetLoading(true);
    try {
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
      });
      if (resetErr) {
        const msg = resetErr.message?.toLowerCase() || '';
        setError(
          msg.includes('failed to fetch') || msg.includes('network')
            ? 'Unable to reach Supabase authentication server right now. Check your internet connection or use Demo Mode to preview the app.'
            : resetErr.message
        );
      } else {
        setResetMessage(`Password reset instructions sent to ${email.trim()}.`);
      }
    } catch {
      setError('Unable to send reset instructions right now. Please check your connection and try again.');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFB] text-[#181614] flex flex-col justify-between relative">
      <div className="pointer-events-none fixed top-0 inset-x-0 h-72 bg-gradient-to-b from-[#FCEAD7]/45 to-transparent z-0" />
      {/* Header */}
      <div className="relative z-10 max-w-md mx-auto w-full px-6 pt-7 pb-2 flex items-center justify-between">
        <button
          onClick={() => onNavigate('welcome')}
          className="p-2 -ml-2 rounded-xl text-[#646561] hover:text-[#181614] hover:bg-white transition-colors inline-flex items-center gap-1 text-xs font-semibold"
        >
          <ChevronLeft size={18} />
          <span>Back</span>
        </button>
        <Logo size="md" />
      </div>

      <div className="relative z-10 flex-1 flex flex-col px-6 pt-3 pb-10 gap-5 max-w-md mx-auto w-full justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-extrabold text-[#181614] tracking-tight">Sign in to LivSync</h1>
          <p className="mt-1 text-[#646561] text-xs">
            Access your matched rooms, roommates, and chats
          </p>
        </div>

        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            handleLogin();
          }}
          className="bg-white p-6 rounded-[26px] shadow-[0_12px_32px_rgba(24,22,20,0.06)] flex flex-col gap-4"
        >
          <Input
            label="Email Address"
            placeholder="e.g. rohan@example.com"
            type="email"
            icon={<Mail size={16} />}
            value={email}
            error={fieldErrors.email}
            onChange={(e) => {
              setEmail(e.target.value);
              setFieldErrors((prev) => ({ ...prev, email: undefined }));
              setError('');
            }}
            autoComplete="email"
          />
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
                className="text-xs text-[#DD6F2E] font-semibold hover:underline disabled:opacity-50"
              >
                {resetLoading ? 'Sending...' : 'Forgot Password?'}
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 rounded-xl px-4 py-3 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          {resetMessage && (
            <div className="bg-emerald-50 rounded-xl px-4 py-3 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{resetMessage}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-[#FAA75B] hover:bg-[#F2923E] text-[#181614] font-bold text-sm shadow-[0_8px_20px_rgba(250,167,91,0.32)] transition active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 mt-1"
          >
            <span>{loading ? 'Signing in...' : 'Log in'}</span>
            <ArrowRight size={16} />
          </button>

          <div className="flex items-center gap-3 my-1">
            <div className="h-px flex-1 bg-[#F1EFEA]" />
            <span className="text-[11px] text-[#8E8F8B] font-medium">Or continue with</span>
            <div className="h-px flex-1 bg-[#F1EFEA]" />
          </div>

          {/* Instant demo explore button */}
          <button
            type="button"
            onClick={() => (onDemoLogin ? onDemoLogin() : onSuccess())}
            className="w-full py-3 rounded-2xl bg-[#FDF1E4] hover:bg-[#FAD8B5]/60 text-xs text-[#9A471A] font-bold transition flex items-center justify-center gap-2"
          >
            <Sparkles size={15} className="text-[#F2923E]" />
            <span>Continue as Demo Profile</span>
          </button>
        </form>

        <p className="text-center text-xs text-[#646561]">
          Don&apos;t have an account?{' '}
          <button
            onClick={() => onNavigate('register')}
            className="text-[#DD6F2E] font-bold hover:underline"
          >
            Sign up
          </button>
        </p>
      </div>

      <div className="relative z-10 pb-6 text-center text-xs text-[#8E8F8B]">
        LivSync Roommate Matching System
      </div>
    </div>
  );
}
