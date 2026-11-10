import { supabase } from '@/lib/supabase';
import { isGuestId } from '@/lib/guest';
import type { Comment, Post } from '@/lib/types';

export const POST_SELECT =
  'id, body, video_url, view_count, created_at, user_id, author:profiles!posts_user_id_fkey(id, username, full_name, avatar_url), likes(user_id), comments(id)';
const COMMENT_SELECT =
  'id, body, created_at, user_id, author:profiles!comments_user_id_fkey(id, username, full_name, avatar_url)';

export const FEED_PAGE_SIZE = 10;

export async function fetchFeedPage(before: string | null): Promise<Post[]> {
  let query = supabase
    .from('posts')
    .select(POST_SELECT)
    .order('created_at', { ascending: false })
    .limit(FEED_PAGE_SIZE);
  if (before) query = query.lt('created_at', before);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as unknown as Post[];
}

export async function fetchReels(userId: string | null = null): Promise<Post[]> {
  let query = supabase
    .from('posts')
    .select(POST_SELECT)
    .not('video_url', 'is', null);
  if (userId) query = query.eq('user_id', userId);
  const { data, error } = await query.order('created_at', { ascending: false }).limit(30);
  if (error) throw error;
  return (data ?? []) as unknown as Post[];
}

export async function recordPostView(viewerId: string, postId: string): Promise<void> {
  if (isGuestId(viewerId)) return;
  const { error } = await supabase.from('post_views').insert({ post_id: postId, viewer_id: viewerId });
  if (error && error.code !== '23505') throw error;
}

export async function createPost(userId: string, body: string, videoUrl: string | null = null): Promise<Post> {
  const { data, error } = await supabase
    .from('posts')
    .insert({ user_id: userId, body, video_url: videoUrl })
    .select(POST_SELECT)
    .single();
  if (error) throw error;
  return data as unknown as Post;
}

export async function deletePost(postId: string): Promise<void> {
  const { error } = await supabase.from('posts').delete().eq('id', postId);
  if (error) throw error;
}

export async function likePost(userId: string, postId: string): Promise<void> {
  const { error } = await supabase.from('likes').insert({ user_id: userId, post_id: postId });
  if (error) throw error;
}

export async function unlikePost(userId: string, postId: string): Promise<void> {
  const { error } = await supabase
    .from('likes')
    .delete()
    .eq('user_id', userId)
    .eq('post_id', postId);
  if (error) throw error;
}

export async function fetchComments(postId: string): Promise<Comment[]> {
  const { data, error } = await supabase
    .from('comments')
    .select(COMMENT_SELECT)
    .eq('post_id', postId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as unknown as Comment[];
}

export async function createComment(userId: string, postId: string, body: string): Promise<Comment> {
  const { data, error } = await supabase
    .from('comments')
    .insert({ user_id: userId, post_id: postId, body })
    .select(COMMENT_SELECT)
    .single();
  if (error) throw error;
  return data as unknown as Comment;
}

export async function deleteComment(commentId: string): Promise<void> {
  const { error } = await supabase.from('comments').delete().eq('id', commentId);
  if (error) throw error;
}
