import { ArrowLeft, BarChart3, Eye, Film, Grid3x3, Heart, Image as ImageIcon, MessageCircle, Users } from 'lucide-react';
import Alert from '@/components/Alert';
import Button from '@/components/Button';
import LoadingScreen from '@/components/LoadingScreen';
import { fetchCreatorStats } from '@/lib/api/creatorDashboard';
import { getErrorMessage } from '@/lib/errors';
import { navigate } from '@/lib/navigation';
import { useAsyncData } from '@/lib/useAsyncData';
import type { CreatorPostStat } from '@/lib/api/creatorDashboard';

type CreatorDashboardPageProps = {
  username: string;
};

export default function CreatorDashboardPage({ username }: CreatorDashboardPageProps) {
  const stats = useAsyncData(`creator-dashboard:${username}`, () => fetchCreatorStats(username));

  function goBack() {
    if (window.history.length > 1) window.history.back();
    else navigate(`/u/${username}`);
  }

  if (stats.loading && !stats.data) return <LoadingScreen label="Loading dashboard" />;

  if (stats.error) {
    return (
      <div className="space-y-4">
        <Alert>{stats.error}</Alert>
        <Button variant="secondary" onClick={stats.reload}>
          Try again
        </Button>
      </div>
    );
  }

  const posts = stats.data?.posts ?? [];
  const followerCount = stats.data?.followerCount ?? 0;
  const totalPosts = posts.length;
  const reelCount = posts.filter((post) => post.video_url).length;
  const totalViews = posts.reduce((sum, post) => sum + post.view_count, 0);
  const totalLikes = posts.reduce((sum, post) => sum + post.like_count, 0);
  const totalComments = posts.reduce((sum, post) => sum + post.comment_count, 0);
  const totalEngagement = totalLikes + totalComments;
  const engagementRate = totalViews > 0 ? (totalEngagement / totalViews) * 100 : 0;
  const topPosts = [...posts].sort((a, b) => b.view_count - a.view_count).slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={goBack}
          aria-label="Back to profile"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-ink-900/70 text-ink-100 backdrop-blur transition duration-200 hover:border-neon-purple/60 hover:text-white active:scale-95"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </button>
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-white">
            <BarChart3 className="h-6 w-6 text-neon-purple" aria-hidden />
            Creator Dashboard
          </h1>
          <p className="text-sm text-ink-400">@{username}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatCard Icon={Users} label="Followers" value={followerCount.toLocaleString()} accent="from-neon-purple to-neon-blue" />
        <StatCard Icon={Grid3x3} label="Recent posts" value={totalPosts.toLocaleString()} accent="from-neon-blue to-emerald-400" />
        <StatCard Icon={Film} label="Reels" value={reelCount.toLocaleString()} accent="from-fuchsia-500 to-neon-purple" />
        <StatCard Icon={Eye} label="Total views" value={totalViews.toLocaleString()} accent="from-emerald-400 to-cyan-400" />
        <StatCard Icon={Heart} label="Likes" value={totalLikes.toLocaleString()} accent="from-rose-500 to-fuchsia-500" />
        <StatCard Icon={MessageCircle} label="Comments" value={totalComments.toLocaleString()} accent="from-amber-400 to-rose-500" />
      </div>

      <section className="card p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-300">Engagement rate</h2>
        <div className="mt-3 flex items-end gap-3">
          <p className="text-4xl font-semibold tabular-nums text-white">{engagementRate.toFixed(1)}%</p>
          <p className="pb-1 text-xs text-ink-400">
            {totalEngagement.toLocaleString()} likes + comments / {totalViews.toLocaleString()} views
          </p>
        </div>
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-ink-800" role="presentation">
          <div
            className="h-full rounded-full bg-gradient-to-r from-neon-purple to-neon-blue transition-all duration-500"
            style={{ width: `${Math.min(100, Math.max(engagementRate > 0 ? 4 : 0, engagementRate))}%` }}
          />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="px-1 text-sm font-semibold uppercase tracking-wider text-ink-300">Top posts by views</h2>
        {posts.length === 0 ? (
          <div className="card p-8 text-center">
            <p className="text-sm text-ink-300">You haven&apos;t posted anything yet. Share your first post to see stats here.</p>
          </div>
        ) : (
          topPosts.map((post, index) => <TopPostRow key={post.id} post={post} rank={index + 1} />)
        )}
      </section>
    </div>
  );
}

function StatCard({
  Icon,
  label,
  value,
  accent,
}: {
  Icon: typeof Eye;
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <div className="card p-4 transition duration-200 hover:ring-1 hover:ring-neon-purple/40">
      <span className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${accent} text-ink-950`}>
        <Icon className="h-4.5 w-4.5" aria-hidden />
      </span>
      <p className="mt-3 text-xs uppercase tracking-wider text-ink-400">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums text-white">{value}</p>
    </div>
  );
}

function TopPostRow({ post, rank }: { post: CreatorPostStat; rank: number }) {
  const preview = post.body.replace(/\s+/g, ' ').trim() || 'Untitled post';
  return (
    <div className="card flex items-center gap-4 p-4">
      <span className="w-6 shrink-0 text-center text-sm font-semibold tabular-nums text-neon-purple">{rank}</span>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-800 text-ink-300">
        {post.video_url ? <Film className="h-5 w-5" aria-hidden /> : <ImageIcon className="h-5 w-5" aria-hidden />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-white">{preview}</p>
        <p className="text-xs text-ink-400">
          {post.view_count.toLocaleString()} views · {post.like_count.toLocaleString()} likes ·{' '}
          {post.comment_count.toLocaleString()} comments
        </p>
      </div>
    </div>
  );
}
