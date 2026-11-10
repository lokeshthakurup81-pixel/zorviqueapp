const SOUND_KEY_PREFIX = 'zorvique:reel-sound:';

export function readSoundPreference(viewerId: string): boolean {
  try {
    return window.localStorage.getItem(`${SOUND_KEY_PREFIX}${viewerId}`) === 'on';
  } catch {
    return false;
  }
}

export function writeSoundPreference(viewerId: string, on: boolean): void {
  try {
    window.localStorage.setItem(`${SOUND_KEY_PREFIX}${viewerId}`, on ? 'on' : 'off');
  } catch {
    return;
  }
}
