import { useState } from 'react';
import Alert from '@/components/Alert';
import { useAuth } from '@/contexts/auth-context';
import { updateOwnProfile, type ProfileChanges } from '@/lib/api/profiles';
import { getErrorMessage } from '@/lib/errors';
import type { Profile } from '@/lib/types';

type PreferenceKey = 'notify_follows' | 'notify_likes' | 'notify_comments';

const PREFERENCES: { key: PreferenceKey; label: string; description: string }[] = [
  { key: 'notify_follows', label: 'New followers', description: 'When someone starts following you.' },
  { key: 'notify_likes', label: 'Likes', description: 'When someone likes one of your posts.' },
  { key: 'notify_comments', label: 'Comments', description: 'When someone comments on your posts.' },
];

type NotificationPreferencesProps = {
  viewer: Profile;
};

export default function NotificationPreferences({ viewer }: NotificationPreferencesProps) {
  const { refreshProfile } = useAuth();
  const [values, setValues] = useState<Pick<Profile, PreferenceKey>>({
    notify_follows: viewer.notify_follows,
    notify_likes: viewer.notify_likes,
    notify_comments: viewer.notify_comments,
  });
  const [pending, setPending] = useState<PreferenceKey | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function toggle(key: PreferenceKey) {
    const previous = values[key];
    const next = !previous;
    setValues((prev) => ({ ...prev, [key]: next }));
    setPending(key);
    setError(null);
    try {
      const changes: ProfileChanges = { [key]: next };
      await updateOwnProfile(viewer.id, changes);
      await refreshProfile();
    } catch (err) {
      setValues((prev) => ({ ...prev, [key]: previous }));
      setError(getErrorMessage(err, "We couldn't save that preference. Please try again."));
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-4">
      <ul className="divide-y divide-white/10">
        {PREFERENCES.map((item) => {
          const on = values[item.key];
          return (
            <li key={item.key} className="flex items-center justify-between gap-4 py-4">
              <div className="min-w-0">
                <p id={`${item.key}-label`} className="text-sm font-medium text-white">
                  {item.label}
                </p>
                <p className="mt-1 text-sm text-ink-400">{item.description}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={on}
                aria-labelledby={`${item.key}-label`}
                disabled={pending === item.key}
                onClick={() => toggle(item.key)}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition duration-300 disabled:opacity-60 ${
                  on ? 'bg-gradient-to-r from-neon-purple to-neon-blue shadow-[0_0_14px_rgba(168,85,247,0.45)]' : 'bg-ink-700'
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-full bg-white shadow transition-transform duration-300 ${
                    on ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </li>
          );
        })}
      </ul>
      {error && <Alert>{error}</Alert>}
    </div>
  );
}
