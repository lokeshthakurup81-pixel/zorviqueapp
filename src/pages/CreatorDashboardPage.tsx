import { ArrowLeft, BadgeCheck, BarChart3, Crown, Eye, IndianRupee, Settings, ShieldCheck, TrendingDown, TrendingUp, Users, Zap, type LucideIcon } from 'lucide-react';
import Alert from '@/components/Alert';
import Avatar from '@/components/Avatar';
import Button from '@/components/Button';
import LoadingScreen from '@/components/LoadingScreen';
import { fetchCreatorStats } from '@/lib/api/creatorDashboard';
import { fetchProfileByUsername } from '@/lib/api/profiles';
import { getErrorMessage } from '@/lib/errors';
import { navigate } from '@/lib/navigation';
import { useAsyncData } from '@/lib/useAsyncData';
import type { PublicProfile } from '@/lib/types';
import type { CreatorPostStat, CreatorStats } from '@/lib/api/creatorDashboard';

type DashboardData = {
  profile: PublicProfile | null;
  stats: CreatorStats | null;
};

async function loadDashboard(username: string): Promise<DashboardData> {
  const profile = await fetchProfileByUsername(username);
  // Stats queries filter on the profile's UUID, not the username string.
  const stats = profile ? await fetchCreatorStats(profile.id) : null;
  return { profile, stats };
}

type CreatorDashboardPageProps = {
  username: string;
};

export default function CreatorDashboardPage({ username }: CreatorDashboardPageProps) {
  const page = useAsyncData(`creator-dashboard:${username}`, () => loadDashboard(username));

  function goBack() {
    if (window.history.length > 1) window.history.back();
    else navigate(`/u/${username}`);
  }

  if (page.loading && !page.data) return <LoadingScreen label="Loading dashboard" />;

  if (page.error) {
    return (
      <div className="space-y-4">
        <Alert>{page.error}</Alert>
        <Button variant="secondary" onClick={page.reload}>
          Try again
        </Button>
      </div>
    );
  }

  if (!page.data?.stats) {
    return (
      <div className="card p-10 text-center">
        <p className="text-lg font-semibold text-white">Profile not found</p>
        <p className="mt-2 text-sm text-ink-300">We could not find dashboard data for @{username}.</p>
      </div>
    );
  }

  const profile = page.data?.profile ?? null;
  const posts = page.data?.stats.posts ?? [];
  const stats = page.data?.stats;
  const totalLikes = posts.reduce((sum, post) => sum + post.like_count, 0);
  const totalComments = posts.reduce((sum, post) => sum + post.comment_count, 0);
  const topPosts = [...posts].sort((a, b) => b.view_count - a.view_count).slice(0, 5);
  const displayName = profile?.full_name || profile?.username || username;

  return (
    <div className="min-h-[calc(100dvh-8rem)] space-y-6 lg:min-h-[calc(100dvh-4rem)]">
      <header className="relative overflow-hidden rounded-2xl border border-neon-purple/30 bg-ink-900/80 p-4 shadow-[0_0_30px_rgba(178,107,255,0.15)]">
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-neon-purple/15 via-transparent to-neon-blue/15"
          aria-hidden
        />
        <div className="relative flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={goBack}
            aria-label="Back"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-ink-800/80 text-ink-100 backdrop-blur transition duration-200 hover:border-neon-purple/60 hover:text-white active:scale-95"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden />
          </button>

          <div className="flex min-w-0 flex-1 flex-col items-center">
            <span className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-neon-purple to-neon-blue text-ink-950 shadow-[0_0_14px_rgba(178,107,255,0.6)]">
                <Zap className="h-4 w-4" aria-hidden />
              </span>
              <span className="text-sm font-bold tracking-[0.25em] text-white">ZORVIQUE</span>
            </span>
            <h1 className="mt-1.5 flex items-center gap-1.5 text-base font-semibold text-white">
              Creator Dashboard
              <Crown className="h-4 w-4 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.8)]" aria-hidden />
            </h1>
          </div>

          <button
            type="button"
            onClick={() => navigate('/settings')}
            aria-label="Settings"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-ink-800/80 text-ink-100 backdrop-blur transition duration-200 hover:border-neon-purple/60 hover:text-white hover:[&>svg]:rotate-90 active:scale-95"
          >
            <Settings className="h-5 w-5 transition-transform duration-300" aria-hidden />
          </button>
        </div>
      </header>

      <section className="relative overflow-hidden rounded-2xl border border-neon-blue/25 bg-ink-900/80 p-5 shadow-[0_0_30px_rgba(23,195,255,0.12)]">
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-neon-purple/10 via-transparent to-neon-blue/10"
          aria-hidden
        />
        <div className="relative flex items-center gap-4">
          <span className="rounded-full bg-gradient-to-br from-neon-purple to-neon-blue p-[2px] shadow-[0_0_18px_rgba(178,107,255,0.45)]">
            <span className="block rounded-full bg-ink-900 p-[2px]">
              <Avatar name={displayName} src={profile?.avatar_url ?? null} size="lg" />
            </span>
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 truncate text-lg font-semibold text-white">
              {displayName}
              {profile?.is_verified && (
                <BadgeCheck
                  className="h-5 w-5 shrink-0 text-neon-blue drop-shadow-[0_0_8px_rgba(23,195,255,0.9)]"
                  aria-label="Verified"
                />
              )}
            </p>
            <p className="truncate text-sm text-ink-400">@{profile?.username ?? username}</p>
            <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-neon-purple/40 bg-neon-purple/10 px-3 py-1 text-xs font-medium text-neon-purple-soft">
              <BarChart3 className="h-3.5 w-3.5" aria-hidden />
              Content Creator
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate(`/u/${profile?.username ?? username}`)}
          className="relative mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-neon-purple to-neon-blue px-4 py-3 text-sm font-semibold text-ink-950 shadow-lg shadow-neon-purple/30 transition duration-200 hover:brightness-110 active:scale-[0.98]"
        >
          View Profile
        </button>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <AnalyticsCard
          Icon={Eye}
          iconColor="text-neon-blue"
          label="Total views"
          value={(stats?.totalViews ?? 0).toLocaleString()}
          hint="All video views"
          growthPct={stats?.viewsGrowthPct ?? null}
        />
        <AnalyticsCard
          Icon={ShieldCheck}
          iconColor="text-emerald-400"
          label="Valid views"
          value={(stats?.validViews ?? 0).toLocaleString()}
          hint="Monetization-eligible"
          growthPct={null}
        />
        <AnalyticsCard
          Icon={IndianRupee}
          iconColor="text-amber-400"
          label="Total earnings"
          value={`₹${(stats?.approvedEarningsInr ?? 0).toLocaleString('en-IN')}`}
          hint="Approved earnings"
          growthPct={stats?.earningsGrowthPct ?? null}
        />
        <AnalyticsCard
          Icon={Users}
          iconColor="text-neon-purple"
          label="Followers"
          value={(stats?.followerCount ?? 0).toLocaleString()}
          hint="Current followers"
          growthPct={stats?.followersGrowthPct ?? null}
        />
      </section>

      <section className="space-y-3">
        <h2 className="px-1 text-sm font-semibold uppercase tracking-wider text-ink-300">Top posts by views</h2>
        {posts.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-ink-900/70 p-8 text-center">
            <p className="text-sm text-ink-300">You haven&apos;t posted anything yet. Share your first post to see stats here.</p>
          </div>
        ) : (
          topPosts.map((post, index) => <TopPostRow key={post.id} post={post} rank={index + 1} />)
        )}
      </section>
    </div>
  );
}

