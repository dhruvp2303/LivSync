import { useState } from 'react';
import { Mail, Lock, ChevronLeft, Sparkles, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { AuthPage } from '@/types/navigation';

interface Props {
  onNavigate: (page: AuthPage) => void;
  onSuccess: () => void;
  onDemoLogin?: () => void;
}

export function LoginPage({ onNavigate, onSuccess, onDemoLogin }: Props) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resetMessage, setResetMessage] = useState('');

  const validate = () => {
    if (!email.trim()) return 'Email is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid email';
    if (!password) return 'Password is required';
    return null;
  };

  const handleLogin = async () => {
    const err = validate();
    if (err) {
      setError(err);
      return;
    }
    setError('');
    setResetMessage('');
    setLoading(true);
    const result = await signIn(email, password);
    setLoading(false);
    if (result.error) {
      setError(
        result.error.includes('Invalid')
          ? 'Incorrect email or password. Please try again.'
          : result.error
      );
    } else {
      onSuccess();
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter your email address above first so we can send a reset link.');
      return;
    }
    setError('');
    try {
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim());
      if (resetErr) {
        setError(resetErr.message);
      } else {
        setResetMessage(`Password reset instructions sent to ${email.trim()}.`);
      }
    } catch {
      setError('Unable to send reset instructions right now. Please check your connection and try again.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FA] text-slate-900 flex flex-col justify-between">
      {/* Header (Reference Image 3 Bottom-Left) */}
      <div className="max-w-md mx-auto w-full px-6 pt-7 pb-2 flex items-center justify-between">
        <Logo size="md" />
        <button
          onClick={() => onNavigate('welcome')}
          className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-white transition-colors inline-flex items-center gap-1 text-xs font-semibold"
        >
          <ChevronLeft size={18} />
          <span>Back</span>
        </button>
      </div>

      <div className="flex-1 flex flex-col px-6 pt-3 pb-10 gap-5 max-w-md mx-auto w-full justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Sign in to LivSync</h1>
          <p className="mt-1 text-slate-500 text-xs">
            Access your matched rooms, roommates, and chats
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-[0_2px_16px_rgba(15,23,42,0.04)] flex flex-col gap-4">
          <Input
            label="Email Address"
            placeholder="e.g. rohan@example.com"
            type="email"
            icon={<Mail size={16} />}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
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
              onChange={(e) => {
                setPassword(e.target.value);
                setError('');
              }}
              autoComplete="current-password"
            />
            <div className="flex justify-end mt-1.5">
              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-xs text-blue-600 font-medium hover:underline"
              >
                Forgot Password?
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-xs text-red-700">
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
            onClick={handleLogin}
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-[#1D7AFC] hover:bg-blue-700 text-white font-bold text-sm shadow-sm transition active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 mt-1"
          >
            <span>{loading ? 'Signing in...' : 'Log in'}</span>
            <ArrowRight size={16} />
          </button>

          <div className="flex items-center gap-3 my-1">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-[11px] text-slate-400 font-medium">Or continue with</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          {/* Instant demo explore button */}
          <button
            type="button"
            onClick={() => (onDemoLogin ? onDemoLogin() : onSuccess())}
            className="w-full py-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs text-slate-700 font-semibold transition flex items-center justify-center gap-2"
          >
            <Sparkles size={15} className="text-blue-600" />
            <span>Continue as Demo Profile</span>
          </button>
        </div>

        <p className="text-center text-xs text-slate-500">
          Don&apos;t have an account?{' '}
          <button
            onClick={() => onNavigate('register')}
            className="text-blue-600 font-bold hover:underline"
          >
            Sign up
          </button>
        </p>
      </div>

      <div className="pb-6 text-center text-xs text-slate-400">
        LivSync Roommate Matching System
      </div>
    </div>
  );
}
