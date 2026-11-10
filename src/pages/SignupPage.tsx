import { useState, type FormEvent } from 'react';
import Alert from '@/components/Alert';
import AuthLayout from '@/components/AuthLayout';
import Button from '@/components/Button';
import Link from '@/components/Link';
import { TextField } from '@/components/FormFields';
import { isUsernameAvailable } from '@/lib/api/profiles';
import { supabase } from '@/lib/supabase';
import { getErrorMessage } from '@/lib/errors';
import { navigate } from '@/lib/navigation';
import {
  normalizeUsername,
  validateConfirmPassword,
  validateEmail,
  validateFullName,
  validatePassword,
  validateUsername,
} from '@/lib/validation';

type FieldErrors = Partial<Record<'fullName' | 'username' | 'email' | 'password' | 'confirm', string | null>>;

type UsernameStatus = 'idle' | 'checking' | 'available' | 'taken' | 'unknown';

export default function SignupPage() {
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>('idle');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function checkUsername() {
    const validation = validateUsername(username);
    if (validation) {
      setUsernameStatus('idle');
      return;
    }
    setUsernameStatus('checking');
    try {
      const available = await isUsernameAvailable(normalizeUsername(username));
      setUsernameStatus(available ? 'available' : 'taken');
    } catch {
      setUsernameStatus('unknown');
    }
  }

  function validateAll(): FieldErrors {
    return {
      fullName: validateFullName(fullName),
      username: validateUsername(username),
      email: validateEmail(email),
      password: validatePassword(password),
      confirm: validateConfirmPassword(password, confirm),
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors = validateAll();
    setFieldErrors(errors);
    setFormError(null);
    if (Object.values(errors).some(Boolean)) return;

    const cleanUsername = normalizeUsername(username);
    setSubmitting(true);
    try {
      const available = await isUsernameAvailable(cleanUsername);
      if (!available) {
        setUsernameStatus('taken');
        setFieldErrors((prev) => ({ ...prev, username: 'That username is already taken.' }));
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { username: cleanUsername, full_name: fullName.trim() },
          emailRedirectTo: `${window.location.origin}/home`,
        },
      });

      if (error) {
        setFormError(getErrorMessage(error, "We couldn't create your account. Please try again."));
        return;
      }

      if (data.session) {
        navigate('/home', { replace: true });
      } else {
        navigate(`/verify-email?email=${encodeURIComponent(email.trim())}`);
      }
    } catch (err) {
      setFormError(getErrorMessage(err, "We couldn't create your account. Please try again."));
    } finally {
      setSubmitting(false);
    }
  }

  const usernameHint =
    usernameStatus === 'available' ? (
      <span className="text-emerald-300">Username is available.</span>
    ) : usernameStatus === 'checking' ? (
      'Checking availability...'
    ) : (
      '3 to 30 characters: letters, numbers and underscores.'
    );

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Pick a username and start sharing with the ZORVIQUE community."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-neon-blue hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <TextField
          label="Full name"
          autoComplete="name"
          placeholder="Ada Lovelace"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          error={fieldErrors.fullName}
        />
        <TextField
          label="Username"
          autoComplete="username"
          placeholder="ada_lovelace"
          value={username}
          onChange={(e) => {
            setUsername(e.target.value);
            setUsernameStatus('idle');
          }}
          onBlur={checkUsername}
          error={fieldErrors.username ?? (usernameStatus === 'taken' ? 'That username is already taken.' : null)}
          hint={usernameHint}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldErrors.email}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldErrors.password}
          hint={!fieldErrors.password ? 'Use at least 8 characters, including a letter and a number.' : undefined}
        />
        <TextField
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          placeholder="Repeat your password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={fieldErrors.confirm}
        />

        {formError && <Alert>{formError}</Alert>}

        <Button type="submit" fullWidth loading={submitting}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
}
