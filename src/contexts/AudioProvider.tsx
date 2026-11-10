import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { AudioContext, type AudioContextValue } from '@/contexts/audio-context';

export default function AudioProvider({ children }: { children: ReactNode }) {
  const [muted, setMuted] = useState(true);
  const soundOwnerRef = useRef<HTMLVideoElement | null>(null);

  const claimSound = useCallback((video: HTMLVideoElement) => {
    const previous = soundOwnerRef.current;
    if (previous && previous !== video) previous.muted = true;
    soundOwnerRef.current = video;
  }, []);

  const releaseSound = useCallback((video: HTMLVideoElement) => {
    if (soundOwnerRef.current === video) soundOwnerRef.current = null;
  }, []);

  const value = useMemo<AudioContextValue>(
    () => ({ muted, setMuted, claimSound, releaseSound }),
    [muted, claimSound, releaseSound]
  );

  return <AudioContext.Provider value={value}>{children}</AudioContext.Provider>;
}
