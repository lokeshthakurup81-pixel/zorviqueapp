import { Clapperboard, Grid3x3, Repeat2, SquareUser, type LucideIcon } from 'lucide-react';
import { useCallback, useState } from 'react';
import Alert from '@/components/Alert';
import Button from '@/components/Button';
import ProfileGridTile from '@/components/profile/ProfileGridTile';
import ProfilePostDialog from '@/components/profile/ProfilePostDialog';
import { fetchProfileGridPage, type GridEntry, type ProfileGridTab } from '@/lib/api/profileGrid';
import { navigate } from '@/lib/navigation';
import { usePagedGrid } from '@/lib/usePagedGrid';

const EMPTY_COPY: Record<ProfileGridTab, { title: string; body: string; Icon: LucideIcon }> = {
  posts: {
    title: 'No posts yet',
    body: 'Posts shared by this member will appear here in a grid.',
    Icon: Grid3x3,
  },
  reels: {
    title: 'No reels yet',
    body: 'Short videos shared by this member will appear here.',
    Icon: Clapperboard,
  },
  reposts: {
    title: 'No reposts yet',
    body: 'Posts and reels this member reposts will appear here.',
    Icon: Repeat2,
  },
  tagged: {
    title: 'No tagged posts',
    body: 'Posts this member is tagged in will appear here.',
    Icon: SquareUser,
  },
};

type ProfileGridProps = {
  tab: ProfileGridTab;
  profileId: string;
  viewerId: string;
  onPostDeleted: () => void;
};

export default function ProfileGrid({ tab, profileId, viewerId, onPostDeleted }: ProfileGridProps) {
  const loadPage = useCallback(
    (before: string | null) => fetchProfileGridPage(tab, profileId, before),
    [tab, profileId]
  );
  const grid = usePagedGrid(loadPage);
  const [openPostId, setOpenPostId] = useState<string | null>(null);

  const items = grid.items;
  const openEntry = items?.find((entry) => entry.post.id === openPostId) ?? null;

  function handleOpen(entry: GridEntry) {
    if (tab === 'reels') {
      navigate(`/reels?user=${profileId}&reel=${entry.post.id}`);
      return;
    }
    setOpenPostId(entry.post.id);
  }

  function replacePost(post: GridEntry['post']) {
    grid.setItems((prev) => prev?.map((entry) => (entry.post.id === post.id ? { ...entry, post } : entry)) ?? prev);
  }

  function removePost(postId: string) {
    grid.setItems((prev) => prev?.filter((entry) => entry.post.id !== postId) ?? prev);
    setOpenPostId(null);
    onPostDeleted();
  }

  if (grid.loading && !items) {
    return (
      <div className="grid grid-cols-3 gap-0.5" role="status" aria-label="Loading">
        {Array.from({ length: 9 }, (_, index) => (
          <div key={index} className="aspect-square animate-pulse bg-ink-800/70" />
        ))}
      </div>
    );
  }

  if (grid.error && !items) {
    return (
      <div className="flex flex-col items-center gap-4 p-6">
        <Alert>{grid.error}</Alert>
        <Button variant="secondary" onClick={grid.reload}>
          Try again
        </Button>
      </div>
    );
  }

  if (!items || items.length === 0) {
    const copy = EMPTY_COPY[tab];
    return (
      <div className="flex flex-col items-center gap-4 px-6 py-14 text-center animate-fade-up">
        <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/20 text-ink-300">
          <copy.Icon className="h-7 w-7" aria-hidden />
        </span>
        <div>
          <p className="text-lg font-semibold text-white">{copy.title}</p>
          <p className="mt-2 text-sm text-ink-400">{copy.body}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ul className="grid grid-cols-3 gap-0.5 animate-fade-up">
        {items.map((entry) => (
          <li key={entry.post.id}>
            <ProfileGridTile entry={entry} tab={tab} onOpen={handleOpen} />
          </li>
        ))}
      </ul>

      {grid.error && <Alert>{grid.error}</Alert>}

      {grid.hasMore && (
        <div className="flex justify-center pb-2">
          <Button variant="secondary" onClick={grid.loadMore} loading={grid.loadingMore}>
            Load more
          </Button>
        </div>
      )}

      {openEntry && (
        <ProfilePostDialog
          post={openEntry.post}
          viewerId={viewerId}
          onUpdate={replacePost}
          onDelete={removePost}
          onClose={() => setOpenPostId(null)}
        />
      )}
    </div>
  );
}
