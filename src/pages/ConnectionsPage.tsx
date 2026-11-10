import { useState, useEffect, type ReactNode } from 'react';
import { ArrowLeft, Search as SearchIcon, X } from 'lucide-react';
import Alert from '@/components/Alert';
import LoadingScreen from '@/components/LoadingScreen';
import Link from '@/components/Link';
import ProfileRow from '@/components/profile/ProfileRow';
import { fetchConnections, type ConnectionTab } from '@/lib/api/connections';
import { fetchProfileByUsername, fetchSocialCounts } from '@/lib/api/profiles';
import { fetchFollowingIds } from '@/lib/api/search';
import { navigate } from '@/lib/navigation';
import { useAsyncData } from '@/lib/useAsyncData';
import type { ProfileSummary, Profile, PublicProfile, SocialCounts } from '@/lib/types';

type ConnectionsPageProps = {
  username: string;
  tab: ConnectionTab;
  viewer: Profile;
};

type ConnectionsData = {
  profile: PublicProfile;
  counts: SocialCounts;
  users: ProfileSummary[];
  followingIds: string[];
};

async function loadConnections(username: string, tab: ConnectionTab, viewerId: string): Promise<ConnectionsData | null> {
  const profile = await fetchProfileByUsername(username);
  if (!profile) return null;
  const [counts, users] = await Promise.all([fetchSocialCounts(profile.id), fetchConnections(profile.id, tab)]);
  const followingIds = [...(await fetchFollowingIds(viewerId, users.map((user) => user.id)))];
  return { profile, counts, users, followingIds };
}

function matchesQuery(user: ProfileSummary, query: string): boolean {
  if (!query) return true;
  return (
    user.username.toLowerCase().includes(query) ||
    (user.full_name ?? '').toLowerCase().includes(query)
  );
}

export default function ConnectionsPage({ username, tab, viewer }: ConnectionsPageProps) {
  const key = `connections:${username.toLowerCase()}:${tab}:${viewer.id}`;
  const page = useAsyncData(key, () => loadConnections(username, tab, viewer.id));
  const [query, setQuery] = useState('');
  const [following, setFollowing] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    if (!page.data) return;
    setFollowing(new Set(page.data.followingIds));
  }, [page.data]);

  function updateFollowing(targetId: string, next: boolean) {
    setFollowing((prev) => {
      const copy = new Set(prev);
      if (next) copy.add(targetId);
      else copy.delete(targetId);
      return copy;
    });
  }

  const profilePath = `/u/${username.toLowerCase()}`;

  if (page.loading && !page.data) return <LoadingScreen label="Loading connections" />;

  if (page.error) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <BackHeader onBack={() => navigate(profilePath)} />
        <Alert>{page.error}</Alert>
      </div>
    );
  }

  if (!page.data) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <BackHeader onBack={() => navigate('/search')} />
        <div className="card p-8 text-center">
          <p className="font-semibold text-white">Profile not found</p>
          <p className="mt-2 text-sm text-ink-300">This account may have been removed or the link is incorrect.</p>
        </div>
      </div>
    );
  }

  const { profile, counts, users } = page.data;
  const normalizedQuery = query.trim().toLowerCase();
  const visible = users.filter((user) => matchesQuery(user, normalizedQuery));
  const displayName = profile.full_name || profile.username;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <BackHeader onBack={() => navigate(profilePath)} />

      <header className="animate-fade-up">
        <h1 className="text-2xl font-semibold tracking-tight text-white">{displayName}</h1>
        <p className="mt-1 text-sm text-ink-400">@{profile.username}</p>
      </header>

      <div role="tablist" aria-label="Connections" className="grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-ink-850/60 p-1.5 animate-fade-up">
        <TabLink active={tab === 'followers'} to={`${profilePath}/followers`} label="Followers" count={counts.followers} />
        <TabLink active={tab === 'following'} to={`${profilePath}/following`} label="Following" count={counts.following} />
      </div>

      <label className="relative block animate-fade-up">
        <span className="sr-only">Search by username or name</span>
        <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by username or name"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          className="field-input pl-11 pr-10"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-ink-400 transition hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        )}
      </label>

      {users.length === 0 ? (
        <EmptyState>
          {tab === 'followers' ? 'No followers yet. Share your profile to get your first follower.' : 'Not following anyone yet.'}
        </EmptyState>
      ) : visible.length === 0 ? (
        <EmptyState>No matches for &ldquo;{query.trim()}&rdquo;.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {visible.map((user) => (
            <ProfileRow
              key={user.id}
              profile={user}
              viewerId={viewer.id}
              isFollowing={following.has(user.id)}
              onFollowChange={(next) => updateFollowing(user.id, next)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function BackHeader({ onBack }: { onBack: () => void }) {
  return (
    <button
      type="button"
      onClick={onBack}
      aria-label="Go back"
      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-ink-800/70 text-ink-100 transition hover:border-neon-purple/60 hover:text-white"
    >
      <ArrowLeft className="h-5 w-5" aria-hidden />
    </button>
  );
}

function TabLink({ active, to, label, count }: { active: boolean; to: string; label: string; count: number }) {
  return (
    <Link
      to={to}
      role="tab"
      aria-selected={active}
      className={`flex flex-col items-center rounded-xl px-4 py-2.5 text-sm font-semibold transition duration-200 ${
        active
          ? 'bg-gradient-to-r from-neon-purple to-neon-blue text-ink-950 shadow-lg shadow-neon-purple/20'
          : 'text-ink-300 hover:bg-white/5 hover:text-white'
      }`}
    >
      <span>{label}</span>
      <span className="text-xs font-medium tabular-nums opacity-80">{count.toLocaleString()}</span>
    </Link>
  );
}

function EmptyState({ children }: { children: ReactNode }) {
  return <div className="card p-8 text-center text-sm text-ink-300 animate-fade-up">{children}</div>;
}
