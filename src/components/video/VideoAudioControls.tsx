import { RefreshCw, Volume2, VolumeX } from 'lucide-react';

type SoundToggleProps = {
  muted: boolean;
  onToggle: () => void;
};

export function SoundToggle({ muted, onToggle }: SoundToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={muted ? 'Unmute video' : 'Mute video'}
      aria-pressed={!muted}
      className={`inline-flex h-9 items-center gap-1.5 rounded-full border bg-black/60 px-3 text-xs font-semibold backdrop-blur transition duration-200 hover:bg-black/80 active:scale-95 ${
        muted ? 'border-white/20 text-white' : 'border-neon-blue/60 text-neon-blue-soft shadow-md shadow-neon-blue/20'
      }`}
    >
      {muted ? <VolumeX className="h-4 w-4" aria-hidden /> : <Volume2 className="h-4 w-4" aria-hidden />}
      <span>{muted ? 'Muted' : 'Sound on'}</span>
    </button>
  );
}

export function TapToEnableSound({ onEnable }: { onEnable: () => void }) {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/40 animate-fade-up">
      <button
        type="button"
        onClick={onEnable}
        className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-neon-purple to-neon-blue px-6 py-3 text-sm font-semibold text-ink-950 shadow-lg shadow-neon-purple/30 transition hover:brightness-110 active:scale-95"
      >
        <Volume2 className="h-4 w-4" aria-hidden />
        Tap to enable sound
      </button>
    </div>
  );
}

export function VideoErrorNotice({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/70 p-6 text-center">
      <p className="text-sm font-medium text-white/90">This video couldn't be played.</p>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/20 active:scale-95"
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden />
        Try again
      </button>
    </div>
  );
}
