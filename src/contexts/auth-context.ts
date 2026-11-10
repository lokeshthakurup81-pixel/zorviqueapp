import type { Session } from '@supabase/supabase-js';
import { createContext, useContext } from 'react';
import type { Profile } from '@/lib/types';

export type AuthContextValue = {
  session: Session | null;
  profile: Profile | null;
  profileError: string | null;
  isLoading: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<string | null>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