function AnalyticsCard({
  Icon,
  iconColor,
  label,
  value,
  hint,
  growthPct,
}: {
  Icon: LucideIcon;
  iconColor: string;
  label: string;
  value: string;
  hint: string;
  growthPct: number | null;
}) {
  const up = (growthPct ?? 0) >= 0;
  return (
    <div className="relative overflow-hidden rounded-2xl border border-neon-purple/20 bg-ink-900/80 p-4 transition duration-200 hover:border-neon-purple/50 hover:shadow-[0_0_24px_rgba(178,107,255,0.2)]">
      <div className="pointer-events-none absolute -right-6 -top-6 h-16 w-16 rounded-full bg-neon-purple/10 blur-2xl" aria-hidden />
      <div className="flex items-start justify-between gap-2">
        <Icon className={`h-5 w-5 shrink-0 ${iconColor} drop-shadow-[0_0_8px_currentColor]`} aria-hidden />
        {growthPct !== null && (
          <span
            className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
              up ? 'bg-emerald-400/10 text-emerald-300' : 'bg-rose-500/10 text-rose-300'
            }`}
          >
            {up ? <TrendingUp className="h-3 w-3" aria-hidden /> : <TrendingDown className="h-3 w-3" aria-hidden />}
            {Math.abs(growthPct).toFixed(1)}%
          </span>
        )}
      </div>
      <p className="mt-2 text-xs uppercase tracking-wider text-ink-400">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums text-white">{value}</p>
      <p className="mt-0.5 text-[11px] text-ink-500">{hint}</p>
    </div>
  );
}

function TopPostRow({ post, rank }: { post: CreatorPostStat; rank: number }) {
  const preview = post.body.replace(/\s+/g, ' ').trim() || 'Untitled post';
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-ink-900/70 p-4 transition duration-200 hover:border-neon-blue/40">
      <span className="w-6 shrink-0 text-center text-sm font-semibold tabular-nums text-neon-purple">{rank}</span>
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
