import { supabase } from '@/lib/supabase';

export async function uploadReelVideo(userId: string, file: File): Promise<string> {
  const extension = file.type === 'video/webm' ? 'webm' : file.type === 'video/quicktime' ? 'mov' : 'mp4';
  const path = `${userId}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from('reels').upload(path, file, {
    contentType: file.type,
    cacheControl: '3600',
  });
  if (error) throw error;
  const { data } = supabase.storage.from('reels').getPublicUrl(path);
  return data.publicUrl;
}
