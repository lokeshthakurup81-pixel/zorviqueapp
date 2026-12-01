import { supabase } from '@/lib/supabase';
import { isGuestId } from '@/lib/guest';
import type { Profile, PublicProfile, SocialCounts } from '@/lib/types';

export const PUBLIC_PROFILE_COLUMNS = 'id, username, zorvique_id, full_name, bio, website, avatar_url, is_verified, created_at';

export const PROFILE_COLUMNS = `${PUBLIC_PROFILE_COLUMNS}, notify_follows, notify_likes, notify_comments`;

export type ProfileChanges = Partial<
  Pick<Profile, 'username' | 'full_name' | 'bio' | 'website' | 'avatar_url' | 'notify_follows' | 'notify_likes' | 'notify_comments'>
>;

export async function fetchProfileByUsername(username: string): Promise<PublicProfile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select(PUBLIC_PROFILE_COLUMNS)
    .eq('username', username.toLowerCase())
    .maybeSingle();
  if (error) throw error;
  return (data as PublicProfile | null) ?? null;
}

export async function isUsernameAvailable(username: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_username_available', {
    candidate: username.toLowerCase(),
  });
  if (error) throw error;
  return data === true;
}

export async function updateOwnProfile(userId: string, changes: ProfileChanges): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .update({ ...changes, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select(PROFILE_COLUMNS)
    .single();
  if (error) throw error;
  return data as Profile;
}

export async function uploadAvatar(userId: string, file: File): Promise<string> {
  const path = `${userId}/avatar`;
  const { error } = await supabase.storage.from('avatars').upload(path, file, {
    upsert: true,
    contentType: file.type,
    cacheControl: '3600',
  });
  if (error) throw error;
  const { data } = supabase.storage.from('avatars').getPublicUrl(path);
  return `${data.publicUrl}?v=${Date.now()}`;
}

export async function fetchSocialCounts(userId: string): Promise<SocialCounts> {
  const [posts, followers, following] = await Promise.all([
    supabase.from('posts').select('id', { count: 'exact', head: true }).eq('user_id', userId),
    supabase.from('followers').select('follower_id', { count: 'exact', head: true }).eq('following_id', userId),
    supabase.from('followers').select('following_id', { count: 'exact', head: true }).eq('follower_id', userId),
  ]);
  if (posts.error) throw posts.error;
  if (followers.error) throw followers.error;
  if (following.error) throw following.error;
  return {
    posts: posts.count ?? 0,
    followers: followers.count ?? 0,
    following: following.count ?? 0,
  };
}

export async function fetchIsFollowing(viewerId: string, targetId: string): Promise<boolean> {
  if (isGuestId(viewerId)) return false;
  const { data, error } = await supabase
    .from('followers')
    .select('follower_id')
    .eq('follower_id', viewerId)
    .eq('following_id', targetId)
    .maybeSingle();
  if (error) throw error;
  return data !== null;
}

export async function followUser(viewerId: string, targetId: string): Promise<void> {
  const { error } = await supabase
    .from('followers')
    .insert({ follower_id: viewerId, following_id: targetId });
  if (error && error.code !== '23505') throw error;
}

export async function unfollowUser(viewerId: string, targetId: string): Promise<void> {
  const { error } = await supabase
    .from('followers')
    .delete()
    .eq('follower_id', viewerId)
    .eq('following_id', targetId);
  if (error) throw error;
}
