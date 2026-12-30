import {
  ArrowLeft, BadgeCheck, BarChart3, Crown, Eye, IndianRupee, Play, Plus, Settings,
  ShieldCheck, TrendingDown, TrendingUp, Trophy, Users, Wallet, Zap, Landmark,
  ChevronDown, ArrowRight, type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import Alert from '@/components/Alert';
import Avatar from '@/components/Avatar';
import Button from '@/components/Button';
import LoadingScreen from '@/components/LoadingScreen';
import {
  fetchCreatorStats, fetchFollowerHistory, fetchWithdrawals, requestWithdrawal,
  type CreatorPostStat, type FollowerPoint, type Withdrawal,
} from '@/lib/api/creatorDashboard';
import { fetchProfileByUsername } from '@/lib/api/profiles';
import { getErrorMessage } from '@/lib/errors';
import { navigate } from '@/lib/navigation';
import { useAsyncData } from '@/lib/useAsyncData';
import type { PublicProfile } from '@/lib/types';

type DashboardData = {
  profile: PublicProfile | null;
  stats: Awaited<ReturnType<typeof fetchCreatorStats>>;
  withdrawals: Withdrawal[];
};

const MIN_WITHDRAWAL_INR = 500;

async function loadDashboard(username: string): Promise<DashboardData> {
  const profile = await fetchProfileByUsername(username);
  if (!profile) throw new Error(`We could not find a profile for @${username}.`);
  const [stats, withdrawals] = await Promise.all([
    fetchCreatorStats(profile.id),
    fetchWithdrawals(profile.id),
  ]);
  return { profile, stats, withdrawals };
}

type CreatorDashboardPageProps = {
  username: string;
};

type RangeDays = 7 | 30 | 90;

export default function CreatorDashboardPage({ username }: CreatorDashboardPageProps) {
  const page = useAsyncData(`creator-dashboard:${username}`, () => loadDashboard(username));
  const [range, setRange] = useState<RangeDays>(7);
  const profileId = page.data?.profile?.id ?? null;
  const history = useAsyncData(
    `follower-history:${username}:${range}`,
    () => {
      if (!profileId) return Promise.resolve([] as FollowerPoint[]);
      return fetchFollowerHistory(profileId, range);
    },
    { skip: !profileId }
  );
  const [withdrawBusy, setWithdrawBusy] = useState(false);
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const [withdrawSuccess, setWithdrawSuccess] = useState<string | null>(null);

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

  const profile = page.data?.profile ?? null;
  const stats = page.data?.stats;
  const withdrawals = page.data?.withdrawals ?? [];
  const posts = stats?.posts ?? [];
  const topVideos = [...posts]
    .filter((post) => post.video_url)
    .sort((a, b) => b.view_count - a.view_count)
    .slice(0, 3);
  const displayName = profile?.full_name || profile?.username || username;
  const historyPoints = history.data ?? [];
  const historyGained = historyPoints.length >= 2
    ? Math.max(0, (historyPoints[historyPoints.length - 1]?.count ?? 0) - (historyPoints[0]?.count ?? 0))
    : 0;
  const historyBase = historyPoints[0]?.count ?? 0;
  const historyGrowthPct = historyBase > 0 ? (historyGained / historyBase) * 100 : null;
  const availableBalance = stats?.approvedEarningsInr ?? 0;
  const pendingEarnings = stats?.pendingEarningsInr ?? 0;

  async function handleWithdraw() {
    if (!profile || withdrawBusy) return;
    setWithdrawError(null);
    setWithdrawSuccess(null);
    if (availableBalance < MIN_WITHDRAWAL_INR) {
      setWithdrawError(`Minimum withdrawal is ₹${MIN_WITHDRAWAL_INR}. You need ₹${MIN_WITHDRAWAL_INR - availableBalance} more in approved earnings.`);
      return;
    }
    const destination = window.prompt('Enter your UPI ID or bank account reference for this payout:');
    if (!destination || !destination.trim()) return;
    const amountInput = window.prompt(`Amount to withdraw (available ₹${availableBalance.toLocaleString('en-IN')}):`, String(availableBalance));
    if (!amountInput) return;
    const amount = Number(amountInput);
    if (!Number.isFinite(amount) || amount < MIN_WITHDRAWAL_INR || amount > availableBalance) {
      setWithdrawError(`Enter an amount between ₹${MIN_WITHDRAWAL_INR} and ₹${availableBalance.toLocaleString('en-IN')}.`);
      return;
    }
    setWithdrawBusy(true);
    try {
      await requestWithdrawal(profile.id, amount, 'upi', destination.trim());
      setWithdrawSuccess('Withdrawal requested. It will appear in your history below.');
      page.setData((prev) =>
        prev
          ? {
              ...prev,
              withdrawals: [
                {
                  id: `local-${Date.now()}`,
                  amount_inr: String(amount),
                  method: 'upi',
                  destination: destination.trim(),
                  status: 'pending',
                  created_at: new Date().toISOString(),
                },
                ...prev.withdrawals,
              ],
            }
          : prev
      );
    } catch (err) {
      setWithdrawError(getErrorMessage(err, "Couldn't submit your withdrawal. Please try again."));
    } finally {
      setWithdrawBusy(false);
    }
  }

  return (
    <div className="min-h-[calc(100dvh-8rem)] space-y-6 lg:min-h-[calc(100dvh-4rem)]">
      <Header onBack={goBack} />

      <ProfileBanner profile={profile} displayName={displayName} username={username} />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard Icon={Eye} iconColor="text-neon-blue" label="Total views" value={(stats?.totalViews ?? 0).toLocaleString()} hint="All video views" growthPct={stats?.viewsGrowthPct ?? null} />
        <StatCard Icon={ShieldCheck} iconColor="text-cyan-300" label="Valid views" value={(stats?.validViews ?? 0).toLocaleString()} hint="Monetization-eligible" growthPct={null} />
        <StatCard Icon={IndianRupee} iconColor="text-amber-400" label="Total earnings" value={`₹${(stats?.approvedEarningsInr ?? 0).toLocaleString('en-IN')}`} hint="Approved earnings" growthPct={stats?.earningsGrowthPct ?? null} />
        <StatCard Icon={Users} iconColor="text-neon-purple" label="Followers" value={(stats?.followerCount ?? 0).toLocaleString()} hint="Current followers" growthPct={stats?.followersGrowthPct ?? null} />
      </section>

      <section className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <FollowersChart
            points={historyPoints}
            range={range}
            onRangeChange={setRange}
            loading={history.loading && historyPoints.length === 0}
            gained={historyGained}
            growthPct={historyGrowthPct}
            error={history.error}
            onRetry={history.reload}
          />
        </div>
        <div className="lg:col-span-2">
          <TopVideos videos={topVideos} />
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <WalletCard
            available={availableBalance}
            pending={pendingEarnings}
            busy={withdrawBusy}
            onWithdraw={() => void handleWithdraw()}
          />
          {withdrawError && <div className="mt-3"><Alert>{withdrawError}</Alert></div>}
          {withdrawSuccess && <div className="mt-3"><Alert>{withdrawSuccess}</Alert></div>}
        </div>
        <div className="lg:col-span-3">
          <WithdrawalDetails withdrawals={withdrawals} />
        </div>
      </section>
    </div>
  );
}

function Header({ onBack }: { onBack: () => void }) {
  return (
    <header className="relative overflow-hidden rounded-2xl border border-neon-purple/30 bg-ink-900/80 p-4 shadow-[0_0_30px_rgba(178,107,255,0.15)]">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-neon-purple/15 via-transparent to-neon-blue/15" aria-hidden />
      <div className="relative flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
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
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-ink-800/80 text-ink-100 backdrop-blur transition duration-200 hover:border-neon-purple/60 hover:text-white active:scale-95"
        >
          <Settings className="h-5 w-5" aria-hidden />
        </button>
      </div>
    </header>
  );
}

function ProfileBanner({ profile, displayName, username }: { profile: PublicProfile | null; displayName: string; username: string }) {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-neon-blue/25 bg-ink-900/80 p-5 shadow-[0_0_30px_rgba(23,195,255,0.12)]">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-neon-purple/10 via-transparent to-neon-blue/10" aria-hidden />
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
              <BadgeCheck className="h-5 w-5 shrink-0 text-neon-blue drop-shadow-[0_0_8px_rgba(23,195,255,0.9)]" aria-label="Verified" />
            )}
          </p>
          <p className="truncate text-sm text-ink-400">@{profile?.username ?? username}</p>
          <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-neon-purple/40 bg-neon-purple/10 px-3 py-1 text-xs font-medium text-neon-purple-soft">
            <BarChart3 className="h-3.5 w-3.5" aria-hidden />
            Content Creator | Dream Big 🚀
          </span>
        </div>
      </div>
      <button
        type="button"
        onClick={() => navigate(`/u/${profile?.username ?? username}`)}
        className="relative mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-neon-purple to-neon-blue px-4 py-3 text-sm font-semibold text-ink-950 shadow-lg shadow-neon-purple/30 transition duration-200 hover:brightness-110 active:scale-[0.98]"
      >
        View Profile →
      </button>
    </section>
  );
}

