import { useState, type FormEvent } from 'react';
import { MailCheck } from 'lucide-react';
import Alert from '@/components/Alert';
import AuthLayout from '@/components/AuthLayout';
import Button from '@/components/Button';
import Link from '@/components/Link';
import { TextField } from '@/components/FormFields';
import { supabase } from '@/lib/supabase';
import { getErrorMessage } from '@/lib/errors';
import { validateEmail } from '@/lib/validation';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validation = validateEmail(email);
    setEmailError(validation);
    setFormError(null);
    if (validation) return;

    setSubmitting(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setSubmitting(false);

    if (error) {
      setFormError(getErrorMessage(error, "We couldn't send the reset email. Please try again."));
      return;
    }
    setSent(true);
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter the email linked to your account and we will send you a reset link."
      footer={
        <Link to="/login" className="font-semibold text-neon-blue hover:underline">
          Back to log in
        </Link>
      }
    >
      {sent ? (
        <div className="space-y-5 text-center animate-fade-up">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-neon-blue/10 text-neon-blue">
            <MailCheck className="h-7 w-7" aria-hidden />
          </div>
          <Alert tone="success">
            If an account exists for {email.trim()}, a password reset link is on its way. The link expires after a short time.
          </Alert>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={emailError}
          />
          {formError && <Alert>{formError}</Alert>}
          <Button type="submit" fullWidth loading={submitting}>
            Send reset link
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
