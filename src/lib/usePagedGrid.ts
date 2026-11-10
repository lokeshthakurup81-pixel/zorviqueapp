import { useCallback, useEffect, useState } from 'react';
import { GRID_PAGE_SIZE, type GridEntry } from '@/lib/api/profileGrid';
import { getErrorMessage } from '@/lib/errors';

type LoadPage = (before: string | null) => Promise<GridEntry[]>;

export function usePagedGrid(loadPage: LoadPage) {
  const [items, setItems] = useState<GridEntry[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    loadPage(null)
      .then((page) => {
        if (cancelled) return;
        setItems(page);
        setHasMore(page.length === GRID_PAGE_SIZE);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load this tab. Please try again.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [loadPage, reloadKey]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  async function loadMore() {
    if (!items || items.length === 0 || loadingMore || !hasMore) return;
    setLoadingMore(true);
    setError(null);
    try {
      const page = await loadPage(items[items.length - 1].sortAt);
      setItems((prev) => [...(prev ?? []), ...page]);
      setHasMore(page.length === GRID_PAGE_SIZE);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load more. Please try again.'));
    } finally {
      setLoadingMore(false);
    }
  }

  return { items, setItems, loading, loadingMore, hasMore, error, reload, loadMore };
}
