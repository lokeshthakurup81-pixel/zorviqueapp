import { X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import Avatar from '@/components/Avatar';
import Link from '@/components/Link';
import { formatRelativeTime } from '@/lib/format';
import { markStorySeen } from '@/lib/storySeen';
import { formatStoryExpiry } from '@/lib/storyGroups';
import type { StoryGroup } from '@/lib/types';

const IMAGE_DURATION_MS = 5000;

type StoryViewerProps = {
  groups: StoryGroup[];
  initialGroupIndex: number;
  viewerId: string;
  onClose: () => void;
};

export default function StoryViewer({ groups, initialGroupIndex, viewerId, onClose }: StoryViewerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [groupIndex, setGroupIndex] = useState(initialGroupIndex);
  const [storyIndex, setStoryIndex] = useState(0);
  const [videoProgress, setVideoProgress] = useState(0);

  const group = groups[groupIndex];
  const story = group?.stories[storyIndex];
  const isImage = story?.media_type === 'image';

  const goNext = useCallback(() => {
    setVideoProgress(0);
    if (!group) return;
    if (storyIndex < group.stories.length - 1) {
      setStoryIndex(storyIndex + 1);
    } else if (groupIndex < groups.length - 1) {
      setGroupIndex(groupIndex + 1);
      setStoryIndex(0);
    } else {
      onClose();
    }
  }, [group, storyIndex, groupIndex, groups.length, onClose]);

  const goPrev = useCallback(() => {
    setVideoProgress(0);
    if (storyIndex > 0) {
      setStoryIndex(storyIndex - 1);
    } else if (groupIndex > 0) {
      setGroupIndex(groupIndex - 1);
      setStoryIndex(0);
    }
  }, [storyIndex, groupIndex]);

  useEffect(() => {
    if (story) markStorySeen(viewerId, story.id);
  }, [story, viewerId]);

  useEffect(() => {
    if (!story || !isImage) return;
    const timer = window.setTimeout(goNext, IMAGE_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [story, isImage, goNext]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !story || isImage) return;
    video.muted = false;
    video.play().catch(() => {
      video.muted = true;
      video.play().catch(() => undefined);
    });
  }, [story, isImage]);

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
      else if (event.key === 'ArrowRight') goNext();
      else if (event.key === 'ArrowLeft') goPrev();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [goNext, goPrev, onClose]);

  if (!group || !story) return null;

  const authorName = group.author.full_name || group.author.username;

  return (
    <div className="fixed inset-0 z-[60] bg-black" role="dialog" aria-modal="true" aria-label={`${authorName}'s story`}>
      <div className="absolute inset-x-0 top-0 z-20 flex gap-1 px-3 pt-3" aria-hidden>
        {group.stories.map((item, index) => (
          <div key={item.id} className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/30">
            {index < storyIndex && <div className="h-full w-full bg-white" />}
            {index === storyIndex && (
              isImage ? (
                <div key={story.id} className="h-full animate-story-progress bg-white" />
              ) : (
                <div className="h-full bg-white" style={{ width: `${videoProgress * 100}%` }} />
              )
            )}
          </div>
        ))}
      </div>

      <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-3 bg-gradient-to-b from-black/60 to-transparent px-4 pb-10 pt-8">
        <Link to={`/u/${group.author.username}`} onClick={onClose} className="flex min-w-0 items-center gap-3">
          <Avatar name={authorName} src={group.author.avatar_url} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">@{group.author.username}</p>
            <p className="text-xs text-white/75">
              {formatRelativeTime(story.created_at)} · {formatStoryExpiry(story.expires_at)}
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close story"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur transition hover:bg-black/60"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>

      {isImage ? (
        <img key={story.id} src={story.media_url} alt="" className="absolute inset-0 h-full w-full object-contain" />
      ) : (
        <video
          key={story.id}
          ref={videoRef}
          src={story.media_url}
          className="absolute inset-0 h-full w-full object-contain"
          playsInline
          onEnded={goNext}
          onTimeUpdate={(event) => {
            const { currentTime, duration } = event.currentTarget;
            if (Number.isFinite(duration) && duration > 0) setVideoProgress(currentTime / duration);
          }}
        />
      )}

      <button
        type="button"
        onClick={goPrev}
        aria-label="Previous story"
        className="absolute inset-y-0 left-0 z-10 w-1/3 cursor-pointer"
      />
      <button
        type="button"
        onClick={goNext}
        aria-label="Next story"
        className="absolute inset-y-0 right-0 z-10 w-2/3 cursor-pointer"
      />

      {story.caption && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/80 to-transparent px-6 pb-10 pt-16">
          <p className="whitespace-pre-wrap break-words text-center text-base font-medium text-white">{story.caption}</p>
        </div>
      )}
    </div>
  );
}
