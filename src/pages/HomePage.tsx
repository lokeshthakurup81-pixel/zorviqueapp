import { RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Alert from '@/components/Alert';
import FeedSkeleton from '@/components/feed/FeedSkeleton';
import HomeFeedCard from '@/components/feed/HomeFeedCard';
import PostComposer from '@/components/feed/PostComposer';
import HomeCreateSheet from '@/components/home/HomeCreateSheet';
import HomeHeader from '@/components/home/HomeHeader';
import ModalSheet from '@/components/ModalSheet';
import StoryPublisher from '@/components/stories/StoryPublisher';
import StoryRail from '@/components/stories/StoryRail';
import StoryViewer from '@/components/stories/StoryViewer';
import { fetchFollowingIds } from '@/lib/api/search';
import { fetchUnreadCount } from '@/lib/api/notifications';
import { fetchFeedPage } from '@/lib/api/posts';
import { fetchReelEngagement, type ReelEngagement } from '@/lib/api/reelActions';
import { fetchActiveStories } from '@/lib/api/stories';
import { getErrorMessage } from '@/lib/errors';
import { groupActiveStories } from '@/lib/storyGroups';
import { readSeenStoryIds } from '@/lib/storySeen';
import { useAsyncData } from '@/lib/useAsyncData';
import { useFeedPages } from '@/lib/useFeedPages';
import { usePullToRefresh } from '@/lib/usePullToRefresh';
import { useRequireAuth } from '@/lib/useRequireAuth';
import { isGuestId } from '@/lib/guest';
import type { Post, Profile, Story } from '@/lib/types';

type HomePageProps = {
  viewer: Profile;
};

export default function HomePage({ viewer }: HomePageProps) {
  const feed = useFeedPages(viewer.id, fetchFeedPage);
  const stories = useAsyncData(`stories:${viewer.id}`, fetchActiveStories);
  const unread = useAsyncData(`unread:${viewer.id}`, () => fetchUnreadCount(viewer.id), { skip: isGuestId(viewer.id) });
  const { guard, prompt } = useRequireAuth();
  const groups = useMemo(() => groupActiveStories(stories.data ?? []), [stories.data]);
  const [seenIds, setSeenIds] = useState(() => readSeenStoryIds(viewer.id));
  const [viewerGroupIndex, setViewerGroupIndex] = useState<number | null>(null);
  const [publisherOpen, setPublisherOpen] = useState(false);
  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const [postComposerOpen, setPostComposerOpen] = useState(false);
  const [engagement, setEngagement] = useState<Record<string, ReelEngagement>>({});
  const [followingIds, setFollowingIds] = useState<Set<string>>(() => new Set());
  const [extrasError, setExtrasError] = useState<string | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const { loadMore, refresh: refreshFeed, posts } = feed;
  const { reload: reloadStories } = stories;

  const handleRefresh = useCallback(async () => {
    reloadStories();
    await refreshFeed();
  }, [reloadStories, refreshFeed]);
  const { pull, refreshing } = usePullToRefresh(handleRefresh);

  const postIdsKey = (posts ?? []).map((post) => post.id).join(',');
  const authorIdsKey = useMemo(
    () =>
      Array.from(new Set((posts ?? []).map((post) => post.user_id).filter((id) => id !== viewer.id))).join(','),
    [posts, viewer.id]
  );

  useEffect(() => {
    if (!postIdsKey) return;
    let active = true;
    fetchReelEngagement(postIdsKey.split(','), viewer.id)
      .then((next) => {
        if (!active) return;
        setEngagement((prev) => ({ ...prev, ...next }));
      })
      .catch((err: unknown) => {
        if (active) setExtrasError(getErrorMessage(err, "Couldn't load post actions. Please try again."));
      });
    return () => {
      active = false;
    };
  }, [postIdsKey, viewer.id]);

  useEffect(() => {
    if (!authorIdsKey || isGuestId(viewer.id)) return;
    let active = true;
    fetchFollowingIds(viewer.id, authorIdsKey.split(','))
      .then((next) => {
        if (!active) return;
        setFollowingIds((prev) => new Set([...prev, ...next]));
      })
      .catch((err: unknown) => {
        if (active) setExtrasError(getErrorMessage(err, "Couldn't load who you follow. Please try again."));
      });
    return () => {
      active = false;
    };
  }, [authorIdsKey, viewer.id]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void loadMore();
      },
      { rootMargin: '600px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [loadMore]);

  function replacePost(next: Post) {
    feed.setPosts((prev) => (prev ? prev.map((p) => (p.id === next.id ? next : p)) : prev));
  }

  function removePost(postId: string) {
    feed.setPosts((prev) => (prev ? prev.filter((p) => p.id !== postId) : prev));
  }

  function handleEngagementChange(postId: string, next: ReelEngagement) {
    setEngagement((prev) => ({ ...prev, [postId]: next }));
  }

  function handleFollowChange(authorId: string, next: boolean) {
    setFollowingIds((prev) => {
      const updated = new Set(prev);
      if (next) updated.add(authorId);
      else updated.delete(authorId);
      return updated;
    });
  }

  function handleStoryPublished(story: Story) {
    stories.setData((prev) => [story, ...(prev ?? [])]);
  }

  function openCreateAction(action: () => void) {
    if (isGuestId(viewer.id)) {
      guard(() => undefined);
      return;
    }
    action();
  }

  function closeViewer() {
    setViewerGroupIndex(null);
    setSeenIds(readSeenStoryIds(viewer.id));
  }

  return (
    <div className="min-h-full">
      <HomeHeader unreadCount={unread.data ?? 0} onCreate={() => openCreateAction(() => setCreateMenuOpen(true))} />

      <div
        className="flex items-center justify-center overflow-hidden transition-[height] duration-200"
        style={{ height: refreshing ? 72 : pull }}
        aria-hidden={!refreshing && pull === 0}
      >
        <RefreshCw
          className={`h-5 w-5 text-ink-300 ${refreshing ? 'animate-spin' : ''}`}
          style={refreshing ? undefined : { transform: `rotate(${pull * 3}deg)`, opacity: Math.min(1, pull / 72) }}
          aria-hidden
        />
      </div>

      <section className="space-y-3 border-b border-white/10 px-4 pb-4 pt-4">
        {stories.loading && !stories.data && <p className="text-xs text-ink-400">Loading stories...</p>}

        {stories.data && (
          <StoryRail
            viewer={viewer}
            groups={groups}
            seenIds={seenIds}
            error={stories.error}
            onOpenGroup={setViewerGroupIndex}
            onPublish={() => openCreateAction(() => setPublisherOpen(true))}
            onRetry={stories.reload}
          />
        )}

        {stories.error && !stories.data && (
          <Alert>
            {stories.error}{' '}
            <button type="button" onClick={stories.reload} className="font-semibold underline underline-offset-2">
              Try again
            </button>
          </Alert>
        )}
      </section>

      {extrasError && (
        <div className="px-4 pt-4">
          <Alert>{extrasError}</Alert>
        </div>
      )}

      {feed.loading && !posts && <FeedSkeleton />}

      {feed.error && (
        <div className="px-4 pb-4">
          <Alert>
            {feed.error}{' '}
            <button type="button" onClick={feed.refresh} className="font-semibold underline underline-offset-2">
              Try again
            </button>
          </Alert>
        </div>
      )}

      {posts?.length === 0 && (
        <div className="px-4 py-12 text-center animate-fade-up">
          <p className="font-semibold text-white">Nothing here yet</p>
          <p className="mt-2 text-sm text-ink-300">Tap the + at the top to share your first post.</p>
        </div>
      )}

      {posts?.map((post) => (
        <HomeFeedCard
          key={post.id}
          post={post}
          viewerId={viewer.id}
          engagement={engagement[post.id] ?? { reposted: false, saved: false, repostCount: 0, saveCount: 0, shareCount: 0 }}
          following={post.user_id !== viewer.id && followingIds.has(post.user_id)}
          onUpdate={replacePost}
          onEngagementChange={handleEngagementChange}
          onFollowChange={handleFollowChange}
          onDeleted={removePost}
        />
      ))}

      {feed.loadingMore && (
        <p className="py-6 text-center text-xs text-ink-400" role="status">
          Loading more posts...
        </p>
      )}

      {posts && posts.length > 0 && !feed.hasMore && !feed.loadingMore && (
        <p className="py-6 text-center text-xs text-ink-500">You are all caught up.</p>
      )}

      <div ref={sentinelRef} className="h-px" aria-hidden />

      {createMenuOpen && (
        <HomeCreateSheet
          onNewPost={() => {
            setCreateMenuOpen(false);
            openCreateAction(() => setPostComposerOpen(true));
          }}
          onNewStory={() => {
            setCreateMenuOpen(false);
            openCreateAction(() => setPublisherOpen(true));
          }}
          onClose={() => setCreateMenuOpen(false)}
        />
      )}

      {postComposerOpen && (
        <ModalSheet label="New post" onClose={() => setPostComposerOpen(false)}>
          <div className="w-full space-y-2">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPostComposerOpen(false)}
                className="rounded-lg px-3 py-1.5 text-sm text-ink-200 transition hover:bg-white/5 hover:text-white"
              >
                Close
              </button>
            </div>
            <div className="max-h-[calc(100dvh-7rem)] overflow-y-auto overscroll-contain">
              <PostComposer
                viewer={viewer}
                onPosted={(post) => {
                  feed.setPosts((prev) => [post, ...(prev ?? [])]);
                  setPostComposerOpen(false);
                }}
              />
            </div>
          </div>
        </ModalSheet>
      )}

      {viewerGroupIndex !== null && (
        <StoryViewer
          groups={groups}
          initialGroupIndex={viewerGroupIndex}
          viewerId={viewer.id}
          onClose={closeViewer}
        />
      )}

      {publisherOpen && (
        <StoryPublisher
          viewer={viewer}
          onClose={() => setPublisherOpen(false)}
          onPublished={handleStoryPublished}
        />
      )}
      {prompt}
    </div>
  );
}
