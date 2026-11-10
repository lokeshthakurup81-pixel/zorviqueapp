import { supabase } from '@/lib/supabase';
import { isGuestId } from '@/lib/guest';

export type ReelEngagement = {
  reposted: boolean;
  saved: boolean;
  repostCount: number;
  saveCount: number;
  shareCount: number;
};

export function emptyEngagement(): ReelEngagement {
  return { reposted: false, saved: false, repostCount: 0, saveCount: 0, shareCount: 0 };
}

export async function fetchReelEngagement(postIds: string[], viewerId: string): Promise<Record<string, ReelEngagement>> {
  if (postIds.length === 0) return {};
  const [reposts, bookmarks, shares] = await Promise.all([
    supabase.from('reposts').select('post_id, user_id').in('post_id', postIds),
    supabase.from('bookmarks').select('post_id, user_id').in('post_id', postIds),
    supabase.from('shares').select('post_id').in('post_id', postIds),
  ]);
  if (reposts.error) throw reposts.error;
  if (bookmarks.error) throw bookmarks.error;
  if (shares.error) throw shares.error;

  const result: Record<string, ReelEngagement> = {};
  for (const id of postIds) result[id] = emptyEngagement();

  for (const row of (reposts.data ?? []) as { post_id: string; user_id: string }[]) {
    const entry = result[row.post_id];
    if (!entry) continue;
    entry.repostCount += 1;
    if (!isGuestId(viewerId) && row.user_id === viewerId) entry.reposted = true;
  }
  for (const row of (bookmarks.data ?? []) as { post_id: string; user_id: string }[]) {
    const entry = result[row.post_id];
    if (!entry) continue;
    entry.saveCount += 1;
    if (!isGuestId(viewerId) && row.user_id === viewerId) entry.saved = true;
  }
  for (const row of (shares.data ?? []) as { post_id: string }[]) {
    const entry = result[row.post_id];
    if (entry) entry.shareCount += 1;
  }
  return result;
}

export async function setRepost(viewerId: string, postId: string, on: boolean): Promise<void> {
  const query = on
    ? supabase.from('reposts').insert({ post_id: postId, user_id: viewerId })
    : supabase.from('reposts').delete().eq('post_id', postId).eq('user_id', viewerId);
  const { error } = await query;
  if (error) throw error;
}

export async function setBookmark(viewerId: string, postId: string, on: boolean): Promise<void> {
  const query = on
    ? supabase.from('bookmarks').insert({ post_id: postId, user_id: viewerId })
    : supabase.from('bookmarks').delete().eq('post_id', postId).eq('user_id', viewerId);
  const { error } = await query;
  if (error) throw error;
}

export async function recordShare(viewerId: string, postId: string): Promise<void> {
  const { error } = await supabase.from('shares').insert({ post_id: postId, user_id: viewerId });
  if (error) throw error;
}
