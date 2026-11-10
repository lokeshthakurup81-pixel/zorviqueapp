import { useState } from 'react';
import { MailCheck } from 'lucide-react';
import Alert from '@/components/Alert';
import AuthLayout from '@/components/AuthLayout';
import Button from '@/components/Button';
import Link from '@/components/Link';
import { useLocation } from '@/lib/navigation';
import { supabase } from '@/lib/supabase';
import { getErrorMessage } from '@/lib/errors';

export default function VerifyEmailPage() {
  const { search } = useLocation();
  const email = new URLSearchParams(search).get('email') ?? '';
  const [status, setStatus] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const [resending, setResending] = useState(false);

  async function handleResend() {
    if (!email) return;
    setResending(true);
    setStatus(null);
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: `${window.location.origin}/home` },
    });
    setResending(false);
    setStatus(
      error
        ? { tone: 'error', message: getErrorMessage(error, "Couldn't resend the email. Please try again.") }
        : { tone: 'success', message: 'A new verification email is on its way.' }
    );
  }

  return (
    <AuthLayout
      title="Check your inbox"
      subtitle="We sent a verification link to confirm your email address. Open it to activate your account."
      footer={
        <Link to="/login" className="font-semibold text-neon-blue hover:underline">
          Back to log in
        </Link>
      }
    >
      <div className="space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-neon-purple/10 text-neon-purple">
          <MailCheck className="h-7 w-7" aria-hidden />
        </div>
        {email && (
          <p className="text-center text-sm text-ink-300">
            Sent to <span className="font-semibold text-white">{email}</span>
          </p>
        )}
        {status && <Alert tone={status.tone === 'success' ? 'success' : 'error'}>{status.message}</Alert>}
        {email ? (
          <Button variant="secondary" fullWidth loading={resending} onClick={handleResend}>
            Resend verification email
          </Button>
        ) : (
          <Alert>Start again from the sign up page so we know where to send the email.</Alert>
        )}
      </div>
    </AuthLayout>
  );
}
