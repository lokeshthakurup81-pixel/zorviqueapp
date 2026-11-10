import { ArrowLeft, Clapperboard, Plus } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import Alert from '@/components/Alert';
import Button from '@/components/Button';
import LoadingScreen from '@/components/LoadingScreen';
import ReelCommentsSheet from '@/components/reels/ReelCommentsSheet';
import ReelItem from '@/components/reels/ReelItem';
import UploadReelSheet from '@/components/reels/UploadReelSheet';
import { fetchReels } from '@/lib/api/posts';
import { emptyEngagement, fetchReelEngagement, type ReelEngagement } from '@/lib/api/reelActions';
import { fetchFollowingIds } from '@/lib/api/search';
import { getErrorMessage } from '@/lib/errors';
import { isGuestId } from '@/lib/guest';
import { useRequireAuth } from '@/lib/useRequireAuth';
import { useLocation } from '@/lib/navigation';
import { readSoundPreference, writeSoundPreference } from '@/lib/soundPreference';
import { useAsyncData } from '@/lib/useAsyncData';
import type { Post, Profile } from '@/lib/types';

type ReelsPageProps = {
  viewer: Profile;
};

export default function ReelsPage({ viewer }: ReelsPageProps) {
  const { search } = useLocation();
  const scopeUserId = new URLSearchParams(search).get('user');
  const targetReelId = new URLSearchParams(search).get('reel');
  const reels = useAsyncData(`reels:${viewer.id}:${scopeUserId ?? 'all'}`, () => fetchReels(scopeUserId));
  const scrolledToTargetRef = useRef(false);
  const [uploading, setUploading] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState(() => readSoundPreference(viewer.id));
  const [engagement, setEngagement] = useState<Record<string, ReelEngagement>>({});
  const [followingIds, setFollowingIds] = useState<Set<string>>(() => new Set());
  const [commentsFor, setCommentsFor] = useState<string | null>(null);
  const [engagementError, setEngagementError] = useState<string | null>(null);
  const { guard, prompt } = useRequireAuth();
  const isGuest = isGuestId(viewer.id);

  const reelsList = reels.data;
  const reelIdsKey = reelsList?.map((reel) => reel.id).join(',') ?? '';
  const authorIdsKey = Array.from(new Set(reelsList?.map((reel) => reel.user_id) ?? [])).join(',');

  useEffect(() => {
    if (!targetReelId || scrolledToTargetRef.current || !reelsList) return;
    scrolledToTargetRef.current = true;
    document.getElementById(`reel-${targetReelId}`)?.scrollIntoView({ block: 'start' });
  }, [reelsList, targetReelId]);

  useEffect(() => {
    if (!reelIdsKey || isGuest) return;
    let cancelled = false;
    fetchReelEngagement(reelIdsKey.split(','), viewer.id)
      .then((result) => {
        if (cancelled) return;
        setEngagement((prev) => ({ ...prev, ...result }));
        setEngagementError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setEngagementError(getErrorMessage(err, "Couldn't load reel counts. Please try again."));
      });
    return () => {
      cancelled = true;
    };
  }, [reelIdsKey, isGuest, viewer.id]);

  useEffect(() => {
    if (!authorIdsKey || isGuest) return;
    let cancelled = false;
    fetchFollowingIds(viewer.id, authorIdsKey.split(','))
      .then((ids) => {
        if (!cancelled) setFollowingIds(ids);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [authorIdsKey, isGuest, viewer.id]);

  const handleActive = useCallback((postId: string) => setActiveId(postId), []);

  function updateReel(post: Post) {
    reels.setData((prev) => prev?.map((reel) => (reel.id === post.id ? post : reel)) ?? prev);
  }

  function removeReel(postId: string) {
    reels.setData((prev) => prev?.filter((reel) => reel.id !== postId) ?? prev);
    setCommentsFor((current) => (current === postId ? null : current));
  }

  function changeEngagement(postId: string, next: ReelEngagement) {
    setEngagement((prev) => ({ ...prev, [postId]: next }));
  }

  function changeFollow(authorId: string, next: boolean) {
    setFollowingIds((prev) => {
      const copy = new Set(prev);
      if (next) copy.add(authorId);
      else copy.delete(authorId);
      return copy;
    });
  }

  function changeSound(next: boolean) {
    setSoundOn(next);
    writeSoundPreference(viewer.id, next);
  }

  function adjustComments(postId: string, commentId: string, added: boolean) {
    reels.setData(
      (prev) =>
        prev?.map((reel) => {
          if (reel.id !== postId) return reel;
          const comments = added
            ? [...reel.comments, { id: commentId }]
            : reel.comments.filter((comment) => comment.id !== commentId);
          return { ...reel, comments };
        }) ?? prev
    );
  }

  return (
    <div className="-mx-4 h-[calc(100dvh-8rem)] lg:mx-auto lg:h-[calc(100dvh-4rem)] lg:max-w-sm lg:overflow-hidden lg:rounded-2xl lg:border lg:border-white/10">
      <div className="relative h-full overflow-y-auto overscroll-contain scroll-smooth bg-black snap-y snap-mandatory">
        {reels.loading && !reelsList && (
          <div className="flex h-full items-center justify-center">
            <LoadingScreen label="Loading reels" inline />
          </div>
        )}

        {reels.error && (
          <div className="flex h-full flex-col items-center justify-center gap-4 p-6">
            <Alert>{reels.error}</Alert>
            <Button variant="secondary" onClick={reels.reload}>
              Try again
            </Button>
          </div>
        )}

        {reelsList?.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center animate-fade-up">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-neon-purple to-neon-blue text-ink-950">
              <Clapperboard className="h-7 w-7" aria-hidden />
            </span>
            <div>
              <p className="text-lg font-semibold text-white">No reels yet</p>
              <p className="mt-2 text-sm text-ink-300">Be the first to share a short video with ZORVIQUE.</p>
            </div>
            <Button onClick={() => { if (isGuest) { guard(() => undefined); return; } setUploading(true); }}>
              <Plus className="h-4 w-4" aria-hidden />
              Upload a reel
            </Button>
          </div>
        )}

        {reelsList?.map((reel) => (
          <ReelItem
            key={reel.id}
            reel={reel}
            viewerId={viewer.id}
            engagement={engagement[reel.id] ?? emptyEngagement()}
            following={reel.author ? followingIds.has(reel.author.id) : false}
            active={activeId === reel.id}
            soundOn={soundOn}
            onActive={handleActive}
            onToggleSound={() => changeSound(!soundOn)}
            onEnableSound={() => changeSound(true)}
            onUpdate={updateReel}
            onEngagementChange={changeEngagement}
            onFollowChange={changeFollow}
            onOpenComments={setCommentsFor}
            onDeleted={removeReel}
          />
        ))}

        {engagementError && (
          <div className="absolute inset-x-4 bottom-28 z-10">
            <Alert>{engagementError}</Alert>
          </div>
        )}

        {scopeUserId && (
          <button
            type="button"
            onClick={() => window.history.back()}
            aria-label="Back to profile"
            className="absolute left-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur transition duration-200 hover:bg-black/70 active:scale-95"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden />
          </button>
        )}

        {reelsList && reelsList.length > 0 && (
          <button
            type="button"
            onClick={() => { if (isGuest) { guard(() => undefined); return; } setUploading(true); }}
            className="absolute right-4 top-4 z-10 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-neon-purple to-neon-blue px-4 py-2.5 text-sm font-semibold text-ink-950 shadow-lg shadow-neon-purple/30 transition duration-200 hover:brightness-110 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" aria-hidden />
            New reel
          </button>
        )}
      </div>

      {commentsFor && (
        <ReelCommentsSheet
          postId={commentsFor}
          viewerId={viewer.id}
          onAdded={(commentId) => adjustComments(commentsFor, commentId, true)}
          onRemoved={(commentId) => adjustComments(commentsFor, commentId, false)}
          onClose={() => setCommentsFor(null)}
        />
      )}

      {uploading && (
        <UploadReelSheet
          viewer={viewer}
          onClose={() => setUploading(false)}
          onPosted={(post) => reels.setData((prev) => [post, ...(prev ?? [])])}
        />
      )}
      {prompt}
    </div>
  );
}
