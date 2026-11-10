import { useState, type FormEvent } from 'react';
import Alert from '@/components/Alert';
import Button from '@/components/Button';
import { TextField } from '@/components/FormFields';
import { supabase } from '@/lib/supabase';
import { getErrorMessage } from '@/lib/errors';
import { validateConfirmPassword, validatePassword } from '@/lib/validation';

export default function ChangePasswordForm() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextPasswordError = validatePassword(password);
    const nextConfirmError = validateConfirmPassword(password, confirm);
    setPasswordError(nextPasswordError);
    setConfirmError(nextConfirmError);
    setFormError(null);
    setSuccess(null);
    if (nextPasswordError || nextConfirmError) return;

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setPassword('');
      setConfirm('');
      setSuccess('Your password has been changed.');
    } catch (err) {
      setFormError(getErrorMessage(err, "We couldn't change your password. Please try again."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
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
      {success && <Alert tone="success">{success}</Alert>}
      <div className="flex justify-end">
        <Button type="submit" loading={submitting}>
          Update password
        </Button>
      </div>
    </form>
  );
}
