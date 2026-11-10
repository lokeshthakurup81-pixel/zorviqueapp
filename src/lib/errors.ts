type ErrorLike = {
  code?: string;
  message?: string;
};

const AUTH_MESSAGES: Record<string, string> = {
  invalid_credentials: 'Email or password is incorrect.',
  email_not_confirmed: 'Please verify your email before signing in. Check your inbox for the verification link.',
  user_already_exists: 'An account with this email already exists. Try signing in instead.',
  email_exists: 'An account with this email already exists. Try signing in instead.',
  weak_password: 'That password is too weak. Use at least 8 characters with a letter and a number.',
  over_email_send_rate_limit: 'Too many emails requested. Wait a minute and try again.',
  over_request_rate_limit: 'Too many attempts. Wait a moment and try again.',
  same_password: 'Your new password must be different from your current one.',
  session_not_found: 'Your session has expired. Request a new password reset link.',
  signup_disabled: 'New sign ups are currently turned off.',
};

const DATABASE_MESSAGES: Record<string, string> = {
  '23505': 'That username is already taken.',
  '23514': 'Some details are invalid. Check the highlighted fields.',
  '42501': 'This action needs you to be signed in. Sign in or create an account to continue.',
};

export function getErrorMessage(error: unknown, fallback: string): string {
  const { code, message } = (error ?? {}) as ErrorLike;

  if (code && AUTH_MESSAGES[code]) return AUTH_MESSAGES[code];
  if (code && DATABASE_MESSAGES[code]) return DATABASE_MESSAGES[code];
  if (message && /failed to fetch|network/i.test(message)) {
    return 'Could not reach the server. Check your connection and try again.';
  }
  return fallback;
}
