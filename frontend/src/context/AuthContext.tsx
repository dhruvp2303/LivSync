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
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (
    email: string,
    password: string,
    name: string
  ) => Promise<{ error: string | null; isExistingLogin?: boolean; needsEmailConfirmation?: boolean }>;
  signOut: () => Promise<void>;
  deleteCurrentAccount: () => Promise<{ error: string | null }>;
  refreshProfile: () => Promise<void>;
  refreshPreferences: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function formatAuthNetworkError(err: unknown, fallback: string): string {
  const msg = err instanceof Error ? err.message : String(err || '');
  if (
    msg.toLowerCase().includes('failed to fetch') ||
    msg.toLowerCase().includes('network') ||
    msg.toLowerCase().includes('fetch')
  ) {
    return 'Unable to reach Supabase authentication server. Please verify your internet connection and VITE_SUPABASE_URL.';
  }
  return msg || fallback;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [loading, setLoading] = useState(true);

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
    supabase.auth
      .getSession()
      .then(({ data: { session: s } }) => {
        setSession(s);
        setUser(s?.user ?? null);
        if (s?.user) {
          Promise.all([fetchProfile(s.user.id), fetchPreferences(s.user.id)]).finally(() =>
            setLoading(false)
          );
        } else {
          setLoading(false);
        }
      })
      .catch(() => {
        setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setUser(s?.user ?? null);
      if (s?.user) {
        Promise.all([fetchProfile(s.user.id), fetchPreferences(s.user.id)]).finally(() =>
          setLoading(false)
        );
      } else {
        setProfile(null);
        setPreferences(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string): Promise<{ error: string | null }> => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error: error.message };
      return { error: null };
    } catch (err) {
      return { error: formatAuthNetworkError(err, 'Unable to sign in.') };
    }
  };

  const signUp = async (
    email: string,
    password: string,
    name: string
  ): Promise<{ error: string | null; isExistingLogin?: boolean; needsEmailConfirmation?: boolean }> => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { display_name: name } },
      });

      if (error) {
        if (
          error.message.toLowerCase().includes('already registered') ||
          error.message.toLowerCase().includes('already exists')
        ) {
          const { data: signInData, error: signInError } =
            await supabase.auth.signInWithPassword({ email, password });

          if (!signInError && signInData?.user) {
            if (name) {
              await supabase.from('profiles').upsert({
                id: signInData.user.id,
                display_name: name,
                is_visible: true,
              });
              await fetchProfile(signInData.user.id);
            }
            return { error: null, isExistingLogin: true };
          }
          return {
            error:
              'An account with this email already exists. Please log in with your password.',
          };
        }
        return { error: error.message };
      }

      if (data?.user && !data.session) {
        return { error: null, needsEmailConfirmation: true };
      }

      if (data?.user && data.session) {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          display_name: name,
          profile_complete: false,
          is_visible: true,
        });
        await fetchProfile(data.user.id);
      }
      return { error: null };
    } catch (err) {
      return { error: formatAuthNetworkError(err, 'Unable to create account.') };
    }
  };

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
      'livsync_feedback',
      'livsync_data_requests',
      'livsync_subscription',
    ];
    keysToRemove.forEach((k) => localStorage.removeItem(k));
    sessionStorage.clear();
  };

  const deleteCurrentAccount = async (): Promise<{ error: string | null }> => {
    try {
      if (user) {
        await supabase.from('notification_preferences').delete().eq('user_id', user.id);
        await supabase.from('subscriptions').delete().eq('user_id', user.id);
        await supabase.from('feedback_submissions').delete().eq('user_id', user.id);
        await supabase.from('data_requests').delete().eq('user_id', user.id);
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
      await supabase.auth.signOut();
      clearClientStorage();
      setUser(null);
      setSession(null);
      setProfile(null);
      setPreferences(null);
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
        signIn,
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
      signIn: async () => ({ error: 'AuthProvider not initialized.' }),
      signUp: async () => ({ error: 'AuthProvider not initialized.' }),
      signOut: async () => {},
      deleteCurrentAccount: async () => ({ error: null }),
      refreshProfile: async () => {},
      refreshPreferences: async () => {},
    };
  }
  return ctx;
}
