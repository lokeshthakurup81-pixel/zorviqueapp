import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { PROFILE_COLUMNS } from '@/lib/api/profiles';
import { getErrorMessage } from '@/lib/errors';
import type { Profile } from '@/lib/types';
import { AuthContext, type AuthContextValue } from '@/contexts/auth-context';

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [sessionLoading, setSessionLoading] = useState(true);
  const activeUserIdRef = useRef<string | null>(null);

  const loadProfile = useCallback(async (userId: string) => {
    setProfileLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select(PROFILE_COLUMNS)
      .eq('id', userId)
      .maybeSingle();

    if (activeUserIdRef.current !== userId) return;

    if (error) {
      setProfile(null);
      setProfileError(getErrorMessage(error, "We couldn't load your profile. Please try again."));
    } else {
      setProfile((data as Profile | null) ?? null);
      setProfileError(null);
    }
    setProfileLoading(false);
  }, []);

  useEffect(() => {
    const applySession = (next: Session | null) => {
      setSession(next);
      const userId = next?.user.id ?? null;
      activeUserIdRef.current = userId;
      if (!userId) {
        setProfile(null);
        setProfileError(null);
        setProfileLoading(false);
        return;
      }
      void loadProfile(userId);
    };

    supabase.auth.getSession().then(({ data }) => {
      applySession(data.session);
      setSessionLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      (async () => {
        applySession(next);
      })();
    });

    return () => listener.subscription.unsubscribe();
  }, [loadProfile]);

  const refreshProfile = useCallback(async () => {
    const userId = activeUserIdRef.current;
    if (userId) await loadProfile(userId);
  }, [loadProfile]);

  const signOut = useCallback(async (): Promise<string | null> => {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) return getErrorMessage(error, 'Could not log you out. Please try again.');
    return null;
  }, []);

  const value: AuthContextValue = {
    session,
    profile,
    profileError,
    isLoading: sessionLoading || (session !== null && profileLoading && profile === null),
    refreshProfile,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
