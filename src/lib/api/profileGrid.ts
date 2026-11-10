import { POST_SELECT } from '@/lib/api/posts';
import { supabase } from '@/lib/supabase';
import type { Post } from '@/lib/types';

export const GRID_PAGE_SIZE = 12;

export type ProfileGridTab = 'posts' | 'reels' | 'reposts' | 'tagged';

export type GridEntry = {
  post: Post;
  sortAt: string;
};

type TimedPostRow = { created_at: string; post: Post | null };

function toEntries(rows: TimedPostRow[]): GridEntry[] {
  return rows.flatMap((row) => (row.post ? [{ post: row.post, sortAt: row.created_at }] : []));
}

async function fetchOwnPosts(userId: string, before: string | null, videosOnly: boolean): Promise<GridEntry[]> {
  let query = supabase.from('posts').select(POST_SELECT).eq('user_id', userId);
  if (videosOnly) query = query.not('video_url', 'is', null);
  if (before) query = query.lt('created_at', before);
  const { data, error } = await query.order('created_at', { ascending: false }).limit(GRID_PAGE_SIZE);
  if (error) throw error;
  return ((data ?? []) as unknown as Post[]).map((post) => ({ post, sortAt: post.created_at }));
}

async function fetchRepostedPosts(userId: string, before: string | null): Promise<GridEntry[]> {
  let query = supabase
    .from('reposts')
    .select(`created_at, post:posts!reposts_post_id_fkey(${POST_SELECT})`)
    .eq('user_id', userId);
  if (before) query = query.lt('created_at', before);
  const { data, error } = await query.order('created_at', { ascending: false }).limit(GRID_PAGE_SIZE);
  if (error) throw error;
  return toEntries((data ?? []) as unknown as TimedPostRow[]);
}

async function fetchTaggedPosts(userId: string, before: string | null): Promise<GridEntry[]> {
  let query = supabase
    .from('post_tags')
    .select(`created_at, post:posts!post_tags_post_id_fkey(${POST_SELECT})`)
    .eq('tagged_user_id', userId);
  if (before) query = query.lt('created_at', before);
  const { data, error } = await query.order('created_at', { ascending: false }).limit(GRID_PAGE_SIZE);
  if (error) throw error;
  return toEntries((data ?? []) as unknown as TimedPostRow[]);
}

export function fetchProfileGridPage(
  tab: ProfileGridTab,
  userId: string,
  before: string | null
): Promise<GridEntry[]> {
  switch (tab) {
    case 'posts':
      return fetchOwnPosts(userId, before, false);
    case 'reels':
      return fetchOwnPosts(userId, before, true);
    case 'reposts':
      return fetchRepostedPosts(userId, before);
    case 'tagged':
      return fetchTaggedPosts(userId, before);
  }
}
