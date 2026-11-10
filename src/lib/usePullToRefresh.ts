import { useEffect, useRef, useState } from 'react';

const TRIGGER_DISTANCE = 72;
const MAX_DISTANCE = 120;
const DAMPING = 0.5;

export function usePullToRefresh(onRefresh: () => Promise<void>) {
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startYRef = useRef<number | null>(null);
  const distanceRef = useRef(0);
  const refreshingRef = useRef(false);
  const refreshRef = useRef(onRefresh);

  useEffect(() => {
    refreshRef.current = onRefresh;
  });

  useEffect(() => {
    function setDistance(next: number) {
      distanceRef.current = next;
      setPull(next);
    }

    function handleStart(event: TouchEvent) {
      startYRef.current = window.scrollY <= 0 && !refreshingRef.current ? event.touches[0].clientY : null;
    }

    function handleMove(event: TouchEvent) {
      if (startYRef.current === null) return;
      const delta = event.touches[0].clientY - startYRef.current;
      setDistance(delta > 0 ? Math.min(MAX_DISTANCE, delta * DAMPING) : 0);
    }

    async function handleEnd() {
      const started = startYRef.current;
      startYRef.current = null;
      if (started === null) return;
      if (distanceRef.current < TRIGGER_DISTANCE) {
        setDistance(0);
        return;
      }
      refreshingRef.current = true;
      setRefreshing(true);
      setDistance(TRIGGER_DISTANCE);
      try {
        await refreshRef.current();
      } finally {
        refreshingRef.current = false;
        setRefreshing(false);
        setDistance(0);
      }
    }

    window.addEventListener('touchstart', handleStart, { passive: true });
    window.addEventListener('touchmove', handleMove, { passive: true });
    window.addEventListener('touchend', handleEnd);
    window.addEventListener('touchcancel', handleEnd);
    return () => {
      window.removeEventListener('touchstart', handleStart);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleEnd);
      window.removeEventListener('touchcancel', handleEnd);
    };
  }, []);

  return { pull, refreshing };
}
