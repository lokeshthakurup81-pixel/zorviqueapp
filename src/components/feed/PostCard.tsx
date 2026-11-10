import { Heart, MessageCircle, Trash2 } from 'lucide-react';
import { useState } from 'react';
import Alert from '@/components/Alert';
import Avatar from '@/components/Avatar';
import Button from '@/components/Button';
import CommentsPanel from '@/components/feed/CommentsPanel';
import Link from '@/components/Link';
import { deletePost, likePost, unlikePost } from '@/lib/api/posts';
import { formatRelativeTime } from '@/lib/format';
import { getErrorMessage } from '@/lib/errors';
import { useRequireAuth } from '@/lib/useRequireAuth';
import { isGuestId } from '@/lib/guest';
import type { Post } from '@/lib/types';

type PostCardProps = {
  post: Post;
  viewerId: string;
  onUpdate: (post: Post) => void;
  onDelete: (postId: string) => void;
};

export default function PostCard({ post, viewerId, onUpdate, onDelete }: PostCardProps) {
  const [likeBusy, setLikeBusy] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const { guard, prompt } = useRequireAuth();
  const isGuest = isGuestId(viewerId);

  const liked = post.likes.some((like) => like.user_id === viewerId);
  const isOwner = post.user_id === viewerId;
  const authorName = post.author?.full_name || post.author?.username || 'Unknown user';
  const authorHandle = post.author?.username ?? 'unknown';

  async function toggleLike() {
    if (isGuest) { guard(() => {}); return; }
    if (likeBusy) return;
    const previous = post;
    const nextLikes = liked
      ? post.likes.filter((like) => like.user_id !== viewerId)
      : [...post.likes, { user_id: viewerId }];
    setActionError(null);
    setLikeBusy(true);
    onUpdate({ ...post, likes: nextLikes });
    try {
      if (liked) {
        await unlikePost(viewerId, post.id);
      } else {
        await likePost(viewerId, post.id);
      }
    } catch (err) {
      onUpdate(previous);
      setActionError(getErrorMessage(err, "Couldn't update your like. Please try again."));
    } finally {
      setLikeBusy(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    setActionError(null);
    try {
      await deletePost(post.id);
      onDelete(post.id);
    } catch (err) {
      setActionError(getErrorMessage(err, "Couldn't delete this post. Please try again."));
      setDeleting(false);
      setConfirmingDelete(false);
    }
  }

  return (
    <article className="card animate-fade-up p-5 transition duration-300 hover:border-white/20">
      <div className="flex gap-4">
        {post.author ? (
          <Link to={`/u/${post.author.username}`} aria-label={`View ${authorName}'s profile`}>
            <Avatar name={authorName} src={post.author.avatar_url} />
          </Link>
        ) : (
          <Avatar name={authorName} src={null} />
        )}

        <div className="min-w-0 flex-1 space-y-3">
          <header className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <Link to={`/u/${authorHandle}`} className="font-semibold text-white hover:underline">
              {authorName}
            </Link>
            <span className="text-ink-400">@{authorHandle}</span>
            <span className="text-ink-500" aria-hidden>
              ·
            </span>
            <time dateTime={post.created_at} className="text-ink-400">
              {formatRelativeTime(post.created_at)}
            </time>
          </header>

          <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-ink-100">{post.body}</p>

          {post.video_url && (
            <video
              src={post.video_url}
              controls
              playsInline
              preload="metadata"
              className="max-h-[480px] w-full rounded-xl bg-black"
            />
          )}

          <div className="flex items-center gap-1 pt-1">
            <button
              type="button"
              onClick={toggleLike}
              aria-pressed={liked}
              aria-label={liked ? 'Unlike post' : 'Like post'}
              className={`group flex items-center gap-2 rounded-full px-3 py-1.5 text-sm transition duration-200 hover:bg-white/5 ${
                liked ? 'text-neon-purple' : 'text-ink-300 hover:text-neon-purple'
              }`}
            >
              <Heart
                className={`h-[18px] w-[18px] transition duration-200 group-active:scale-125 ${liked ? 'fill-neon-purple' : ''}`}
                aria-hidden
              />
              <span className="tabular-nums">{post.likes.length}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowComments((open) => !open)}
              aria-expanded={showComments}
              className="flex items-center gap-2 rounded-full px-3 py-1.5 text-sm text-ink-300 transition duration-200 hover:bg-white/5 hover:text-neon-blue"
            >
              <MessageCircle className="h-[18px] w-[18px]" aria-hidden />
              <span className="tabular-nums">{post.comments.length}</span>
            </button>

            {isOwner && (
              <div className="ml-auto flex items-center gap-2">
                {confirmingDelete ? (
                  <>
                    <Button variant="ghost" className="px-3 py-1.5" onClick={() => setConfirmingDelete(false)} disabled={deleting}>
                      Keep
                    </Button>
                    <Button variant="danger" className="px-3 py-1.5" onClick={handleDelete} loading={deleting}>
                      Delete
                    </Button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(true)}
                    aria-label="Delete post"
                    className="rounded-full p-2 text-ink-400 transition duration-200 hover:bg-rose-500/10 hover:text-rose-300"
                  >
                    <Trash2 className="h-[18px] w-[18px]" aria-hidden />
                  </button>
                )}
              </div>
            )}
          </div>

          {actionError && <Alert>{actionError}</Alert>}

          {showComments && (
            <CommentsPanel
              postId={post.id}
              viewerId={viewerId}
              onAdded={(id) => onUpdate({ ...post, comments: [...post.comments, { id }] })}
              onRemoved={(id) => onUpdate({ ...post, comments: post.comments.filter((c) => c.id !== id) })}
            />
          )}
        </div>
      </div>
      {prompt}
    </article>
  );
}
