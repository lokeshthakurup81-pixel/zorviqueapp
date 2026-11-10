import { useState } from 'react';
import { followUser, unfollowUser } from '@/lib/api/profiles';
import { getErrorMessage } from '@/lib/errors';
import { useRequireAuth } from '@/lib/useRequireAuth';
import { isGuestId } from '@/lib/guest';

type CompactFollowButtonProps = {
  viewerId: string;
  targetId: string;
  isFollowing: boolean;
  onChange: (next: boolean) => void;
  variant?: 'gradient' | 'outline';
};

export default function CompactFollowButton({
  viewerId,
  targetId,
  isFollowing,
  onChange,
  variant = 'gradient',
}: CompactFollowButtonProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { guard, prompt } = useRequireAuth();

  async function toggle() {
    if (isGuestId(viewerId)) { guard(() => {}); return; }
    setBusy(true);
    setError(null);
    try {
      if (isFollowing) await unfollowUser(viewerId, targetId);
      else await followUser(viewerId, targetId);
      onChange(!isFollowing);
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't update follow. Try again."));
    } finally {
      setBusy(false);
    }
  }

  const label = busy ? 'Saving...' : isFollowing ? 'Following' : 'Follow';
  const ariaLabel = isFollowing ? 'Following. Tap to unfollow' : 'Follow';

  return (
    <div className="relative shrink-0">
      {variant === 'outline' ? (
        <button
          type="button"
          onClick={() => void toggle()}
          disabled={busy}
          aria-pressed={isFollowing}
          aria-label={ariaLabel}
          className={`h-8 rounded-lg border px-3 text-xs font-semibold text-white transition duration-200 active:scale-95 disabled:opacity-60 ${
            isFollowing ? 'border-white/40 text-white/80 hover:border-rose-300 hover:text-rose-200' : 'border-white hover:bg-white/10'
          }`}
        >
          {label}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void toggle()}
          disabled={busy}
          aria-pressed={isFollowing}
          aria-label={ariaLabel}
          className={`rounded-lg p-[1px] transition duration-200 active:scale-95 disabled:opacity-60 ${
            isFollowing
              ? 'bg-white/20'
              : 'bg-gradient-to-r from-neon-purple to-neon-blue shadow-[0_0_12px_rgba(23,195,255,0.35)] hover:shadow-[0_0_16px_rgba(178,107,255,0.45)]'
          }`}
        >
          <span className="flex h-7 items-center rounded-[7px] bg-ink-950 px-3 text-xs font-semibold text-white">{label}</span>
        </button>
      )}
      {error && (
        <span role="alert" className="absolute right-0 top-full z-10 mt-1 whitespace-nowrap rounded-md bg-ink-950 px-2 py-1 text-[11px] text-rose-300 shadow-lg">
          {error}
        </span>
      )}
      {prompt}
    </div>
  );
}
