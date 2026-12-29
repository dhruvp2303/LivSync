import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { Profile, Preferences } from '@/types';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  preferences: Preferences | null;
  loading: boolean;
  isPasswordRecovery: boolean;
  clearPasswordRecovery: () => void;
  signIn: (identifier: string, password: string) => Promise<{ error: string | null }>;
  requestSignupOtps: (params: {
    name: string;
    email: string;
    phone: string;
  }) => Promise<{ error: string | null; testPhoneOtp?: string }>;
  verifyEmailOtpCode: (email: string, token: string) => Promise<{ error: string | null }>;
  requestPhoneOtpCode: (phone: string) => Promise<{ error: string | null; testPhoneOtp?: string }>;
  verifyPhoneOtpCode: (phone: string, code: string) => Promise<{ error: string | null }>;
  completeAccountSetup: (params: {
    username: string;
    password: string;
    fullName: string;
    email: string;
    phone: string;
    phoneVerified: boolean;
  }) => Promise<{ error: string | null }>;
  requestLoginOtp: (identifier: string) => Promise<{ error: string | null; email?: string }>;
  sendPasswordReset: (identifier: string) => Promise<{ error: string | null; sentTo?: string }>;
  signUp: (
    email: string,
    password: string,
    name: string,
    phone?: string
  ) => Promise<{ error: string | null; isExistingLogin?: boolean; needsEmailConfirmation?: boolean }>;
  signOut: () => Promise<void>;
  deleteCurrentAccount: () => Promise<{ error: string | null }>;
  refreshProfile: () => Promise<void>;
  refreshPreferences: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function formatAuthNetworkError(err: unknown, fallback: string): string {
  const raw =
    typeof err === 'string'
      ? err
      : err && typeof err === 'object' && 'message' in err
      ? String((err as { message?: unknown }).message || '')
      : '';
  const msg = raw.toLowerCase();
  if (
    msg.includes('failed to fetch') ||
    msg.includes('network') ||
    msg.includes('name_not_resolved') ||
    msg.includes('fetch')
  ) {
    return 'Unable to reach Supabase authentication server right now. Check your internet connection or use Demo Mode to preview the app.';
  }
  return raw || fallback;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);

  const fetchProfile = async (uid: string) => {
    try {
      const { data } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle();
      setProfile(data);
    } catch (e) {
      console.warn('fetchProfile error:', e);
    }
  };

  const fetchPreferences = async (uid: string) => {
    try {
      const { data } = await supabase
        .from('preferences')
        .select('*')
        .eq('user_id', uid)
        .maybeSingle();
      setPreferences(data);
    } catch (e) {
      console.warn('fetchPreferences error:', e);
    }
  };

  useEffect(() => {
    let mounted = true;
    let initialLoadedUid: string | null = null;

    supabase.auth
      .getSession()
      .then(({ data: { session: s } }) => {
        if (!mounted) return;
        setSession(s);
        setUser(s?.user ?? null);
        if (s?.user) {
          initialLoadedUid = s.user.id;
          Promise.all([fetchProfile(s.user.id), fetchPreferences(s.user.id)]).finally(() => {
            if (mounted) setLoading(false);
          });
        } else {
          setLoading(false);
        }
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, s) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      }
      setSession(s);
      setUser(s?.user ?? null);
      if (s?.user) {
        // Avoid duplicate initial fetch if getSession already started loading this user
        if (event === 'INITIAL_SESSION' && initialLoadedUid === s.user.id) {
          return;
        }
        initialLoadedUid = s.user.id;
        Promise.all([fetchProfile(s.user.id), fetchPreferences(s.user.id)]).finally(() => {
          if (mounted) setLoading(false);
        });
      } else {
        initialLoadedUid = null;
        setProfile(null);
        setPreferences(null);
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const clearClientStorage = () => {
    const keysToRemove = [
      'livsync_current_user',
      'livsync_saved_ids',
      'livsync_rsvp_events',
      'livsync_user_listings',
      'livsync_connection_requests',
      'livsync_chat_threads',
      'livsync_living_groups',
      'livsync_joined_groups',
      'livsync_profile_visible',
      'livsync_blocked_ids',
      'livsync_visit_requests',
      'livsync_reports',
      'livsync_verifications',
      'livsync_swipe_interested',
      'livsync_swipe_skipped',
      'livsync_daily_dismissed',
      'livsync_compare_ids',
      'livsync_community_posts',
      'livsync_custom_events',
      'livsync_event_reminders',
      'livsync_notification_prefs',
      'livsync_households',
      'livsync_audit_logs',
      'livsync_listing_metrics',
      'livsync_feedback',
      'livsync_data_requests',
      'livsync_subscription',
      'livsync_demo_active',
    ];
    keysToRemove.forEach((k) => localStorage.removeItem(k));
    sessionStorage.clear();
  };

  const resolveEmailFromIdentifier = async (identifier: string): Promise<string | null> => {
    const clean = identifier.trim();
    if (!clean) return null;
    const { data, error } = await supabase.rpc('resolve_login_email', { p_identifier: clean });
    if (error) {
      // Fallback: if it already looks like an email, let Supabase Auth validate it
      if (clean.includes('@') && !clean.startsWith('@')) return clean.toLowerCase();
      return null;
    }
    return typeof data === 'string' && data.trim() ? data.trim() : null;
  };

  const signIn = async (identifier: string, password: string): Promise<{ error: string | null }> => {
    try {
      const resolvedEmail = await resolveEmailFromIdentifier(identifier);
      if (!resolvedEmail) {
        return { error: 'No account found with that username, email, or phone number.' };
      }
      const { error } = await supabase.auth.signInWithPassword({ email: resolvedEmail, password });
      if (error) return { error: formatAuthNetworkError(error, error.message) };
      clearClientStorage();
      return { error: null };
    } catch (err) {
      return { error: formatAuthNetworkError(err, 'Unable to sign in.') };
    }
  };

  const requestPhoneOtpCode = async (
    phone: string
  ): Promise<{ error: string | null; testPhoneOtp?: string }> => {
    try {
      const { data, error } = await supabase.rpc('request_phone_otp', { p_phone: phone.trim() });
      if (error) return { error: formatAuthNetworkError(error, error.message) };
      const res = data as { success?: boolean; error?: string; test_otp?: string } | null;
      if (!res?.success) {
        return { error: res?.error || 'Unable to send phone OTP.' };
      }
      return { error: null, testPhoneOtp: res.test_otp };
    } catch (err) {
      return { error: formatAuthNetworkError(err, 'Unable to send phone OTP.') };
    }
  };

  const requestSignupOtps = async ({
    name,
    email,
    phone,
  }: {
    name: string;
    email: string;
    phone: string;
  }): Promise<{ error: string | null; testPhoneOtp?: string }> => {
    try {
      const cleanEmail = email.trim().toLowerCase();
      const cleanPhone = phone.trim();
      const cleanName = name.trim();

      const { data: availData, error: availErr } = await supabase.rpc('check_signup_availability', {
        p_email: cleanEmail,
        p_phone: cleanPhone,
      });
      if (!availErr && availData) {
        const avail = availData as { email_taken?: boolean; phone_taken?: boolean };
        if (avail.email_taken) {
          return {
            error: 'An account with this email already exists. Please log in with your password.',
          };
        }
        if (avail.phone_taken) {
          return {
            error: 'An account with this phone number already exists. Please log in.',
          };
        }
      }

      const { error: emailOtpErr } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
          data: {
            full_name: cleanName,
            display_name: cleanName,
            phone: cleanPhone,
          },
        },
      });
      if (emailOtpErr) {
        return { error: formatAuthNetworkError(emailOtpErr, emailOtpErr.message) };
      }

      const phoneRes = await requestPhoneOtpCode(cleanPhone);
      if (phoneRes.error) {
        return { error: phoneRes.error };
      }

      return { error: null, testPhoneOtp: phoneRes.testPhoneOtp };
    } catch (err) {
      return { error: formatAuthNetworkError(err, 'Unable to send verification codes.') };
    }
  };

  const verifyEmailOtpCode = async (
    email: string,
    token: string
  ): Promise<{ error: string | null }> => {
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: token.trim(),
        type: 'email',
      });
      if (error) return { error: formatAuthNetworkError(error, error.message) };
      return { error: null };
    } catch (err) {
      return { error: formatAuthNetworkError(err, 'Invalid or expired email verification code.') };
    }
  };

  const verifyPhoneOtpCode = async (
    phone: string,
    code: string
  ): Promise<{ error: string | null }> => {
    try {
      const { data, error } = await supabase.rpc('verify_phone_otp', {
        p_phone: phone.trim(),
        p_code: code.trim(),
      });
      if (error) return { error: formatAuthNetworkError(error, error.message) };
      const res = data as { verified?: boolean; error?: string } | null;
      if (!res?.verified) {
        return { error: res?.error || 'Incorrect phone OTP.' };
      }
      return { error: null };
    } catch (err) {
      return { error: formatAuthNetworkError(err, 'Unable to verify phone OTP.') };
    }
  };

  const completeAccountSetup = async ({
    username,
    password,
    fullName,
    email,
    phone,
    phoneVerified,
  }: {
    username: string;
    password: string;
    fullName: string;
    email: string;
    phone: string;
    phoneVerified: boolean;
  }): Promise<{ error: string | null }> => {
    try {
      const cleanEmail = email.trim().toLowerCase();
      const cleanPhone = phone.trim();
      const cleanName = fullName.trim();

      const {
        data: { session: activeSession },
      } = await supabase.auth.getSession();

      if (activeSession) {
        const { error: pwErr } = await supabase.auth.updateUser({ password });
        if (pwErr) {
          return { error: formatAuthNetworkError(pwErr, pwErr.message) };
        }
      } else {
        // User verified via Phone/Call OTP without clicking the email link yet
        const { data: prepData, error: prepErr } = await supabase.rpc('prepare_phone_verified_auth', {
          p_email: cleanEmail,
          p_phone: cleanPhone,
        });
        if (prepErr) {
          return { error: formatAuthNetworkError(prepErr, prepErr.message) };
        }
        const prep = prepData as { ok?: boolean; error?: string } | null;
        if (!prep?.ok) {
          return { error: prep?.error || 'Please verify either your email or phone OTP first.' };
        }

        const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              full_name: cleanName,
              display_name: cleanName,
              phone: cleanPhone,
            },
          },
        });
        if (signUpErr) {
          return { error: formatAuthNetworkError(signUpErr, signUpErr.message) };
        }
        if (!signUpData?.session) {
          return { error: 'Account created, please verify your email link to continue.' };
        }
      }

      const { data, error: rpcErr } = await supabase.rpc('complete_auth_credentials', {
        p_username: username.trim().toLowerCase(),
        p_full_name: cleanName,
        p_phone: cleanPhone,
        p_phone_verified: phoneVerified,
      });
      if (rpcErr) {
        return { error: formatAuthNetworkError(rpcErr, rpcErr.message) };
      }
      const res = data as { success?: boolean; error?: string } | null;
      if (!res?.success) {
        return { error: res?.error || 'Unable to save username and credentials.' };
      }

      const {
        data: { user: activeUser },
      } = await supabase.auth.getUser();
      if (activeUser) {
        await fetchProfile(activeUser.id);
      }
      clearClientStorage();
      return { error: null };
    } catch (err) {
      return { error: formatAuthNetworkError(err, 'Unable to complete account setup.') };
    }
  };

  const requestLoginOtp = async (
    identifier: string
  ): Promise<{ error: string | null; email?: string }> => {
    try {
      const resolvedEmail = await resolveEmailFromIdentifier(identifier);
      if (!resolvedEmail) {
        return { error: 'No account found with that username, email, or phone number.' };
      }
      const { error } = await supabase.auth.signInWithOtp({
        email: resolvedEmail,
        options: {
          shouldCreateUser: false,
          emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
        },
      });
      if (error) {
        return { error: formatAuthNetworkError(error, error.message) };
      }
      return { error: null, email: resolvedEmail };
    } catch (err) {
      return { error: formatAuthNetworkError(err, 'Unable to send login OTP.') };
    }
  };

  const sendPasswordReset = async (
    identifier: string
  ): Promise<{ error: string | null; sentTo?: string }> => {
    try {
      const resolvedEmail = await resolveEmailFromIdentifier(identifier);
      if (!resolvedEmail) {
        return { error: 'No account found with that username, email, or phone number.' };
      }
      const { error } = await supabase.auth.resetPasswordForEmail(resolvedEmail, {
        redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
      });
      if (error) {
        return { error: formatAuthNetworkError(error, error.message) };
      }
      return { error: null, sentTo: resolvedEmail };
    } catch (err) {
      return { error: formatAuthNetworkError(err, 'Unable to send password reset email.') };
    }
  };

  const signUp = async (
    email: string,
    password: string,
    name: string,
    phone?: string
  ): Promise<{ error: string | null; isExistingLogin?: boolean; needsEmailConfirmation?: boolean }> => {
    try {
      const cleanPhone = phone?.trim() || undefined;
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            display_name: name.trim(),
            ...(cleanPhone ? { phone: cleanPhone } : {}),
          },
        },
      });

      if (error) {
        if (
          error.message.toLowerCase().includes('already registered') ||
          error.message.toLowerCase().includes('already exists')
        ) {
          return {
            error: 'An account with this email already exists. Please log in with your password.',
          };
        }
        return { error: formatAuthNetworkError(error, error.message) };
      }

      // Supabase returns identities = [] without an error when duplicate signup occurs with email confirmation enabled
      if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return {
          error: 'An account with this email already exists. Please log in with your password.',
        };
      }

      if (data?.user && !data.session) {
        return { error: null, needsEmailConfirmation: true };
      }

      if (data?.user && data.session) {
        clearClientStorage();
        const { error: profErr } = await supabase.from('profiles').upsert({
          id: data.user.id,
          display_name: name.trim(),
          profile_complete: false,
          is_visible: true,
        });
        if (profErr) {
          console.warn('Initial profile upsert error:', profErr.message);
        }
        await fetchProfile(data.user.id);
      }
      return { error: null };
    } catch (err) {
      return { error: formatAuthNetworkError(err, 'Unable to create account.') };
    }
  };

  const deleteCurrentAccount = async (): Promise<{ error: string | null }> => {
    try {
      let deletedViaRpc = false;
      if (user) {
        const { error: rpcErr } = await supabase.rpc('delete_my_account');
        if (!rpcErr) {
          deletedViaRpc = true;
        } else {
          // Fallback cleanup for schemas without the delete_my_account RPC deployed yet
          await supabase.from('notifications').delete().eq('user_id', user.id);
          await supabase.from('event_rsvps').delete().eq('user_id', user.id);
          await supabase.from('living_group_members').delete().eq('user_id', user.id);
          await supabase.from('saved_profiles').delete().eq('user_id', user.id);
          await supabase
            .from('roommate_requests')
            .delete()
            .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`);
          await supabase.from('listings').delete().eq('user_id', user.id);
          await supabase.from('preferences').delete().eq('user_id', user.id);
          await supabase.from('profiles').delete().eq('id', user.id);
        }
      }
      await supabase.auth.signOut({ scope: deletedViaRpc ? 'local' : 'global' });
      clearClientStorage();
      setUser(null);
      setSession(null);
      setProfile(null);
      setPreferences(null);
      setIsPasswordRecovery(false);
      return { error: null };
    } catch (err) {
      return {
        error: formatAuthNetworkError(err, 'Failed to delete account data completely.'),
      };
    }
  };

  const signOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn('SignOut error:', e);
    } finally {
      clearClientStorage();
      setUser(null);
      setSession(null);
      setProfile(null);
      setPreferences(null);
      setIsPasswordRecovery(false);
    }
  };

  const refreshProfile = async () => {
    if (user) await fetchProfile(user.id);
  };

  const refreshPreferences = async () => {
    if (user) await fetchPreferences(user.id);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        preferences,
        loading,
        isPasswordRecovery,
        clearPasswordRecovery: () => setIsPasswordRecovery(false),
        signIn,
        requestSignupOtps,
        verifyEmailOtpCode,
        requestPhoneOtpCode,
        verifyPhoneOtpCode,
        completeAccountSetup,
        requestLoginOtp,
        sendPasswordReset,
        signUp,
        signOut,
        deleteCurrentAccount,
        refreshProfile,
        refreshPreferences,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    return {
      user: null,
      session: null,
      profile: null,
      preferences: null,
      loading: false,
      isPasswordRecovery: false,
      clearPasswordRecovery: () => {},
      signIn: async () => ({ error: 'AuthProvider not initialized.' }),
      requestSignupOtps: async () => ({ error: 'AuthProvider not initialized.' }),
      verifyEmailOtpCode: async () => ({ error: 'AuthProvider not initialized.' }),
      requestPhoneOtpCode: async () => ({ error: 'AuthProvider not initialized.' }),
      verifyPhoneOtpCode: async () => ({ error: 'AuthProvider not initialized.' }),
      completeAccountSetup: async () => ({ error: 'AuthProvider not initialized.' }),
      requestLoginOtp: async () => ({ error: 'AuthProvider not initialized.' }),
      sendPasswordReset: async () => ({ error: 'AuthProvider not initialized.' }),
      signUp: async () => ({ error: 'AuthProvider not initialized.' }),
      signOut: async () => {},
      deleteCurrentAccount: async () => ({ error: null }),
      refreshProfile: async () => {},
      refreshPreferences: async () => {},
    };
  }
  return ctx;
}
