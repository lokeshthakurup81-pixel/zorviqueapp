import { BarChart3, CalendarDays, Globe, Pencil, Settings } from 'lucide-react';
import Avatar from '@/components/Avatar';
import Link from '@/components/Link';
import { navigate } from '@/lib/navigation';
import { formatJoinDate, formatWebsite } from '@/lib/format';
import type { PublicProfile, SocialCounts } from '@/lib/types';
import FollowButton from '@/components/profile/FollowButton';
import MessageButton from '@/components/profile/MessageButton';

type ProfileHeaderProps = {
  profile: PublicProfile;
  counts: SocialCounts;
  viewerId: string;
  isFollowing: boolean;
  onFollowChange: (next: boolean) => void;
};

export default function ProfileHeader({ profile, counts, viewerId, isFollowing, onFollowChange }: ProfileHeaderProps) {
  const isOwn = profile.id === viewerId;
  const displayName = profile.full_name || profile.username;

  return (
    <section className="card relative overflow-hidden animate-fade-up">
      <div className="h-28 bg-gradient-to-r from-neon-purple/30 via-ink-800 to-neon-blue/30" aria-hidden />
      {isOwn && (
        <Link
          to="/settings"
          aria-label="Settings"
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-ink-900/70 text-ink-100 backdrop-blur transition hover:border-neon-purple/60 hover:text-white hover:[&>svg]:rotate-90"
        >
          <Settings className="h-5 w-5 transition-transform duration-300" aria-hidden />
        </Link>
      )}
      <div className="-mt-12 space-y-5 px-6 pb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="rounded-full ring-4 ring-ink-900">
            <Avatar name={displayName} src={profile.avatar_url} size="xl" />
          </div>
          {isOwn ? (
            <Link
              to="/profile/edit"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-ink-800/70 px-4 py-2.5 text-sm font-medium text-ink-100 transition hover:border-neon-purple/60 hover:bg-ink-700"
            >
              <Pencil className="h-4 w-4" aria-hidden />
              Edit profile
            </Link>
          ) : (
            <div className="flex flex-wrap items-start gap-2">
              <MessageButton targetId={profile.id} />
              <FollowButton
                viewerId={viewerId}
                targetId={profile.id}
                isFollowing={isFollowing}
                onChange={onFollowChange}
              />
            </div>
          )}
        </div>

        <div className="space-y-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">{displayName}</h1>
            <p className="text-sm text-ink-400">@{profile.username}</p>
          </div>
          {profile.bio && <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-ink-200">{profile.bio}</p>}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-400">
            {profile.website && (
              <a
                href={profile.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-neon-blue transition hover:text-neon-blue-soft hover:underline"
              >
                <Globe className="h-4 w-4" aria-hidden />
                {formatWebsite(profile.website)}
              </a>
            )}
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-4 w-4" aria-hidden />
              Joined {formatJoinDate(profile.created_at)}
            </span>
          </div>
        </div>

        <dl className="grid grid-cols-3 gap-3 border-t border-white/10 pt-5">
          <Stat label="Posts" value={counts.posts} />
          <Stat label="Followers" value={counts.followers} to={`/u/${profile.username}/followers`} />
          <Stat label="Following" value={counts.following} to={`/u/${profile.username}/following`} />
        </dl>

        {isOwn && (
          <button
            type="button"
            onClick={() => navigate(`/u/${profile.username}/dashboard`)}
            className="group relative flex w-full items-center justify-between gap-3 overflow-hidden rounded-2xl bg-gradient-to-r from-neon-purple via-[#8b5cf6] to-neon-blue p-[1.5px] text-left shadow-lg shadow-neon-purple/25 transition duration-200 hover:shadow-neon-purple/50 active:scale-[0.99]"
          >
            <span className="flex w-full items-center justify-between gap-3 rounded-[calc(1rem-1px)] bg-ink-900/85 px-5 py-4 backdrop-blur transition duration-300 group-hover:bg-ink-900/60">
              <span className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-neon-purple to-neon-blue text-ink-950">
                  <BarChart3 className="h-5 w-5" aria-hidden />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-white">Creator Dashboard</span>
                  <span className="block text-xs text-ink-300">Views, likes and engagement insights</span>
                </span>
              </span>
              <span
                className="h-2 w-2 rounded-full bg-neon-blue shadow-[0_0_10px_rgba(23,195,255,0.9)] transition duration-300 group-hover:scale-125"
                aria-hidden
              />
            </span>
          </button>
        )}
      </div>
    </section>
  );
}

function Stat({ label, value, to }: { label: string; value: number; to?: string }) {
  const content = (
    <>
      <dt className="text-xs uppercase tracking-wider text-ink-400">{label}</dt>
      <dd className="mt-1 text-xl font-semibold tabular-nums text-white">{value.toLocaleString()}</dd>
    </>
  );
  if (!to) return <div className="rounded-xl bg-ink-850/60 px-3 py-3 text-center">{content}</div>;
  return (
    <div className="group relative rounded-xl bg-ink-850/60 px-3 py-3 text-center transition duration-200 hover:bg-ink-800 hover:ring-1 hover:ring-neon-purple/50 focus-within:ring-1 focus-within:ring-neon-purple/50">
      {content}
      <Link to={to} aria-label={`View ${label.toLowerCase()}`} className="absolute inset-0 rounded-xl focus:outline-none">
        <span className="sr-only">{label}</span>
      </Link>
    </div>
  );
}