function StatCard({ Icon, iconColor, label, value, hint, growthPct }: { Icon: LucideIcon; iconColor: string; label: string; value: string; hint: string; growthPct: number | null }) {
  const up = (growthPct ?? 0) >= 0;
  return (
    <div className="relative overflow-hidden rounded-2xl border border-neon-purple/20 bg-ink-900/80 p-4 transition duration-200 hover:border-neon-purple/50 hover:shadow-[0_0_24px_rgba(178,107,255,0.2)]">
      <div className="pointer-events-none absolute -right-6 -top-6 h-16 w-16 rounded-full bg-neon-purple/10 blur-2xl" aria-hidden />
      <div className="flex items-start justify-between gap-2">
        <Icon className={`h-5 w-5 shrink-0 ${iconColor} drop-shadow-[0_0_8px_currentColor]`} aria-hidden />
        {growthPct !== null && (
          <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${up ? 'bg-emerald-400/10 text-emerald-300' : 'bg-rose-500/10 text-rose-300'}`}>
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

function FollowersChart({
  points, range, onRangeChange, loading, gained, growthPct, error, onRetry,
}: {
  points: FollowerPoint[];
  range: RangeDays;
  onRangeChange: (next: RangeDays) => void;
  loading: boolean;
  gained: number;
  growthPct: number | null;
  error: string | null;
  onRetry: () => void;
}) {
  const width = 320;
  const height = 120;
  const maxCount = Math.max(...points.map((point) => point.count), 1);
  const minCount = Math.min(...points.map((point) => point.count), 0);
  const span = Math.max(maxCount - minCount, 1);
  const coordinates = points.map((point, index) => {
    const x = points.length > 1 ? (index / (points.length - 1)) * width : width / 2;
    const y = height - ((point.count - minCount) / span) * (height - 16) - 8;
    return { x, y, point };
  });
  const path = coordinates.map((coordinate, index) => `${index === 0 ? 'M' : 'L'}${coordinate.x.toFixed(1)},${coordinate.y.toFixed(1)}`).join(' ');
  const areaPath = coordinates.length > 0 ? `${path} L${width},${height} L0,${height} Z` : '';
  const labelIndices = [0, Math.floor((points.length - 1) / 2), points.length - 1].filter((value, index, list) => list.indexOf(value) === index);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-neon-purple/25 bg-ink-900/80 p-5 shadow-[0_0_24px_rgba(178,107,255,0.15)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
            <TrendingUp className="h-4 w-4 text-neon-purple drop-shadow-[0_0_8px_rgba(178,107,255,0.8)]" aria-hidden />
            Followers Growth
          </h2>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-white">
            +{gained.toLocaleString()}{' '}
            {growthPct !== null && (
              <span className="text-sm font-medium text-emerald-300">+{growthPct.toFixed(1)}%</span>
            )}
          </p>
        </div>
        <label className="relative">
          <span className="sr-only">Time range</span>
          <select
            value={range}
            onChange={(event) => onRangeChange(Number(event.target.value) as RangeDays)}
            className="appearance-none rounded-xl border border-white/15 bg-ink-800/80 py-2 pl-3 pr-8 text-xs text-ink-100 transition hover:border-neon-purple/60 focus:outline-none"
          >
            <option value={7}>Last 7 Days</option>
            <option value={30}>Last 30 Days</option>
            <option value={90}>Last 90 Days</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" aria-hidden />
        </label>
      </div>

      {error ? (
        <div className="mt-4 space-y-3">
          <Alert>{error}</Alert>
          <Button variant="secondary" onClick={onRetry}>Try again</Button>
        </div>
      ) : loading ? (
        <div className="mt-4 flex h-32 items-center justify-center">
          <LoadingScreen label="Loading chart" inline />
        </div>
      ) : points.length < 2 ? (
        <p className="mt-4 text-sm text-ink-400">Not enough follower history yet.</p>
      ) : (
        <>
          <svg viewBox={`0 0 ${width} ${height}`} className="mt-4 h-32 w-full" role="img" aria-label="Followers growth chart">
            <defs>
              <linearGradient id="followerLine" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#b26bff" />
                <stop offset="100%" stopColor="#17c3ff" />
              </linearGradient>
              <linearGradient id="followerArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#b26bff" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#b26bff" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={areaPath} fill="url(#followerArea)" />
            <path d={path} fill="none" stroke="url(#followerLine)" strokeWidth="2.5" strokeLinecap="round" />
            {coordinates.map((coordinate) => (
              <circle key={coordinate.point.date} cx={coordinate.x} cy={coordinate.y} r={coordinate.point.isNow ? 4 : 2} fill={coordinate.point.isNow ? '#17c3ff' : '#b26bff'} />
            ))}
            {coordinates.length > 0 && (
              <text x={coordinates[coordinates.length - 1].x - 26} y={Math.max(10, coordinates[coordinates.length - 1].y - 8)} fill="#8ae4ff" fontSize="10" fontWeight="600">
                {maxCount.toLocaleString()}
              </text>
            )}
          </svg>
          <div className="mt-1 flex justify-between text-[10px] text-ink-500">
            {labelIndices.map((index) => (
              <span key={index}>{points[index]?.date.slice(5)}</span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function TopVideos({ videos }: { videos: CreatorPostStat[] }) {
  const medals = ['text-amber-300', 'text-ink-200', 'text-orange-300'];
  return (
    <div className="relative overflow-hidden rounded-2xl border border-neon-blue/25 bg-ink-900/80 p-5 shadow-[0_0_24px_rgba(23,195,255,0.12)]">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
        <Trophy className="h-4 w-4 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.8)]" aria-hidden />
        Top Performing Videos
      </h2>
      {videos.length === 0 ? (
        <p className="mt-4 text-sm text-ink-400">No video reels yet — publish one to see your top performers here.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {videos.map((video, index) => (
            <li key={video.id}>
              <button
                type="button"
                onClick={() => navigate(`/reels?reel=${video.id}`)}
                className="group flex w-full items-center gap-3 rounded-xl border border-white/10 bg-ink-800/50 p-2.5 text-left transition duration-200 hover:border-neon-blue/50"
              >
                <span className="relative block h-14 w-20 shrink-0 overflow-hidden rounded-lg bg-black">
                  <video src={video.video_url ?? undefined} className="h-full w-full object-cover" muted playsInline preload="metadata" />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/30 transition group-hover:bg-black/10">
                    <Play className="h-5 w-5 fill-white text-white" aria-hidden />
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-white">{video.body.replace(/\s+/g, ' ').trim() || 'Untitled reel'}</span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-400">
                    <Trophy className={`h-3 w-3 ${medals[index] ?? medals[2]}`} aria-hidden />
                    {index + 1} · {video.view_count.toLocaleString()} views
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {videos.length > 0 && (
        <button
          type="button"
          onClick={() => navigate('/reels')}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-neon-purple/40 bg-neon-purple/10 px-4 py-2.5 text-xs font-semibold text-neon-purple-soft transition duration-200 hover:bg-neon-purple/20 active:scale-[0.98]"
        >
          View All
        </button>
      )}
    </div>
  );
}

function WalletCard({ available, pending, busy, onWithdraw }: { available: number; pending: number; busy: boolean; onWithdraw: () => void }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-neon-purple/30 bg-gradient-to-br from-neon-purple/15 via-ink-900/90 to-neon-blue/10 p-5 shadow-[0_0_30px_rgba(178,107,255,0.25)]">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
        <Wallet className="h-4 w-4 text-neon-purple" aria-hidden />
        Creator Wallet
      </h2>
      <p className="mt-1 text-xs uppercase tracking-wider text-ink-400">Available Balance</p>
      <p className="mt-0.5 text-3xl font-semibold tabular-nums text-white">₹{available.toLocaleString('en-IN')}</p>
      <p className="mt-3 text-xs text-ink-300">
        Pending earnings: <span className="font-semibold text-amber-300">₹{pending.toLocaleString('en-IN')}</span>
      </p>
      <button
        type="button"
        onClick={onWithdraw}
        disabled={busy}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-neon-purple to-neon-blue px-4 py-3 text-sm font-semibold text-ink-950 shadow-lg shadow-neon-purple/30 transition duration-200 hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
      >
        <Landmark className="h-4 w-4" aria-hidden />
        {busy ? 'Submitting…' : 'Withdraw Money'}
        {!busy && <ArrowRight className="h-4 w-4" aria-hidden />}
      </button>
    </div>
  );
}

function WithdrawalDetails({ withdrawals }: { withdrawals: Withdrawal[] }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-neon-blue/25 bg-ink-900/80 p-5 shadow-[0_0_24px_rgba(23,195,255,0.12)]">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
          <Landmark className="h-4 w-4 text-neon-blue" aria-hidden />
          Withdrawal Details
        </h2>
        <span className="rounded-full border border-white/15 bg-ink-800/70 px-2.5 py-1 text-[11px] font-medium text-ink-300">
          Minimum Withdrawal: ₹500
        </span>
      </div>
      {withdrawals.length === 0 ? (
        <p className="mt-4 text-sm text-ink-400">No withdrawals yet. Approved earnings can be withdrawn once you have at least ₹500.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {withdrawals.slice(0, 4).map((withdrawal) => (
            <li key={withdrawal.id} className="flex items-center gap-3 rounded-xl border border-white/10 bg-ink-800/50 p-3">
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${withdrawal.status === 'completed' ? 'bg-emerald-400/15 text-emerald-300' : 'bg-amber-400/15 text-amber-300'}`}>
                {withdrawal.status === 'completed' ? '✓' : '…'}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-white">₹{Number(withdrawal.amount_inr).toLocaleString('en-IN')}</span>
                <span className="block text-xs text-ink-400">
                  {withdrawal.method === 'upi' ? 'UPI' : 'Bank Account'} · {withdrawal.destination}
                </span>
              </span>
              <time dateTime={withdrawal.created_at} className="shrink-0 text-[11px] text-ink-500">
                {new Date(withdrawal.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
              </time>
            </li>
          ))}
        </ul>
      )}
      {withdrawals.length > 0 && (
        <button
          type="button"
          onClick={() => window.alert('Full withdrawal history is shown above. Older entries appear here as they accumulate.')}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-neon-blue/40 bg-neon-blue/10 px-4 py-2.5 text-xs font-semibold text-neon-blue-soft transition duration-200 hover:bg-neon-blue/20 active:scale-[0.98]"
        >
          View Full History
        </button>
      )}
    </div>
  );
}
