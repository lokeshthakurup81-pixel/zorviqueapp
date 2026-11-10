import { useState, type FormEvent } from 'react';
import Alert from '@/components/Alert';
import Avatar from '@/components/Avatar';
import Button from '@/components/Button';
import { TextAreaField } from '@/components/FormFields';
import { createPost } from '@/lib/api/posts';
import { getErrorMessage } from '@/lib/errors';
import { LIMITS, validatePostBody } from '@/lib/validation';
import type { Post, Profile } from '@/lib/types';

type PostComposerProps = {
  viewer: Profile;
  onPosted: (post: Post) => void;
};

export default function PostComposer({ viewer, onPosted }: PostComposerProps) {
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);

  const remaining = LIMITS.post - body.length;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validation = validatePostBody(body);
    if (validation) {
      setError(validation);
      return;
    }
    setError(null);
    setPosting(true);
    try {
      const post = await createPost(viewer.id, body.trim());
      setBody('');
      onPosted(post);
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't publish your post. Please try again."));
    } finally {
      setPosting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card p-5 transition duration-300 focus-within:border-neon-purple/40">
      <div className="flex gap-4">
        <Avatar name={viewer.full_name || viewer.username} src={viewer.avatar_url} />
        <div className="min-w-0 flex-1 space-y-4">
          <TextAreaField
            label="Share something"
            className="min-h-[88px] border-transparent bg-transparent px-0 hover:border-transparent focus:ring-0"
            placeholder="What is happening?"
            maxLength={LIMITS.post + 50}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            disabled={posting}
          />
          {error && <Alert>{error}</Alert>}
          <div className="flex items-center justify-between gap-4">
            <span className={`text-xs tabular-nums ${remaining < 0 ? 'text-rose-300' : 'text-ink-400'}`}>
              {remaining} left
            </span>
            <Button type="submit" loading={posting} disabled={body.trim().length === 0 || remaining < 0}>
              Post
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
