import { useState, type FormEvent } from 'react';
import Alert from '@/components/Alert';
import AuthLayout from '@/components/AuthLayout';
import Button from '@/components/Button';
import Link from '@/components/Link';
import { TextField } from '@/components/FormFields';
import { supabase } from '@/lib/supabase';
import { getErrorMessage } from '@/lib/errors';
import { signInWithIdentifier, type IdentifierSignInFailure } from '@/lib/api/auth';
import { navigate } from '@/lib/navigation';

const FAILURE_MESSAGES: Record<IdentifierSignInFailure, string> = {
  not_found: "We couldn't find an account with that username, email, or ZORVIQUE ID.",
  invalid_credentials: "That password doesn't match this account. Check it and try again.",
  email_not_confirmed: 'Please verify your email before signing in. Check your inbox for the verification link.',
  unavailable: 'Could not sign you in. Please try again.',
};

export default function LoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [identifierError, setIdentifierError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<IdentifierSignInFailure | null>(null);
  const [resendStatus, setResendStatus] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const trimmedIdentifier = identifier.trim();
  const canResend = trimmedIdentifier.includes('@');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextIdentifierError = trimmedIdentifier ? null : 'Enter your username, email, or ZORVIQUE ID.';
    const nextPasswordError = password ? null : 'Enter your password.';
    setIdentifierError(nextIdentifierError);
    setPasswordError(nextPasswordError);
    setFormError(null);
    setResendStatus(null);
    if (nextIdentifierError || nextPasswordError) return;

    setSubmitting(true);
    const result = await signInWithIdentifier(trimmedIdentifier, password);
    setSubmitting(false);

    if (!result.ok) {
      setFormError(result.reason);
      return;
    }
    navigate('/home', { replace: true });
  }

  async function handleResend() {
    setResendStatus(null);
    const { error } = await supabase.auth.resend({ type: 'signup', email: trimmedIdentifier });
    setResendStatus(
      error
        ? getErrorMessage(error, "Couldn't send the email. Please try again.")
        : 'A new verification email is on its way.'
    );
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to see what your network is posting."
      footer={
        <>
          New to ZORVIQUE?{' '}
          <Link to="/signup" className="font-semibold text-neon-blue hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <TextField
          label="Username, email, or ZORVIQUE ID"
          autoComplete="username"
          placeholder="your_name, you@example.com, or ZV-XXXXXXXX"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          error={identifierError}
        />
        <div className="space-y-2">
          <TextField
            label="Password"
            type="password"
            autoComplete="current-password"
            placeholder="Your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={passwordError}
          />
          <div className="text-right">
            <Link to="/forgot-password" className="text-sm text-ink-300 transition hover:text-neon-purple-soft">
              Forgot password?
            </Link>
          </div>
        </div>

        {formError && (
          <Alert>
            {FAILURE_MESSAGES[formError]}
            {formError === 'not_found' && (
              <Link to="/signup" className="mt-2 block font-semibold underline underline-offset-2">
                Create an account
              </Link>
            )}
            {formError === 'email_not_confirmed' && canResend && (
              <button
                type="button"
                onClick={handleResend}
                className="mt-2 block font-semibold underline underline-offset-2"
              >
                Resend verification email
              </button>
            )}
          </Alert>
        )}
        {resendStatus && <Alert tone="info">{resendStatus}</Alert>}

        <Button type="submit" fullWidth loading={submitting}>
          Log in
        </Button>
      </form>
    </AuthLayout>
  );
}
