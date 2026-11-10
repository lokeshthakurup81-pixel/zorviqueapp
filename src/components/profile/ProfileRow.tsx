import { X } from 'lucide-react';
import Avatar from '@/components/Avatar';
import Link from '@/components/Link';
import FollowButton from '@/components/profile/FollowButton';
import type { ProfileSummary } from '@/lib/types';

type ProfileRowProps = {
  profile: ProfileSummary;
  viewerId: string;
  isFollowing: boolean;
  onFollowChange: (next: boolean) => void;
  onDismiss?: () => void;
};

export default function ProfileRow({ profile, viewerId, isFollowing, onFollowChange, onDismiss }: ProfileRowProps) {
  const name = profile.full_name || profile.username;
  const isSelf = profile.id === viewerId;

  return (
    <li className="card flex items-center gap-4 p-4 transition duration-300 hover:border-neon-purple/40 animate-fade-up">
      <Link to={`/u/${profile.username}`} className="shrink-0">
        <Avatar name={name} src={profile.avatar_url} />
      </Link>
      <Link to={`/u/${profile.username}`} className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-white">{name}</p>
        <p className="truncate text-xs text-ink-400">@{profile.username}</p>
        <p className="mt-0.5 truncate font-mono text-[11px] tracking-wider text-neon-blue/80">{profile.zorvique_id}</p>
      </Link>
      {!isSelf && (
        <FollowButton viewerId={viewerId} targetId={profile.id} isFollowing={isFollowing} onChange={onFollowChange} />
      )}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={`Remove @${profile.username} from suggestions`}
          className="shrink-0 rounded-lg p-1.5 text-ink-400 transition hover:bg-white/5 hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      )}
    </li>
  );
}
