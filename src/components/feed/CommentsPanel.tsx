import { Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import Alert from '@/components/Alert';
import Avatar from '@/components/Avatar';
import Button from '@/components/Button';
import Link from '@/components/Link';
import { TextAreaField } from '@/components/FormFields';
import { createComment, deleteComment, fetchComments } from '@/lib/api/posts';
import { formatRelativeTime } from '@/lib/format';
import { getErrorMessage } from '@/lib/errors';
import { useAsyncData } from '@/lib/useAsyncData';
import { LIMITS, validateComment } from '@/lib/validation';
import { useRequireAuth } from '@/lib/useRequireAuth';
import { isGuestId } from '@/lib/guest';

type CommentsPanelProps = {
  postId: string;
  viewerId: string;
  onAdded: (commentId: string) => void;
  onRemoved: (commentId: string) => void;
};

export default function CommentsPanel({ postId, viewerId, onAdded, onRemoved }: CommentsPanelProps) {
  const comments = useAsyncData(`comments:${postId}`, () => fetchComments(postId));
  const [draft, setDraft] = useState('');
  const [draftError, setDraftError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const { guard, prompt } = useRequireAuth();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isGuestId(viewerId)) {
      guard(() => undefined);
      return;
    }
    const validation = validateComment(draft);
    if (validation) {
      setDraftError(validation);
      return;
    }
    setDraftError(null);
    setActionError(null);
    setSubmitting(true);
    try {
      const comment = await createComment(viewerId, postId, draft.trim());
      setDraft('');
      comments.setData((prev) => [...(prev ?? []), comment]);
      onAdded(comment.id);
    } catch (err) {
      setActionError(getErrorMessage(err, "Couldn't post your comment. Please try again."));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(commentId: string) {
    setDeletingId(commentId);
    setActionError(null);
    try {
      await deleteComment(commentId);
      comments.setData((prev) => (prev ?? []).filter((c) => c.id !== commentId));
      onRemoved(commentId);
    } catch (err) {
      setActionError(getErrorMessage(err, "Couldn't delete this comment. Please try again."));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="space-y-4 rounded-xl border border-white/10 bg-ink-850/60 p-4 animate-fade-up">
      {comments.loading && !comments.data && <p className="text-sm text-ink-400">Loading comments...</p>}

      {comments.error && (
        <Alert>
          {comments.error}{' '}
          <button type="button" onClick={comments.reload} className="font-semibold underline underline-offset-2">
            Try again
          </button>
        </Alert>
      )}

      {comments.data?.length === 0 && <p className="text-sm text-ink-400">No comments yet. Start the conversation.</p>}

      {comments.data?.map((comment) => {
        const name = comment.author?.full_name || comment.author?.username || 'Unknown user';
        const isOwn = comment.user_id === viewerId;
        return (
          <div key={comment.id} className="flex gap-3">
            <Avatar name={name} src={comment.author?.avatar_url ?? null} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="text-sm">
                {comment.author ? (
                  <Link to={`/u/${comment.author.username}`} className="font-semibold text-white hover:underline">
                    {name}
                  </Link>
                ) : (
                  <span className="font-semibold text-white">{name}</span>
                )}{' '}
                <span className="text-xs text-ink-400">{formatRelativeTime(comment.created_at)}</span>
              </p>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink-200">{comment.body}</p>
            </div>
            {isOwn && (
              <button
                type="button"
                onClick={() => handleDelete(comment.id)}
                disabled={deletingId === comment.id}
                aria-label="Delete comment"
                className="self-start rounded-full p-1.5 text-ink-400 transition hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            )}
          </div>
        );
      })}

      <form onSubmit={handleSubmit} className="space-y-3 border-t border-white/10 pt-4">
        <TextAreaField
          label="Write a comment"
          className="min-h-[64px]"
          placeholder="Add a comment"
          maxLength={LIMITS.comment + 50}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          error={draftError}
          disabled={submitting}
        />
        {actionError && <Alert>{actionError}</Alert>}
        <div className="flex justify-end">
          <Button type="submit" variant="secondary" loading={submitting} className="px-4 py-2">
            Comment
          </Button>
        </div>
      </form>
      {prompt}
    </section>
  );
}
