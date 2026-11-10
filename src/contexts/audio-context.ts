import { createContext, useContext } from 'react';

export type AudioContextValue = {
  muted: boolean;
  setMuted: (next: boolean) => void;
  claimSound: (video: HTMLVideoElement) => void;
  releaseSound: (video: HTMLVideoElement) => void;
};

export const AudioContext = createContext<AudioContextValue | null>(null);

export function useAudio(): AudioContextValue {
  const value = useContext(AudioContext);
  if (!value) throw new Error('useAudio must be used inside AudioProvider');
  return value;
}
