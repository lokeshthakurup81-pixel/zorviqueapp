import Link from '@/components/Link';
import type { Profile } from '@/lib/types';
import { formatJoinDate } from '@/lib/format';

export function PrivacyInfo() {
  return (
    <div className="space-y-5 text-sm leading-relaxed text-ink-200">
      <InfoItem title="Public">Your name, username, ZORVIQUE ID, bio, website, profile photo, posts and reels can be seen by other members.</InfoItem>
      <InfoItem title="Private">Your email address and your direct messages are only visible to you and the people you message.</InfoItem>
      <InfoItem title="Search">Other members can find you by your exact username or ZORVIQUE ID.</InfoItem>
    </div>
  );
}

export function SecurityInfo({ email, verified }: { email: string | null; verified: boolean }) {
  return (
    <div className="space-y-5">
      <dl className="space-y-3 text-sm">
        <div className="flex items-center justify-between gap-4 rounded-xl bg-ink-850/60 px-4 py-3">
          <dt className="text-ink-400">Sign-in email</dt>
          <dd className="truncate text-ink-100">{email ?? 'Unavailable'}</dd>
        </div>
        <div className="flex items-center justify-between gap-4 rounded-xl bg-ink-850/60 px-4 py-3">
          <dt className="text-ink-400">Email verified</dt>
          <dd className={verified ? 'text-emerald-300' : 'text-ink-200'}>{verified ? 'Yes' : 'Not yet'}</dd>
        </div>
      </dl>
      <div className="flex flex-wrap gap-3">
        <Link
          to="/settings/change-password"
          className="inline-flex items-center rounded-xl border border-white/15 bg-ink-800/70 px-4 py-2.5 text-sm font-medium text-ink-100 transition hover:border-neon-purple/60 hover:bg-ink-700"
        >
          Change password
        </Link>
        <Link
          to="/settings/logout"
          className="inline-flex items-center rounded-xl border border-rose-400/40 px-4 py-2.5 text-sm font-medium text-rose-200 transition hover:bg-rose-500/10"
        >
          Log out
        </Link>
      </div>
    </div>
  );
}

export function AccountInfo({ profile, email }: { profile: Profile; email: string | null }) {
  return (
    <dl className="space-y-3 text-sm">
      <InfoRow label="Name" value={profile.full_name || 'Not set'} />
      <InfoRow label="Username" value={`@${profile.username}`} />
      <InfoRow label="ZORVIQUE ID" value={profile.zorvique_id} />
      <InfoRow label="Email" value={email ?? 'Unavailable'} />
      <InfoRow label="Joined" value={formatJoinDate(profile.created_at)} />
    </dl>
  );
}

export function DarkThemeInfo() {
  return (
    <div className="space-y-4 text-sm leading-relaxed text-ink-200">
      <p>ZORVIQUE is designed as a dark experience with neon purple and electric blue accents.</p>
      <p className="text-ink-400">A light theme is not available.</p>
    </div>
  );
}

export function HelpInfo() {
  return (
    <div className="space-y-5 text-sm leading-relaxed text-ink-200">
      <InfoItem title="Forgot your password?">Sign out, then choose Forgot password on the login screen. We will email you a reset link.</InfoItem>
      <InfoItem title="Can't find someone?">Search by their exact username or their ZORVIQUE ID, which is shown on their profile.</InfoItem>
      <InfoItem title="Messages not showing?">Open the Chat tab and select the conversation. New messages refresh automatically.</InfoItem>
    </div>
  );
}

export function AboutInfo() {
  return (
    <div className="space-y-4 text-sm leading-relaxed text-ink-200">
      <p>
        ZORVIQUE is a social space for sharing posts, short reels and conversations with people you follow.
      </p>
      <p className="text-ink-400">Version 1.0</p>
    </div>
  );
}

function InfoItem({ title, children }: { title: string; children: string }) {
  return (
    <div>
      <p className="font-medium text-white">{title}</p>
      <p className="mt-1 text-ink-300">{children}</p>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl bg-ink-850/60 px-4 py-3">
      <dt className="text-ink-400">{label}</dt>
      <dd className="min-w-0 truncate text-ink-100">{value}</dd>
    </div>
  );
}
