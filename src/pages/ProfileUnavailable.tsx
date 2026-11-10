import { useState } from 'react';
import Alert from '@/components/Alert';
import AuthLayout from '@/components/AuthLayout';
import Button from '@/components/Button';
import { useAuth } from '@/contexts/auth-context';

export default function ProfileUnavailable() {
  const { profileError, refreshProfile, signOut } = useAuth();
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleSignOut() {
    setLoggingOut(true);
    setLogoutError(await signOut());
    setLoggingOut(false);
  }

  return (
    <AuthLayout
      title="We could not load your profile"
      subtitle="You are signed in, but your profile details are not available right now."
    >
      <div className="space-y-5">
        <Alert>{profileError ?? 'Your profile could not be found. Try again in a moment, or log out and back in.'}</Alert>
        {logoutError && <Alert>{logoutError}</Alert>}
        <Button fullWidth onClick={() => void refreshProfile()}>
          Try again
        </Button>
        <Button variant="secondary" fullWidth loading={loggingOut} onClick={handleSignOut}>
          Log out
        </Button>
      </div>
    </AuthLayout>
  );
}
