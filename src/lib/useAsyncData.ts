import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '@/lib/errors';

type AsyncState<T> = {
  data: T | null;
  error: string | null;
  loading: boolean;
};

export function useAsyncData<T>(key: string, load: () => Promise<T>, options?: { skip?: boolean }) {
  const loadRef = useRef(load);
  const skip = options?.skip ?? false;
  const [state, setState] = useState<AsyncState<T>>(skip ? { data: null, error: null, loading: false } : { data: null, error: null, loading: true });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    loadRef.current = load;
  });

  useEffect(() => {
    if (skip) {
      setState({ data: null, error: null, loading: false });
      return;
    }
    let active = true;
    setState((prev) => ({ ...prev, loading: true, error: null }));
    loadRef.current()
      .then((data) => {
        if (active) setState({ data, error: null, loading: false });
      })
      .catch((err: unknown) => {
        if (active) {
          setState({
            data: null,
            error: getErrorMessage(err, 'Something went wrong. Please try again.'),
            loading: false,
          });
        }
      });
    return () => {
      active = false;
    };
  }, [key, version, skip]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const setData = useCallback(
    (updater: (prev: T | null) => T | null) =>
      setState((prev) => ({ ...prev, data: updater(prev.data) })),
    []
  );

  return { ...state, reload, setData };
}
