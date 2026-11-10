import { supabase } from '@/lib/supabase';
import type { Story, StoryMediaType } from '@/lib/types';

const STORY_SELECT =
  'id, user_id, media_url, media_type, caption, created_at, expires_at, author:profiles!stories_user_id_fkey(id, username, full_name, avatar_url)';

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
};

export async function fetchActiveStories(): Promise<Story[]> {
  const { data, error } = await supabase
    .from('stories')
    .select(STORY_SELECT)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data ?? []) as unknown as Story[];
}

export async function uploadStoryMedia(userId: string, file: File): Promise<string> {
  const extension = EXTENSIONS[file.type];
  if (!extension) throw new Error('Unsupported story file type.');
  const path = `${userId}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from('stories').upload(path, file, {
    contentType: file.type,
    cacheControl: '3600',
  });
  if (error) throw error;
  const { data } = supabase.storage.from('stories').getPublicUrl(path);
  return data.publicUrl;
}

export async function createStory(
  userId: string,
  mediaUrl: string,
  mediaType: StoryMediaType,
  caption: string
): Promise<Story> {
  const { data, error } = await supabase
    .from('stories')
    .insert({ user_id: userId, media_url: mediaUrl, media_type: mediaType, caption })
    .select(STORY_SELECT)
    .single();
  if (error) throw error;
  return data as unknown as Story;
}
