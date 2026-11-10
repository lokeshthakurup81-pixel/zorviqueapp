import { X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import Alert from '@/components/Alert';
import Button from '@/components/Button';
import { TextAreaField } from '@/components/FormFields';
import ModalSheet from '@/components/ModalSheet';
import { createPost } from '@/lib/api/posts';
import { uploadReelVideo } from '@/lib/api/reels';
import { getErrorMessage } from '@/lib/errors';
import { LIMITS, REEL_ACCEPT, validatePostBody, validateReelFile } from '@/lib/validation';
import type { Post, Profile } from '@/lib/types';

type UploadReelSheetProps = {
  viewer: Profile;
  onClose: () => void;
  onPosted: (post: Post) => void;
};

export default function UploadReelSheet({ viewer, onClose, onPosted }: UploadReelSheetProps) {
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fileError = file ? validateReelFile(file) : 'Choose a video to upload.';
    const captionError = validatePostBody(caption);
    const validation = fileError ?? captionError;
    if (validation || !file) {
      setError(validation);
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const videoUrl = await uploadReelVideo(viewer.id, file);
      const post = await createPost(viewer.id, caption.trim(), videoUrl);
      onPosted(post);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't upload your reel. Please try again."));
    } finally {
      setUploading(false);
    }
  }

  return (
    <ModalSheet label="New reel" onClose={uploading ? () => undefined : onClose}>
      <form
        onSubmit={handleSubmit}
        noValidate
        className="card flex max-h-[calc(100dvh-2rem)] w-full flex-col overflow-hidden sm:max-h-[min(40rem,calc(100dvh-4rem))]"
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-white">New reel</h2>
            <p className="mt-1 text-sm text-ink-300">Share a short vertical video. MP4, WebM or MOV up to 50 MB.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={uploading}
            aria-label="Close"
            className="rounded-lg p-2 text-ink-400 transition hover:bg-white/5 hover:text-white disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5">
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 bg-ink-850/60 px-4 py-8 text-center transition hover:border-neon-purple/60">
            <span className="text-sm font-medium text-ink-100">{file ? file.name : 'Choose a video'}</span>
            <span className="text-xs text-ink-400">{file ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` : 'Tap to browse your files'}</span>
            <input
              type="file"
              accept={REEL_ACCEPT}
              className="sr-only"
              disabled={uploading}
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
                setError(null);
              }}
            />
          </label>

          <TextAreaField
            label="Caption"
            placeholder="Say something about your reel"
            maxLength={LIMITS.post + 50}
            value={caption}
            onChange={(event) => setCaption(event.target.value)}
            disabled={uploading}
          />

          {error && <Alert>{error}</Alert>}
        </div>

        <div className="flex shrink-0 justify-end gap-3 border-t border-white/10 px-5 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-4">
          <Button variant="ghost" onClick={onClose} disabled={uploading}>
            Cancel
          </Button>
          <Button type="submit" loading={uploading}>
            {uploading ? 'Uploading...' : 'Publish reel'}
          </Button>
        </div>
      </form>
    </ModalSheet>
  );
}
