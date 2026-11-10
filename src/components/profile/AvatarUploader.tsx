import { Camera } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import Alert from '@/components/Alert';
import Avatar from '@/components/Avatar';
import Button from '@/components/Button';
import { uploadAvatar, updateOwnProfile } from '@/lib/api/profiles';
import { useAuth } from '@/contexts/auth-context';
import { getErrorMessage } from '@/lib/errors';
import { AVATAR_ACCEPT, validateAvatarFile } from '@/lib/validation';
import type { Profile } from '@/lib/types';

type AvatarUploaderProps = {
  profile: Profile;
};

export default function AvatarUploader({ profile }: AvatarUploaderProps) {
  const { refreshProfile } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const displayName = profile.full_name || profile.username;

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const validation = validateAvatarFile(file);
    if (validation) {
      setError(validation);
      return;
    }

    setError(null);
    setUploading(true);
    try {
      const url = await uploadAvatar(profile.id, file);
      await updateOwnProfile(profile.id, { avatar_url: url });
      await refreshProfile();
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't upload your photo. Please try again."));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
      <div className="relative">
        <Avatar name={displayName} src={profile.avatar_url} size="lg" />
        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center rounded-full bg-ink-950/70 text-xs font-medium text-ink-100">
            Saving
          </div>
        )}
      </div>
      <div className="space-y-3">
        <input
          ref={inputRef}
          type="file"
          accept={AVATAR_ACCEPT}
          onChange={handleFileChange}
          className="sr-only"
          disabled={uploading}
        />
        <Button variant="secondary" onClick={() => inputRef.current?.click()} loading={uploading}>
          <Camera className="h-4 w-4" aria-hidden />
          Change photo
        </Button>
        {error && <Alert>{error}</Alert>}
      </div>
    </div>
  );
}
