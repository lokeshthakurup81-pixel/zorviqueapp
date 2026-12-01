import { supabase } from '@/lib/supabase';

export type CreatorPostStat = {
  id: string;
  body: string;
  video_url: string | null;
  view_count: number;
  created_at: string;
  like_count: number;
  comment_count: number;
};

export type CreatorStats = {
  posts: CreatorPostStat[];
  followerCount: number;
};

export async function fetchCreatorStats(userId: string): Promise<CreatorStats> {
  const [postsResult, followersResult] = await Promise.all([
    supabase
      .from('posts')
      .select('id, body, video_url, view_count, created_at, likes(count), comments(count)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(30),
    supabase
      .from('followers')
      .select('follower_id', { count: 'exact', head: true })
      .eq('following_id', userId),
  ]);
  if (postsResult.error) throw postsResult.error;
  if (followersResult.error) throw followersResult.error;

  const posts: CreatorPostStat[] = (postsResult.data ?? []).map((row) => {
    const record = row as {
      id: string;
      body: string;
      video_url: string | null;
      view_count: number;
      created_at: string;
      likes: { count: number }[] | null;
      comments: { count: number }[] | null;
    };
    return {
      id: record.id,
      body: record.body,
      video_url: record.video_url,
      view_count: record.view_count ?? 0,
      created_at: record.created_at,
      like_count: record.likes?.[0]?.count ?? 0,
      comment_count: record.comments?.[0]?.count ?? 0,
    };
  });

  return { posts, followerCount: followersResult.count ?? 0 };
}
