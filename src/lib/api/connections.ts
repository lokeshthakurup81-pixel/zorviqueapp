import { supabase } from '@/lib/supabase';
import type { ProfileSummary } from '@/lib/types';

export type ConnectionTab = 'followers' | 'following';

const PAGE_SIZE = 100;
const PROFILE_EMBED = 'profile:profiles!followers_follower_id_fkey(id, username, full_name, avatar_url, zorvique_id)';
const FOLLOWING_EMBED = 'profile:profiles!followers_following_id_fkey(id, username, full_name, avatar_url, zorvique_id)';

type ConnectionRow = { profile: ProfileSummary | null };

export async function fetchConnections(ownerId: string, tab: ConnectionTab): Promise<ProfileSummary[]> {
  const profiles: ProfileSummary[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const base = supabase
      .from('followers')
      .select(tab === 'followers' ? PROFILE_EMBED : FOLLOWING_EMBED)
      .order('created_at', { ascending: false })
      .range(from, from + PAGE_SIZE - 1);
    const filtered = tab === 'followers'
      ? base.eq('following_id', ownerId)
      : base.eq('follower_id', ownerId);
    const { data, error } = await filtered;
    if (error) throw error;
    const rows = (data ?? []) as unknown as ConnectionRow[];
    for (const row of rows) {
      if (row.profile) profiles.push(row.profile);
    }
    if (rows.length < PAGE_SIZE) break;
  }
  return profiles;
}
