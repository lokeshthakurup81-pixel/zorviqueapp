import { useCallback, useEffect, useRef, useState } from 'react';
import { FEED_PAGE_SIZE } from '@/lib/api/posts';
import { getErrorMessage } from '@/lib/errors';
import type { Post } from '@/lib/types';

type LoadPage = (before: string | null) => Promise<Post[]>;

export function useFeedPages(viewerId: string, loadPage: LoadPage) {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestRef = useRef(0);

  const refresh = useCallback(async () => {
    const requestId = ++requestRef.current;
    setError(null);
    setLoading(true);
    try {
      const page = await loadPage(null);
      if (requestId !== requestRef.current) return;
      setPosts(page);
      setHasMore(page.length === FEED_PAGE_SIZE);
    } catch (err) {
      if (requestId !== requestRef.current) return;
      setError(getErrorMessage(err, 'Could not load posts. Please try again.'));
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }, [loadPage]);

  useEffect(() => {
    void refresh();
  }, [viewerId, refresh]);

  const loadMore = useCallback(async () => {
    if (!posts || posts.length === 0 || loadingMore || !hasMore) return;
    const requestId = requestRef.current;
    const before = posts[posts.length - 1].created_at;
    setLoadingMore(true);
    try {
      const page = await loadPage(before);
      if (requestId !== requestRef.current) return;
      setPosts((prev) => {
        const known = new Set((prev ?? []).map((post) => post.id));
        return [...(prev ?? []), ...page.filter((post) => !known.has(post.id))];
      });
      setHasMore(page.length === FEED_PAGE_SIZE);
    } catch (err) {
      if (requestId !== requestRef.current) return;
      setError(getErrorMessage(err, 'Could not load more posts. Please try again.'));
    } finally {
      setLoadingMore(false);
    }
  }, [posts, loadingMore, hasMore, loadPage]);

  return { posts, setPosts, loading, loadingMore, hasMore, error, refresh, loadMore };
}
