import { useState, type FormEvent } from 'react';
import Alert from '@/components/Alert';
import Button from '@/components/Button';
import { TextAreaField, TextField } from '@/components/FormFields';
import AvatarUploader from '@/components/profile/AvatarUploader';
import { isUsernameAvailable, updateOwnProfile } from '@/lib/api/profiles';
import { useAuth } from '@/contexts/auth-context';
import { getErrorMessage } from '@/lib/errors';
import { LIMITS, normalizeUsername, normalizeWebsite, validateBio, validateFullName, validateUsername, validateWebsite } from '@/lib/validation';
import type { Profile } from '@/lib/types';

type FieldErrors = Partial<Record<'fullName' | 'username' | 'bio' | 'website', string | null>>;

type EditProfilePageProps = {
  profile: Profile;
};

export default function EditProfilePage({ profile }: EditProfilePageProps) {
  const { refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(profile.full_name);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [website, setWebsite] = useState(profile.website);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function checkUsername() {
    const clean = normalizeUsername(username);
    if (clean === profile.username || validateUsername(clean)) return;
    try {
      const available = await isUsernameAvailable(clean);
      if (!available) setFieldErrors((prev) => ({ ...prev, username: 'That username is already taken.' }));
    } catch {
      setFieldErrors((prev) => ({ ...prev, username: "Couldn't check that username. You can still try saving." }));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanUsername = normalizeUsername(username);
    const cleanWebsite = normalizeWebsite(website);
    const errors: FieldErrors = {
      fullName: validateFullName(fullName),
      username: validateUsername(cleanUsername),
      bio: validateBio(bio),
      website: validateWebsite(cleanWebsite),
    };
    setFieldErrors(errors);
    setFormError(null);
    setSuccess(null);
    if (Object.values(errors).some(Boolean)) return;

    setSaving(true);
    try {
      if (cleanUsername !== profile.username) {
        const available = await isUsernameAvailable(cleanUsername);
        if (!available) {
          setFieldErrors((prev) => ({ ...prev, username: 'That username is already taken.' }));
          return;
        }
      }

      await updateOwnProfile(profile.id, {
        full_name: fullName.trim(),
        username: cleanUsername,
        bio: bio.trim(),
        website: cleanWebsite,
      });
      setUsername(cleanUsername);
      setWebsite(cleanWebsite);
      await refreshProfile();
      setSuccess('Your profile has been saved.');
    } catch (err) {
      setFormError(getErrorMessage(err, "We couldn't save your profile. Please try again."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="animate-fade-up">
        <h1 className="text-2xl font-semibold tracking-tight text-white">Edit profile</h1>
        <p className="mt-1 text-sm text-ink-300">Update how you appear to other ZORVIQUE members.</p>
      </header>

      <section className="card p-6 animate-fade-up">
        <h2 className="text-base font-semibold text-white">Profile photo</h2>
        <p className="mt-1 text-sm text-ink-400">JPG, PNG, WebP or GIF up to 2 MB.</p>
        <div className="mt-5">
          <AvatarUploader profile={profile} />
        </div>
      </section>

      <form onSubmit={handleSubmit} noValidate className="card space-y-5 p-6 animate-fade-up">
        <h2 className="text-base font-semibold text-white">Details</h2>
        <TextField
          label="Full name"
          autoComplete="name"
          value={fullName}
          maxLength={LIMITS.fullName + 20}
          onChange={(e) => setFullName(e.target.value)}
          error={fieldErrors.fullName}
        />
        <TextField
          label="Username"
          autoComplete="username"
          value={username}
          maxLength={40}
          onChange={(e) => setUsername(e.target.value)}
          onBlur={checkUsername}
          error={fieldErrors.username}
          hint="3 to 30 characters: letters, numbers and underscores."
        />
        <TextAreaField
          label="Bio"
          value={bio}
          maxLength={LIMITS.bio + 20}
          onChange={(e) => setBio(e.target.value)}
          error={fieldErrors.bio}
          hint={`${bio.length}/${LIMITS.bio} characters`}
        />
        <TextField
          label="Website"
          type="url"
          inputMode="url"
          autoComplete="url"
          placeholder="example.com"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          error={fieldErrors.website}
        />

        {formError && <Alert>{formError}</Alert>}
        {success && <Alert tone="success">{success}</Alert>}

        <div className="flex justify-end">
          <Button type="submit" loading={saving}>
            Save changes
          </Button>
        </div>
      </form>
    </div>
  );
}
