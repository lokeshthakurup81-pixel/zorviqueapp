import { Camera, Image as ImageIcon, X } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import Alert from '@/components/Alert';
import Button from '@/components/Button';
import { TextAreaField } from '@/components/FormFields';
import ModalSheet from '@/components/ModalSheet';
import StoryCamera from '@/components/stories/StoryCamera';
import { createStory, uploadStoryMedia } from '@/lib/api/stories';
import { getErrorMessage } from '@/lib/errors';
import { LIMITS, STORY_ACCEPT, storyMediaType, validateStoryCaption, validateStoryFile } from '@/lib/validation';
import type { Profile, Story } from '@/lib/types';

type StoryPublisherProps = {
  viewer: Profile;
  onClose: () => void;
  onPublished: (story: Story) => void;
};

type Source = 'choose' | 'camera';

export default function StoryPublisher({ viewer, onClose, onPublished }: StoryPublisherProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<Source>('choose');
  const [picked, setPicked] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    if (!picked) return;
    const url = URL.createObjectURL(picked);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [picked]);

  function acceptMedia(file: File) {
    const validation = validateStoryFile(file);
    if (validation) {
      setError(validation);
      return;
    }
    setError(null);
    setPicked(file);
  }

  function handleGalleryChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) acceptMedia(file);
  }

  function retake() {
    setPicked(null);
    setPreviewUrl(null);
    setError(null);
    setSource('choose');
  }

  async function handlePublish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!picked) return;
    const captionError = validateStoryCaption(caption);
    if (captionError) {
      setError(captionError);
      return;
    }
    setError(null);
    setPublishing(true);
    try {
      const mediaUrl = await uploadStoryMedia(viewer.id, picked);
      const story = await createStory(viewer.id, mediaUrl, storyMediaType(picked), caption.trim());
      onPublished(story);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't publish your story. Please try again."));
    } finally {
      setPublishing(false);
    }
  }

  const gallery = () => fileInputRef.current?.click();

  return (
    <ModalSheet label="New story" onClose={onClose}>
      <div className="card max-h-[92dvh] w-full space-y-5 overflow-y-auto overscroll-contain p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="story-publisher-title" className="text-lg font-semibold text-white">
              New story
            </h2>
            <p className="mt-1 text-sm text-ink-300">Stories stay visible for 24 hours.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={publishing}
            aria-label="Close"
            className="rounded-lg p-2 text-ink-400 transition hover:bg-white/5 hover:text-white disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept={STORY_ACCEPT}
          className="sr-only"
          tabIndex={-1}
          onChange={handleGalleryChange}
        />

        {!picked && source === 'choose' && (
          <div className="grid gap-3">
            <button
              type="button"
              onClick={() => setSource('camera')}
              className="flex items-center gap-4 rounded-xl border border-white/10 bg-ink-850/60 p-4 text-left transition hover:border-neon-blue/50 hover:bg-white/5"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-neon-purple to-neon-blue text-ink-950">
                <Camera className="h-5 w-5" aria-hidden />
              </span>
              <span>
                <span className="block text-sm font-semibold text-white">Take a photo or video</span>
                <span className="block text-xs text-ink-400">Use your front or back camera</span>
              </span>
            </button>
            <button
              type="button"
              onClick={gallery}
              className="flex items-center gap-4 rounded-xl border border-white/10 bg-ink-850/60 p-4 text-left transition hover:border-neon-blue/50 hover:bg-white/5"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 text-ink-100">
                <ImageIcon className="h-5 w-5" aria-hidden />
              </span>
              <span>
                <span className="block text-sm font-semibold text-white">Choose from gallery</span>
                <span className="block text-xs text-ink-400">Photos up to 50 MB, videos up to 50 MB</span>
              </span>
            </button>
          </div>
        )}

        {!picked && source === 'camera' && (
          <StoryCamera
            onCapture={acceptMedia}
            onUseGallery={() => {
              setSource('choose');
              gallery();
            }}
          />
        )}

        {picked && previewUrl && (
          <form onSubmit={handlePublish} noValidate className="space-y-5">
            <div className="relative aspect-[9/16] max-h-[45dvh] w-full overflow-hidden rounded-2xl bg-black">
              {picked.type.startsWith('video/') ? (
                <video src={previewUrl} className="h-full w-full object-cover" controls playsInline muted />
              ) : (
                <img src={previewUrl} alt="Story preview" className="h-full w-full object-cover" />
              )}
            </div>

            <TextAreaField
              label="Caption"
              placeholder="Add a caption or text"
              maxLength={LIMITS.storyCaption + 20}
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
              disabled={publishing}
            />

            {error && <Alert>{error}</Alert>}

            <div className="flex items-center justify-between gap-3">
              <Button variant="ghost" onClick={retake} disabled={publishing}>
                Retake
              </Button>
              <Button type="submit" loading={publishing}>
                {publishing ? 'Publishing...' : 'Publish story'}
              </Button>
            </div>
          </form>
        )}

        {!picked && error && <Alert>{error}</Alert>}
      </div>
    </ModalSheet>
  );
}
