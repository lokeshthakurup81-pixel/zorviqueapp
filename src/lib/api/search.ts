import { supabase } from '@/lib/supabase';
import { isGuestId } from '@/lib/guest';
import type { ProfileSummary } from '@/lib/types';

const SUMMARY_COLUMNS = 'id, username, full_name, avatar_url, zorvique_id';

export async function searchProfiles(term: string): Promise<ProfileSummary[]> {
  const value = term.trim();
  const query = supabase.from('profiles').select(SUMMARY_COLUMNS);
  const { data, error } = /^zv-/i.test(value)
    ? await query.eq('zorvique_id', value.toUpperCase()).limit(1)
    : await query.eq('username', value.toLowerCase()).limit(1);
  if (error) throw error;
  return (data ?? []) as ProfileSummary[];
}

export async function searchProfilesByTerm(term: string): Promise<ProfileSummary[]> {
  const value = term.trim().replace(/[\\%_]/g, (char) => `\\${char}`);
  if (!value) return [];
  const { data, error } = await supabase
    .from('profiles')
    .select(SUMMARY_COLUMNS)
    .or(`username.ilike.%${value}%,full_name.ilike.%${value}%`)
    .limit(12);
  if (error) throw error;
  return (data ?? []) as ProfileSummary[];
}

async function fetchHiddenSuggestionIds(viewerId: string): Promise<string[]> {
  if (isGuestId(viewerId)) return [];
  const { data, error } = await supabase
    .from('hidden_suggestions')
    .select('hidden_user_id')
    .eq('user_id', viewerId);
  if (error) throw error;
  return (data ?? []).map((row) => row.hidden_user_id as string);
}

export async function fetchSuggestedProfiles(viewerId: string): Promise<ProfileSummary[]> {
  const hiddenIds = await fetchHiddenSuggestionIds(viewerId);
  const excludedIds = isGuestId(viewerId) ? hiddenIds : [viewerId, ...hiddenIds];
  let query = supabase.from('profiles').select(SUMMARY_COLUMNS);
  if (excludedIds.length > 0) query = query.not('id', 'in', `(${excludedIds.join(',')})`);
  const { data, error } = await query.order('created_at', { ascending: false }).limit(6);
  if (error) throw error;
  return (data ?? []) as ProfileSummary[];
}

export async function hideSuggestedProfile(viewerId: string, targetId: string): Promise<void> {
  const { error } = await supabase
    .from('hidden_suggestions')
    .upsert({ user_id: viewerId, hidden_user_id: targetId }, { onConflict: 'user_id,hidden_user_id', ignoreDuplicates: true });
  if (error) throw error;
}

export async function fetchFollowingIds(viewerId: string, targetIds: string[]): Promise<Set<string>> {
  if (targetIds.length === 0 || isGuestId(viewerId)) return new Set();
  const { data, error } = await supabase
    .from('followers')
    .select('following_id')
    .eq('follower_id', viewerId)
    .in('following_id', targetIds);
  if (error) throw error;
  return new Set((data ?? []).map((row) => row.following_id as string));
}
