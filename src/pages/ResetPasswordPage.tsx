import { useState, type FormEvent } from 'react';
import Alert from '@/components/Alert';
import AuthLayout from '@/components/AuthLayout';
import Button from '@/components/Button';
import Link from '@/components/Link';
import { TextField } from '@/components/FormFields';
import { useAuth } from '@/contexts/auth-context';
import { supabase } from '@/lib/supabase';
import { getErrorMessage } from '@/lib/errors';
import { navigate } from '@/lib/navigation';
import { validateConfirmPassword, validatePassword } from '@/lib/validation';

export default function ResetPasswordPage() {
  const { session } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!session) {
    return (
      <AuthLayout
        title="Link expired"
        subtitle="This password reset link is invalid or has already been used."
        footer={
          <Link to="/forgot-password" className="font-semibold text-neon-blue hover:underline">
            Request a new link
          </Link>
        }
      >
        <Alert tone="info">Reset links are single use and expire after a short time. Request a fresh one to continue.</Alert>
      </AuthLayout>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextPasswordError = validatePassword(password);
    const nextConfirmError = validateConfirmPassword(password, confirm);
    setPasswordError(nextPasswordError);
    setConfirmError(nextConfirmError);
    setFormError(null);
    if (nextPasswordError || nextConfirmError) return;

    setSubmitting(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSubmitting(false);

    if (error) {
      setFormError(getErrorMessage(error, "We couldn't update your password. Please try again."));
      return;
    }
    navigate('/home', { replace: true });
  }

  return (
    <AuthLayout title="Choose a new password" subtitle="Make it at least 8 characters with a letter and a number.">
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <TextField
          label="New password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={passwordError}
        />
        <TextField
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          placeholder="Repeat your new password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={confirmError}
        />
        {formError && <Alert>{formError}</Alert>}
        <Button type="submit" fullWidth loading={submitting}>
          Update password
        </Button>
      </form>
    </AuthLayout>
  );
}
