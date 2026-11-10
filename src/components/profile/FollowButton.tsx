import { useState } from 'react';
import { UserCheck, UserPlus } from 'lucide-react';
import Alert from '@/components/Alert';
import { followUser, unfollowUser } from '@/lib/api/profiles';
import { getErrorMessage } from '@/lib/errors';
import { useRequireAuth } from '@/lib/useRequireAuth';
import { isGuestId } from '@/lib/guest';

type FollowButtonProps = {
  viewerId: string;
  targetId: string;
  isFollowing: boolean;
  onChange: (next: boolean) => void;
};

export default function FollowButton({ viewerId, targetId, isFollowing, onChange }: FollowButtonProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { guard, prompt } = useRequireAuth();

  async function toggle() {
    if (isGuestId(viewerId)) { guard(() => {}); return; }
    setBusy(true);
    setError(null);
    try {
      if (isFollowing) {
        await unfollowUser(viewerId, targetId);
      } else {
        await followUser(viewerId, targetId);
      }
      onChange(!isFollowing);
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't update follow status. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        className={`group inline-flex min-w-32 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition duration-200 active:scale-[0.98] disabled:opacity-60 ${
          isFollowing
            ? 'border border-white/15 bg-ink-800/70 text-ink-100 hover:border-rose-400/50 hover:text-rose-200'
            : 'bg-gradient-to-r from-neon-purple to-neon-blue text-ink-950 shadow-lg shadow-neon-purple/20 hover:brightness-110'
        }`}
      >
        {isFollowing ? <UserCheck className="h-4 w-4" aria-hidden /> : <UserPlus className="h-4 w-4" aria-hidden />}
        {busy ? 'Saving...' : isFollowing ? 'Following' : 'Follow'}
      </button>
      {error && (
        <div className="max-w-xs">
          <Alert>{error}</Alert>
        </div>
      )}
      {prompt}
    </div>
  );
}
