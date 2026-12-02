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
  totalViews: number;
  validViews: number;
  approvedEarningsInr: number;
  viewsGrowthPct: number | null;
  earningsGrowthPct: number | null;
  followersGrowthPct: number | null;
};

export async function fetchCreatorStats(userId: string): Promise<CreatorStats> {
  const [postsResult, followerNow, followerPrev, viewsThisMonth, viewsLastMonth, validViews, approvedEarnings] =
    await Promise.all([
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
      supabase
        .from('followers')
        .select('follower_id', { count: 'exact', head: true })
        .eq('following_id', userId)
        .lt('created_at', monthStartIso()),
      supabase
        .from('post_views')
        .select('created_at', { count: 'exact', head: true })
        .in('post_id', await postIds(userId))
        .gte('created_at', monthStartIso()),
      supabase
        .from('post_views')
        .select('created_at', { count: 'exact', head: true })
        .in('post_id', await postIds(userId))
        .gte('created_at', lastMonthStartIso())
        .lt('created_at', monthStartIso()),
      supabase.rpc('count_valid_views', { p_user_id: userId }),
      supabase
        .from('creator_earnings')
        .select('amount_inr, created_at')
        .eq('user_id', userId)
        .eq('status', 'approved'),
    ]);

  if (postsResult.error) throw postsResult.error;
  if (followerNow.error) throw followerNow.error;
  if (viewsThisMonth.error) throw viewsThisMonth.error;
  if (viewsLastMonth.error) throw viewsLastMonth.error;
  if (validViews.error) throw validViews.error;
  if (approvedEarnings.error) throw approvedEarnings.error;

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

  const earningsRows = (approvedEarnings.data ?? []) as { amount_inr: string; created_at: string }[];
  const monthStart = monthStartIso();
  const approvedEarningsInr = earningsRows.reduce((sum, row) => sum + Number(row.amount_inr), 0);
  const earningsThisMonth = earningsRows
    .filter((row) => row.created_at >= monthStart)
    .reduce((sum, row) => sum + Number(row.amount_inr), 0);

  return {
    posts,
    followerCount: followerNow.count ?? 0,
    totalViews: posts.reduce((sum, post) => sum + post.view_count, 0),
    validViews: Number(validViews.data ?? 0),
    approvedEarningsInr,
    viewsGrowthPct: growthPct(viewsThisMonth.count ?? 0, viewsLastMonth.count ?? 0),
    earningsGrowthPct: growthPct(earningsThisMonth, approvedEarningsInr - earningsThisMonth),
    followersGrowthPct: growthPct(followerNow.count ?? 0, followerPrev.count ?? 0),
  };
}

async function postIds(userId: string): Promise<string[]> {
  const { data, error } = await supabase.from('posts').select('id').eq('user_id', userId);
  if (error) throw error;
  return (data ?? []).map((row) => (row as { id: string }).id);
}

function monthStartIso(): string {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
}

function lastMonthStartIso(): string {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)).toISOString();
}

function growthPct(current: number, previous: number | null): number | null {
  if (previous === null || previous === 0) return current > 0 ? null : 0;
  return ((current - previous) / previous) * 100;
}
