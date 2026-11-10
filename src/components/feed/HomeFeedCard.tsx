import { Bookmark, Heart, MessageCircle, MoreHorizontal, Repeat2, Send } from 'lucide-react';
import { useState } from 'react';
import Alert from '@/components/Alert';
import Avatar from '@/components/Avatar';
import CommentsPanel from '@/components/feed/CommentsPanel';
import CompactFollowButton from '@/components/feed/CompactFollowButton';
import HomeFeedVideo from '@/components/feed/HomeFeedVideo';
import Link from '@/components/Link';
import ReelMenu from '@/components/reels/ReelMenu';
import { deletePost, likePost, unlikePost } from '@/lib/api/posts';
import { recordShare, setBookmark, setRepost, type ReelEngagement } from '@/lib/api/reelActions';
import { getErrorMessage } from '@/lib/errors';
import { formatCount, formatRelativeTime } from '@/lib/format';
import { useRequireAuth } from '@/lib/useRequireAuth';
import { isGuestId } from '@/lib/guest';
import type { Post } from '@/lib/types';

const HASHTAG_SPLIT = /(#[\p{L}\p{N}_]+)/u;

type HomeFeedCardProps = {
  post: Post;
  viewerId: string;
  engagement: ReelEngagement;
  following: boolean;
  onUpdate: (post: Post) => void;
  onEngagementChange: (postId: string, next: ReelEngagement) => void;
  onFollowChange: (authorId: string, next: boolean) => void;
  onDeleted: (postId: string) => void;
};

export default function HomeFeedCard({
  post,
  viewerId,
  engagement,
  following,
  onUpdate,
  onEngagementChange,
  onFollowChange,
  onDeleted,
}: HomeFeedCardProps) {
  const [showComments, setShowComments] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const { guard, prompt } = useRequireAuth();
  const isGuest = isGuestId(viewerId);

  const author = post.author;
  const authorName = author?.full_name || author?.username || 'Unknown member';
  const authorHandle = author?.username ?? 'unknown';
  const liked = post.likes.some((like) => like.user_id === viewerId);
  const isOwner = post.user_id === viewerId;
  const profileLink = `${window.location.origin}/u/${authorHandle}`;
  const label = isOwner ? 'Your post' : following ? 'Following' : 'Suggested for you';

  async function toggleLike() {
    if (isGuest) { guard(() => {}); return; }
    const previous = post;
    const nextLikes = liked
      ? post.likes.filter((like) => like.user_id !== viewerId)
      : [...post.likes, { user_id: viewerId }];
    setActionError(null);
    onUpdate({ ...post, likes: nextLikes });
    try {
      if (liked) await unlikePost(viewerId, post.id);
      else await likePost(viewerId, post.id);
    } catch (err) {
      onUpdate(previous);
      setActionError(getErrorMessage(err, "Couldn't update your like. Please try again."));
    }
  }

  async function toggleFlag(kind: 'repost' | 'save') {
    if (isGuest) { guard(() => {}); return; }
    const previous = engagement;
    const on = kind === 'repost' ? !engagement.reposted : !engagement.saved;
    const delta = on ? 1 : -1;
    const next: ReelEngagement =
      kind === 'repost'
        ? { ...engagement, reposted: on, repostCount: engagement.repostCount + delta }
        : { ...engagement, saved: on, saveCount: engagement.saveCount + delta };
    setActionError(null);
    onEngagementChange(post.id, next);
    try {
      if (kind === 'repost') await setRepost(viewerId, post.id, on);
      else await setBookmark(viewerId, post.id, on);
    } catch (err) {
      onEngagementChange(post.id, previous);
      setActionError(getErrorMessage(err, "Couldn't save that change. Please try again."));
    }
  }

  async function handleShare() {
    setActionError(null);
    try {
      if (navigator.share) await navigator.share({ title: 'ZORVIQUE', text: post.body || 'Check this out', url: profileLink });
      else await navigator.clipboard.writeText(profileLink);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setActionError(getErrorMessage(err, "Couldn't share this post. Please try again."));
      return;
    }
    onEngagementChange(post.id, { ...engagement, shareCount: engagement.shareCount + 1 });
    if (isGuest) return;
    try {
      await recordShare(viewerId, post.id);
    } catch (err) {
      onEngagementChange(post.id, engagement);
      setActionError(getErrorMessage(err, "Couldn't record your share."));
    }
  }

  async function handleCopyLink() {
    setActionError(null);
    try {
      await navigator.clipboard.writeText(profileLink);
      setMenuOpen(false);
    } catch (err) {
      setActionError(getErrorMessage(err, "Couldn't copy the link. Please try again."));
    }
  }

  async function handleDelete() {
    setDeleting(true);
    setActionError(null);
    try {
      await deletePost(post.id);
      onDeleted(post.id);
    } catch (err) {
      setActionError(getErrorMessage(err, "Couldn't delete this post. Please try again."));
      setDeleting(false);
    }
  }

  const commentCount = post.comments.length;
  const likeCount = post.likes.length;

  return (
    <article className="relative border-b border-white/10 pb-3 lg:overflow-hidden lg:rounded-2xl lg:border lg:bg-ink-900/60">
      <header className="flex items-center gap-3 px-3 py-3">
        {author ? (
          <Link to={`/u/${author.username}`} aria-label={`View ${authorName}'s profile`} className="shrink-0 rounded-full">
            <Avatar name={authorName} src={author.avatar_url} size="sm" />
          </Link>
        ) : (
          <Avatar name={authorName} src={null} size="sm" />
        )}
        <div className="min-w-0 flex-1">
          <Link to={`/u/${authorHandle}`} className="block truncate text-sm font-semibold text-white hover:underline">
            {authorHandle}
          </Link>
          <p className="truncate text-xs text-ink-400">{label}</p>
        </div>
        {author && !isOwner && (
          <CompactFollowButton
            viewerId={viewerId}
            targetId={author.id}
            isFollowing={following}
            onChange={(next) => onFollowChange(author.id, next)}
          />
        )}
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Post options"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-200 transition duration-200 hover:bg-white/5 hover:text-white"
        >
          <MoreHorizontal className="h-5 w-5" aria-hidden />
        </button>
      </header>

      {post.video_url && <HomeFeedVideo src={post.video_url} />}

      <div className="flex items-center gap-1 px-2 pt-2">
        <button
          type="button"
          onClick={() => void toggleLike()}
          aria-pressed={liked}
          aria-label={liked ? 'Unlike post' : 'Like post'}
          className="flex h-11 w-11 items-center justify-center rounded-full transition duration-200 hover:bg-white/5 active:scale-90"
        >
          <Heart className={`h-6 w-6 transition duration-200 ${liked ? 'fill-red-500 text-red-500' : 'text-white'}`} aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => setShowComments((open) => !open)}
          aria-expanded={showComments}
          aria-label="Comments"
          className="flex h-11 w-11 items-center justify-center rounded-full text-white transition duration-200 hover:bg-white/5 active:scale-90"
        >
          <MessageCircle className="h-6 w-6" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => void toggleFlag('repost')}
          aria-pressed={engagement.reposted}
          aria-label={engagement.reposted ? 'Undo repost' : 'Repost'}
          className="flex h-11 w-11 items-center justify-center rounded-full transition duration-200 hover:bg-white/5 active:scale-90"
        >
          <Repeat2 className={`h-6 w-6 ${engagement.reposted ? 'text-neon-blue' : 'text-white'}`} aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => void handleShare()}
          aria-label="Share post"
          className="flex h-11 w-11 items-center justify-center rounded-full text-white transition duration-200 hover:bg-white/5 active:scale-90"
        >
          <Send className="h-6 w-6" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => void toggleFlag('save')}
          aria-pressed={engagement.saved}
          aria-label={engagement.saved ? 'Remove from saved' : 'Save post'}
          className="ml-auto flex h-11 w-11 items-center justify-center rounded-full transition duration-200 hover:bg-white/5 active:scale-90"
        >
          <Bookmark className={`h-6 w-6 ${engagement.saved ? 'fill-white text-white' : 'text-white'}`} aria-hidden />
        </button>
      </div>

      <div className="space-y-2 px-3 pt-1 text-sm">
        <p className="font-semibold text-white">
          {formatCount(likeCount)} {likeCount === 1 ? 'like' : 'likes'}
        </p>

        {post.body && (
          <p className="whitespace-pre-wrap break-words leading-relaxed text-ink-100">
            <Link to={`/u/${authorHandle}`} className="mr-1.5 font-semibold text-white hover:underline">
              {authorHandle}
            </Link>
            {post.body.split(HASHTAG_SPLIT).map((part, index) =>
              index % 2 === 1 ? (
                <span key={index} className="font-medium text-neon-blue-soft">
                  {part}
                </span>
              ) : (
                <span key={index}>{part}</span>
              )
            )}
          </p>
        )}

        <button
          type="button"
          onClick={() => setShowComments((open) => !open)}
          aria-expanded={showComments}
          className="text-ink-400 transition hover:text-ink-200"
        >
          {showComments
            ? 'Hide comments'
            : commentCount > 0
              ? `View all ${formatCount(commentCount)} ${commentCount === 1 ? 'comment' : 'comments'}`
              : 'Add a comment'}
        </button>

        {showComments && (
          <div className="pt-2">
            <CommentsPanel
              postId={post.id}
              viewerId={viewerId}
              onAdded={(id) => onUpdate({ ...post, comments: [...post.comments, { id }] })}
              onRemoved={(id) => onUpdate({ ...post, comments: post.comments.filter((c) => c.id !== id) })}
            />
          </div>
        )}

        <time dateTime={post.created_at} className="block pt-1 text-[11px] uppercase tracking-wide text-ink-500">
          {formatRelativeTime(post.created_at)}
        </time>

        {actionError && <Alert>{actionError}</Alert>}
      </div>

      {menuOpen && (
        <ReelMenu
          noun="post"
          isOwner={isOwner}
          deleting={deleting}
          error={actionError}
          onCopyLink={() => void handleCopyLink()}
          onDelete={() => void handleDelete()}
          onClose={() => setMenuOpen(false)}
        />
      )}
      {prompt}
    </article>
  );
}
