import { useCallback, useEffect, useState, type RefObject } from 'react';
import { useAudio } from '@/contexts/audio-context';

type PlaybackOutcome = {
  onBlocked: () => void;
  onStarted: () => void;
  onFailed: () => void;
};

function startPlayback(video: HTMLVideoElement, outcome: PlaybackOutcome) {
  video.play().then(outcome.onStarted, (err: unknown) => {
    if (!(err instanceof DOMException) || err.name === 'AbortError') return;
    if (err.name === 'NotAllowedError') {
      video.muted = true;
      outcome.onBlocked();
      video.play().catch(() => undefined);
      return;
    }
    outcome.onFailed();
  });
}

export function useSyncedVideo(videoRef: RefObject<HTMLVideoElement>, visible: boolean) {
  const { muted, setMuted, claimSound, releaseSound } = useAudio();
  const [needsTap, setNeedsTap] = useState(false);
  const [failed, setFailed] = useState(false);

  const play = useCallback(
    (video: HTMLVideoElement) =>
      startPlayback(video, {
        onBlocked: () => setNeedsTap(true),
        onStarted: () => setNeedsTap(false),
        onFailed: () => setFailed(true),
      }),
    []
  );

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!visible) {
      video.pause();
      setNeedsTap(false);
      return;
    }
    video.muted = muted;
    if (!muted) claimSound(video);
    play(video);
    return () => releaseSound(video);
  }, [videoRef, visible, muted, claimSound, releaseSound, play]);

  const enableSound = useCallback(() => {
    setMuted(false);
    const video = videoRef.current;
    if (!video) return;
    video.muted = false;
    claimSound(video);
    play(video);
  }, [videoRef, setMuted, claimSound, play]);

  const retry = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    setFailed(false);
    video.muted = muted;
    video.load();
    if (visible) play(video);
  }, [videoRef, visible, muted, play]);

  const handleError = useCallback(() => setFailed(true), []);

  const toggleMuted = useCallback(() => setMuted(!muted), [setMuted, muted]);

  return { muted, toggleMuted, needsTap, failed, enableSound, retry, handleError };
}
