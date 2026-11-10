import { Clapperboard, Eye, Repeat2 } from 'lucide-react';
import type { GridEntry, ProfileGridTab } from '@/lib/api/profileGrid';
import { formatCount } from '@/lib/format';

type ProfileGridTileProps = {
  entry: GridEntry;
  tab: ProfileGridTab;
  onOpen: (entry: GridEntry) => void;
};

export default function ProfileGridTile({ entry, tab, onOpen }: ProfileGridTileProps) {
  const { post } = entry;
  const isVideo = Boolean(post.video_url);
  const label = post.body.trim() || (isVideo ? 'Video post' : 'Text post');

  return (
    <button
      type="button"
      onClick={() => onOpen(entry)}
      aria-label={label.slice(0, 120)}
      className="group relative block aspect-square w-full overflow-hidden bg-ink-900 focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-neon-blue"
    >
      {isVideo ? (
        <video
          src={`${post.video_url}#t=0.1`}
          muted
          playsInline
          preload="metadata"
          aria-hidden
          tabIndex={-1}
          className="pointer-events-none h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-ink-800 via-ink-900 to-ink-950 p-3 transition duration-500 group-hover:scale-105">
          <p className="line-clamp-5 break-words text-left text-xs leading-snug text-ink-200">{post.body}</p>
        </div>
      )}

      {tab === 'reposts' && (
        <span className="absolute left-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur">
          <Repeat2 className="h-3.5 w-3.5" aria-hidden />
        </span>
      )}

      {isVideo && (
        <span className="absolute right-1.5 top-1.5 text-white drop-shadow">
          <Clapperboard className="h-4 w-4" aria-hidden />
        </span>
      )}

      {isVideo && (
        <span className="absolute bottom-1.5 left-1.5 flex items-center gap-1 text-[11px] font-semibold tabular-nums text-white drop-shadow">
          <Eye className="h-3.5 w-3.5" aria-hidden />
          {formatCount(post.view_count)}
        </span>
      )}
    </button>
  );
}
