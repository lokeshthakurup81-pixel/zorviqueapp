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

export type FollowerPoint = {
  date: string;
  count: number;
  isNow: boolean;
};

export type Withdrawal = {
  id: string;
  amount_inr: string;
  method: 'upi' | 'bank';
  destination: string;
  status: 'pending' | 'completed' | 'rejected';
  created_at: string;
};

export type CreatorStats = {
  posts: CreatorPostStat[];
  followerCount: number;
  totalViews: number;
  validViews: number;
  approvedEarningsInr: number;
  pendingEarningsInr: number;
  viewsGrowthPct: number | null;
  earningsGrowthPct: number | null;
  followersGrowthPct: number | null;
  followersGained: number;
};

export async function fetchCreatorStats(userId: string): Promise<CreatorStats> {
  const [postsResult, followerNow, followerPrev, viewsThisMonth, viewsLastMonth, validViews, earningsRows] =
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
        .select('amount_inr, status, created_at')
        .eq('user_id', userId),
    ]);

  if (postsResult.error) throw postsResult.error;
  if (followerNow.error) throw followerNow.error;
  if (viewsThisMonth.error) throw viewsThisMonth.error;
  if (viewsLastMonth.error) throw viewsLastMonth.error;
  if (validViews.error) throw validViews.error;
  if (earningsRows.error) throw earningsRows.error;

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

  const earnings = (earningsRows.data ?? []) as { amount_inr: string; status: string; created_at: string }[];
  const approvedEarningsInr = earnings
    .filter((row) => row.status === 'approved')
    .reduce((sum, row) => sum + Number(row.amount_inr), 0);
  const pendingEarningsInr = earnings
    .filter((row) => row.status === 'pending')
    .reduce((sum, row) => sum + Number(row.amount_inr), 0);
  const approvedThisMonth = earnings
    .filter((row) => row.status === 'approved' && row.created_at >= monthStartIso())
    .reduce((sum, row) => sum + Number(row.amount_inr), 0);

  return {
    posts,
    followerCount: followerNow.count ?? 0,
    totalViews: posts.reduce((sum, post) => sum + post.view_count, 0),
    validViews: Number(validViews.data ?? 0),
    approvedEarningsInr,
    pendingEarningsInr,
    viewsGrowthPct: growthPct(viewsThisMonth.count ?? 0, viewsLastMonth.count ?? 0),
    earningsGrowthPct: growthPct(approvedThisMonth, approvedEarningsInr - approvedThisMonth),
    followersGrowthPct: growthPct(followerNow.count ?? 0, followerPrev.count ?? 0),
    followersGained: Math.max(0, (followerNow.count ?? 0) - (followerPrev.count ?? 0)),
  };
}

export async function fetchFollowerHistory(userId: string, days: 7 | 30 | 90): Promise<FollowerPoint[]> {
  const range = days as number;
  const since = new Date();
  since.setUTCDate(since.getUTCDate() - days);
  since.setUTCHours(0, 0, 0, 0);

  const { data, error } = await supabase
    .from('followers')
    .select('created_at')
    .eq('following_id', userId)
    .gte('created_at', since.toISOString())
    .order('created_at', { ascending: true });
  if (error) throw error;

  const events = (data ?? []).map((row) => new Date((row as { created_at: string }).created_at));
  const currentCount = await supabase
    .from('followers')
    .select('follower_id', { count: 'exact', head: true })
    .eq('following_id', userId);
  if (currentCount.error) throw currentCount.error;

  const points: FollowerPoint[] = [];
  const now = new Date();
  for (let i = range; i >= 0; i--) {
    const day = new Date(now);
    day.setUTCDate(day.getUTCDate() - i);
    day.setUTCHours(23, 59, 59, 999);
    const gained = events.filter((event) => event <= day).length;
    points.push({
      date: day.toISOString().slice(0, 10),
      count: (currentCount.count ?? 0) - (events.length - gained),
      isNow: i === 0,
    });
  }
  return points;
}

export async function fetchWithdrawals(userId: string): Promise<Withdrawal[]> {
  const { data, error } = await supabase
    .from('withdrawals')
    .select('id, amount_inr, method, destination, status, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(10);
  if (error) throw error;
  return (data ?? []) as Withdrawal[];
}

export async function requestWithdrawal(
  userId: string,
  amountInr: number,
  method: 'upi' | 'bank',
  destination: string
): Promise<Withdrawal> {
  const { data, error } = await supabase
    .from('withdrawals')
    .insert({ user_id: userId, amount_inr: amountInr, method, destination })
    .select('id, amount_inr, method, destination, status, created_at')
    .single();
  if (error) throw error;
  return data as Withdrawal;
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
