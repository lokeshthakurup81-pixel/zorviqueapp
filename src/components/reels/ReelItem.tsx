import { Heart, Music2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import Avatar from '@/components/Avatar';
import Link from '@/components/Link';
import CompactFollowButton from '@/components/feed/CompactFollowButton';
import ReelActionRail from '@/components/reels/ReelActionRail';
import ReelMenu from '@/components/reels/ReelMenu';
import ShareSheet from '@/components/share/ShareSheet';
import { SoundToggle, TapToEnableSound, VideoErrorNotice } from '@/components/video/VideoAudioControls';
import { deletePost, likePost, recordPostView, unlikePost } from '@/lib/api/posts';
import { setBookmark, setRepost, type ReelEngagement } from '@/lib/api/reelActions';
import { getErrorMessage } from '@/lib/errors';
import { isGuestId } from '@/lib/guest';
import { useRequireAuth } from '@/lib/useRequireAuth';
import { useSyncedVideo } from '@/lib/useSyncedVideo';
import type { Post } from '@/lib/types';

const DOUBLE_TAP_MS = 300;
const HASHTAG_PATTERN = /#[\p{L}\p{N}_]+/gu;

type ReelItemProps = {
  reel: Post;
  viewerId: string;
  engagement: ReelEngagement;
  following: boolean;
  active: boolean;
  soundOn: boolean;
  onActive: (postId: string) => void;
  onToggleSound: () => void;
  onEnableSound: () => void;
  onUpdate: (post: Post) => void;
  onEngagementChange: (postId: string, next: ReelEngagement) => void;
  onFollowChange: (authorId: string, next: boolean) => void;
  onOpenComments: (postId: string) => void;
  onDeleted: (postId: string) => void;
};

export default function ReelItem(props: ReelItemProps) {
  const { reel, viewerId, engagement, following, active, soundOn, onActive } = props;
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const activeRef = useRef(active);
  const lastTapRef = useRef(0);
  const tapTimerRef = useRef<number | null>(null);
  const { muted, toggleMuted, needsTap, failed, enableSound, retry, handleError } = useSyncedVideo(videoRef, active);
  const [burst, setBurst] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const { guard, prompt } = useRequireAuth();
  const isGuest = isGuestId(viewerId);

  const author = reel.author;
  const authorName = author?.full_name || author?.username || 'Unknown member';
  const liked = reel.likes.some((like) => like.user_id === viewerId);
  const isOwner = reel.user_id === viewerId;
  const hashtags = Array.from(new Set(reel.body.match(HASHTAG_PATTERN) ?? []));
  const caption = reel.body.replace(HASHTAG_PATTERN, '').replace(/\s+/g, ' ').trim();

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  const viewRecordedRef = useRef(false);
  useEffect(() => {
    if (!active || isOwner || isGuest || viewRecordedRef.current) return;
    viewRecordedRef.current = true;
    recordPostView(viewerId, reel.id).catch(() => undefined);
  }, [active, isGuest, isOwner, viewerId, reel.id]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.6) onActive(reel.id);
      },
      { threshold: [0, 0.6] }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, [reel.id, onActive]);

  useEffect(() => {
    function handleVisibility() {
      const video = videoRef.current;
      if (!video) return;
      if (document.hidden) video.pause();
      else if (activeRef.current) video.play().catch(() => undefined);
    }
    document.addEventListener('visibilitychange', handleVisibility);
    const video = videoRef.current;
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
      video?.pause();
    };
  }, []);

  function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => undefined);
    else video.pause();
  }

  function handleVideoTap() {
    const now = Date.now();
    if (now - lastTapRef.current < DOUBLE_TAP_MS) {
      lastTapRef.current = 0;
      if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
      tapTimerRef.current = null;
      setBurst((value) => value + 1);
      if (!liked) void toggleLike();
      return;
    }
    lastTapRef.current = now;
    tapTimerRef.current = window.setTimeout(() => {
      tapTimerRef.current = null;
      togglePlayback();
    }, DOUBLE_TAP_MS);
  }

  async function toggleLike() {
    if (isGuest) { guard(() => undefined); return; }
    const previous = reel;
    const nextLikes = liked
      ? reel.likes.filter((like) => like.user_id !== viewerId)
      : [...reel.likes, { user_id: viewerId }];
    setActionError(null);
    props.onUpdate({ ...reel, likes: nextLikes });
    try {
      if (liked) await unlikePost(viewerId, reel.id);
      else await likePost(viewerId, reel.id);
    } catch (err) {
      props.onUpdate(previous);
      setActionError(getErrorMessage(err, "Couldn't update your like. Please try again."));
    }
  }

  async function toggleFlag(kind: 'repost' | 'save') {
    if (isGuest) { guard(() => undefined); return; }
    const previous = engagement;
    const on = kind === 'repost' ? !engagement.reposted : !engagement.saved;
    const delta = on ? 1 : -1;
    const next: ReelEngagement =
      kind === 'repost'
        ? { ...engagement, reposted: on, repostCount: engagement.repostCount + delta }
        : { ...engagement, saved: on, saveCount: engagement.saveCount + delta };
    setActionError(null);
    props.onEngagementChange(reel.id, next);
    try {
      if (kind === 'repost') await setRepost(viewerId, reel.id, on);
      else await setBookmark(viewerId, reel.id, on);
    } catch (err) {
      props.onEngagementChange(reel.id, previous);
      setActionError(getErrorMessage(err, "Couldn't save that change. Please try again."));
    }
  }

  function handleShare() {
    setShareOpen(true);
  }

  async function handleCopyLink() {
    setActionError(null);
    try {
      await navigator.clipboard.writeText(reelLink(reel.id));
      setMenuOpen(false);
    } catch (err) {
      setActionError(getErrorMessage(err, "Couldn't copy the link. Please try again."));
    }
  }

  async function handleDelete() {
    setDeleting(true);
    setActionError(null);
    try {
      await deletePost(reel.id);
      props.onDeleted(reel.id);
    } catch (err) {
      setActionError(getErrorMessage(err, "Couldn't delete this reel. Please try again."));
      setDeleting(false);
    }
  }

  return (
    <section
      id={`reel-${reel.id}`}
      ref={sectionRef}
      className="relative h-full w-full snap-start snap-always overflow-hidden bg-black"
      aria-label={`Reel by ${authorName}`}
    >
      <video
        ref={videoRef}
        src={reel.video_url ?? undefined}
        className="absolute inset-0 h-full w-full object-cover"
        loop
        playsInline
        preload="metadata"
        onClick={handleVideoTap}
        onError={handleError}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/50" aria-hidden />

      <div className="absolute inset-x-0 top-0 z-10 flex items-start justify-end gap-3 bg-gradient-to-b from-black/60 to-transparent p-4 pb-12">
        <div className="flex shrink-0 items-center gap-2">
          <SoundToggle
            muted={!soundOn}
            onToggle={() => {
              if (soundOn && !muted) toggleMuted();
              else if (!soundOn && muted) toggleMuted();
              props.onToggleSound();
            }}
          />
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Reel options"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/40 text-white backdrop-blur transition duration-200 hover:bg-black/60 active:scale-95"
          >
            <span className="text-lg leading-none" aria-hidden>
              ...
            </span>
          </button>
        </div>
      </div>

      <div className="absolute right-4 top-1/2 z-10">
        <ReelActionRail
          liked={liked}
          likeCount={reel.likes.length}
          commentCount={reel.comments.length}
          reposted={engagement.reposted}
          repostCount={engagement.repostCount}
          shareCount={engagement.shareCount}
          saved={engagement.saved}
          saveCount={engagement.saveCount}
          onLike={() => void toggleLike()}
          onComment={() => props.onOpenComments(reel.id)}
          onRepost={() => void toggleFlag('repost')}
          onShare={() => void handleShare()}
          onSave={() => void toggleFlag('save')}
          onMore={() => setMenuOpen(true)}
        />
      </div>

      <div className="absolute inset-x-0 bottom-0 z-10 space-y-2 bg-gradient-to-t from-black/70 to-transparent px-4 pb-6 pt-16 pr-20">
        {author && (
          <div className="flex min-w-0 items-center gap-2.5">
            <Link to={`/u/${author.username}`} className="shrink-0 rounded-full ring-2 ring-white/80">
              <Avatar name={authorName} src={author.avatar_url} size="sm" />
            </Link>
            <Link to={`/u/${author.username}`} className="min-w-0 truncate text-sm font-semibold text-white">
              @{author.username}
            </Link>
            {!isOwner && (
              <CompactFollowButton
                viewerId={viewerId}
                targetId={author.id}
                isFollowing={following}
                onChange={(next) => props.onFollowChange(author.id, next)}
                variant="outline"
              />
            )}
          </div>
        )}
        {caption && <p className="line-clamp-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-white/95">{caption}</p>}
        {hashtags.length > 0 && (
          <p className="break-words text-sm font-medium text-neon-blue-soft">{hashtags.join(' ')}</p>
        )}
        <p className="flex items-center gap-2 truncate text-xs text-white/80">
          <Music2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
          Original audio · {authorName}
        </p>
        {actionError && <p className="text-xs text-rose-300">{actionError}</p>}
      </div>

      {burst > 0 && (
        <div key={burst} className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center" aria-hidden>
          <Heart className="h-28 w-28 animate-heart-pop fill-red-500 text-red-500 drop-shadow-[0_0_24px_rgba(239,68,68,0.6)]" />
        </div>
      )}

      {needsTap && (
        <TapToEnableSound
          onEnable={() => {
            enableSound();
            props.onEnableSound();
          }}
        />
      )}

      {failed && <VideoErrorNotice onRetry={retry} />}

      {shareOpen && (
        <ShareSheet
          post={reel}
          viewerId={viewerId}
          onClose={() => setShareOpen(false)}
          onShared={(count) =>
            props.onEngagementChange(reel.id, { ...engagement, shareCount: engagement.shareCount + count })
          }
        />
      )}

      {menuOpen && (
        <ReelMenu
          isOwner={isOwner}
          deleting={deleting}
          error={actionError}
          onCopyLink={() => void handleCopyLink()}
          onDelete={() => void handleDelete()}
          onClose={() => setMenuOpen(false)}
        />
      )}
      {prompt}
    </section>
  );
}

function reelLink(reelId: string): string {
  return `${window.location.origin}/reels?reel=${reelId}`;
}
