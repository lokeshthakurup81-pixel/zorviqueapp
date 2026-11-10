import { supabase } from '@/lib/supabase';

export type IdentifierSignInFailure = 'not_found' | 'invalid_credentials' | 'email_not_confirmed' | 'unavailable';

export type IdentifierSignInResult = { ok: true } | { ok: false; reason: IdentifierSignInFailure };

const REASON_BY_STATUS: Record<number, IdentifierSignInFailure> = {
  401: 'invalid_credentials',
  403: 'email_not_confirmed',
  404: 'not_found',
};

export async function signInWithIdentifier(identifier: string, password: string): Promise<IdentifierSignInResult> {
  const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sign-in`;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${anonKey}`,
        Apikey: anonKey,
      },
      body: JSON.stringify({ identifier, password }),
    });
  } catch {
    return { ok: false, reason: 'unavailable' };
  }

  if (!response.ok) {
    return { ok: false, reason: REASON_BY_STATUS[response.status] ?? 'unavailable' };
  }

  const body = (await response.json().catch(() => null)) as {
    session?: { access_token?: unknown; refresh_token?: unknown };
  } | null;
  const accessToken = body?.session?.access_token;
  const refreshToken = body?.session?.refresh_token;
  if (typeof accessToken !== 'string' || typeof refreshToken !== 'string') {
    return { ok: false, reason: 'unavailable' };
  }

  const { error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
  if (error) return { ok: false, reason: 'unavailable' };
  return { ok: true };
}
