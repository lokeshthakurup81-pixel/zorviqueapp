import {
  Bell,
  Info,
  KeyRound,
  LifeBuoy,
  ChevronRight,
  LogOut,
  Moon,
  Pencil,
  ShieldCheck,
  SlidersHorizontal,
  Lock,
  ArrowLeft,
  LogIn,
  UserPlus,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { navigate } from '@/lib/navigation';
import Alert from '@/components/Alert';
import Button from '@/components/Button';
import Link from '@/components/Link';
import Redirect from '@/components/Redirect';
import ChangePasswordForm from '@/components/settings/ChangePasswordForm';
import NotificationPreferences from '@/components/settings/NotificationPreferences';
import { AboutInfo, AccountInfo, DarkThemeInfo, HelpInfo, PrivacyInfo, SecurityInfo } from '@/components/settings/InfoPanels';
import { useAuth } from '@/contexts/auth-context';
import type { SettingsSection } from '@/lib/settings';
import type { Profile } from '@/lib/types';
import { isGuestId } from '@/lib/guest';

const SECTIONS = [
  { slug: 'edit-profile', label: 'Edit Profile', description: 'Name, username, bio and photo', icon: Pencil },
  { slug: 'account', label: 'Account Settings', description: 'Your account details', icon: SlidersHorizontal },
  { slug: 'privacy', label: 'Privacy Settings', description: 'What others can see', icon: Lock },
  { slug: 'security', label: 'Security', description: 'Sign-in email and sessions', icon: ShieldCheck },
  { slug: 'change-password', label: 'Change Password', description: 'Update your sign-in password', icon: KeyRound },
  { slug: 'notifications', label: 'Notification Preferences', description: 'Choose what alerts you', icon: Bell },
  { slug: 'dark-theme', label: 'Dark Theme', description: 'Appearance', icon: Moon },
  { slug: 'help', label: 'Help and Support', description: 'Answers to common questions', icon: LifeBuoy },
  { slug: 'about', label: 'About ZORVIQUE', description: 'Version and information', icon: Info },
  { slug: 'logout', label: 'Logout', description: 'Sign out of this device', icon: LogOut },
] as const satisfies readonly { slug: string; label: string; description: string; icon: LucideIcon }[];

type SettingsPageProps = {
  viewer: Profile;
  section: SettingsSection | null;
};

export default function SettingsPage({ viewer, section }: SettingsPageProps) {
  if (isGuestId(viewer.id)) return <GuestSettings />;
  if (section === 'edit-profile') return <Redirect to="/profile/edit" />;

  const active = SECTIONS.find((item) => item.slug === section) ?? null;

  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
      <nav className={`space-y-4 ${active ? 'hidden lg:block' : 'block'}`} aria-label="Settings">
        <header className="animate-fade-up">
          <h1 className="text-2xl font-semibold tracking-tight text-white">Settings</h1>
          <p className="mt-1 text-sm text-ink-300">Manage your account and preferences.</p>
        </header>
        <ul className="card divide-y divide-white/5 overflow-hidden p-1">
          {SECTIONS.map((item) => {
            const isActive = item.slug === section;
            const Icon = item.icon;
            return (
              <li key={item.slug}>
                <Link
                  to={item.slug === 'edit-profile' ? '/profile/edit' : `/settings/${item.slug}`}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group flex items-center gap-3 rounded-xl px-3 py-3 transition duration-200 ${
                    isActive ? 'bg-neon-purple/15 ring-1 ring-neon-purple/40' : 'hover:bg-white/5'
                  }`}
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition group-hover:scale-105 ${
                      isActive ? 'text-neon-purple-soft' : 'text-ink-300'
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm font-medium ${item.slug === 'logout' ? 'text-rose-200' : 'text-white'}`}>
                      {item.label}
                    </span>
                    <span className="block truncate text-xs text-ink-400">{item.description}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-ink-500 transition group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <section className={`min-w-0 ${active ? 'block' : 'hidden lg:block'}`} aria-live="polite">
        {active ? (
          <div className="space-y-6 animate-fade-up">
            <div className="flex items-center gap-3">
              <Link
                to="/settings"
                aria-label="Back to settings"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-ink-200 transition hover:bg-white/5 hover:text-white lg:hidden"
              >
                <ArrowLeft className="h-5 w-5" aria-hidden />
              </Link>
              <h2 className="text-xl font-semibold tracking-tight text-white">{active.label}</h2>
            </div>
            <div className="card p-6">
              <SectionContent section={active.slug} viewer={viewer} />
            </div>
          </div>
        ) : (
          <div className="card hidden items-center justify-center p-10 text-center lg:flex">
            <p className="text-sm text-ink-300">Choose a setting from the list to get started.</p>
          </div>
        )}
      </section>
    </div>
  );
}

function GuestSettings() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="animate-fade-up">
        <h1 className="text-2xl font-semibold tracking-tight text-white">Settings</h1>
        <p className="mt-1 text-sm text-ink-300">Sign in to personalize your ZORVIQUE experience.</p>
      </header>
      <div className="card space-y-4 p-6 animate-fade-up">
        <div>
          <h2 className="text-lg font-semibold text-white">Join ZORVIQUE</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-300">
            Create an account to follow people, interact with posts, message members, and share your own content.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => navigate('/login')}>
            <LogIn className="h-4 w-4" aria-hidden />
            Sign in
          </Button>
          <Button variant="secondary" onClick={() => navigate('/signup')}>
            <UserPlus className="h-4 w-4" aria-hidden />
            Create account
          </Button>
        </div>
      </div>
    </div>
  );
}

function SectionContent({ section, viewer }: { section: SettingsSection; viewer: Profile }) {
  switch (section) {
    case 'account':
      return <AccountSection viewer={viewer} />;
    case 'privacy':
      return <PrivacyInfo />;
    case 'security':
      return <SecuritySection />;
    case 'change-password':
      return <ChangePasswordForm />;
    case 'notifications':
      return <NotificationPreferences viewer={viewer} />;
    case 'dark-theme':
      return <DarkThemeInfo />;
    case 'help':
      return <HelpInfo />;
    case 'about':
      return <AboutInfo />;
    case 'logout':
      return <LogoutSection />;
    case 'edit-profile':
      return null;
  }
}

function AccountSection({ viewer }: { viewer: Profile }) {
  const { session } = useAuth();
  return (
    <div className="space-y-5">
      <AccountInfo profile={viewer} email={session?.user.email ?? null} />
      <Link
        to="/profile/edit"
        className="inline-flex items-center gap-2 text-sm font-semibold text-neon-blue transition hover:text-neon-blue-soft"
      >
        <Pencil className="h-4 w-4" aria-hidden />
        Edit your profile
      </Link>
    </div>
  );
}

function SecuritySection() {
  const { session } = useAuth();
  const user = session?.user;
  return <SecurityInfo email={user?.email ?? null} verified={Boolean(user?.email_confirmed_at)} />;
}

function LogoutSection() {
  const { signOut } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogout() {
    setLoggingOut(true);
    setError(null);
    const message = await signOut();
    if (message) {
      setError(message);
      setLoggingOut(false);
    }
  }

  return (
    <div className="space-y-5">
      <p className="text-sm leading-relaxed text-ink-300">
        You will be signed out on this device and returned to the login screen.
      </p>
      {error && <Alert>{error}</Alert>}
      <Button variant="danger" loading={loggingOut} onClick={handleLogout}>
        Log out
      </Button>
    </div>
  );
}
