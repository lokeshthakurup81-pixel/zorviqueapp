import AppShell from '@/components/AppShell';
import ErrorBoundary from '@/components/ErrorBoundary';
import LoadingScreen from '@/components/LoadingScreen';
import Redirect from '@/components/Redirect';
import SetupRequired from '@/components/SetupRequired';
import AuthProvider from '@/contexts/AuthProvider';
import AudioProvider from '@/contexts/AudioProvider';
import { useAuth } from '@/contexts/auth-context';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useLocation } from '@/lib/navigation';
import { GUEST_PROFILE } from '@/lib/guest';
import type { Profile } from '@/lib/types';
import type { ConnectionTab } from '@/lib/api/connections';
import ChatPage from '@/pages/ChatPage';
import ConnectionsPage from '@/pages/ConnectionsPage';
import CreatorDashboardPage from '@/pages/CreatorDashboardPage';
import EditProfilePage from '@/pages/EditProfilePage';
import ForgotPasswordPage from '@/pages/ForgotPasswordPage';
import HomePage from '@/pages/HomePage';
import LoginPage from '@/pages/LoginPage';
import NotFoundPage from '@/pages/NotFoundPage';
import NotificationsPage from '@/pages/NotificationsPage';
import ProfileUnavailable from '@/pages/ProfileUnavailable';
import PublicProfilePage from '@/pages/PublicProfilePage';
import ReelsPage from '@/pages/ReelsPage';
import ResetPasswordPage from '@/pages/ResetPasswordPage';
import SearchPage from '@/pages/SearchPage';
import { SETTINGS_SECTIONS, type SettingsSection } from '@/lib/settings';
import SettingsPage from '@/pages/SettingsPage';
import SignupPage from '@/pages/SignupPage';
import VerifyEmailPage from '@/pages/VerifyEmailPage';

const AUTH_PAGES = ['/login', '/signup', '/verify-email', '/forgot-password'];

const PROTECTED_PATHS = /^\/(chat|chat\/[0-9a-f-]{36}|notifications|profile\/edit)$/;

const PUBLIC_BROWSABLE_PATHS =
  /^\/(home|reels|search|u\/[a-z0-9_]+(\/(followers|following|dashboard))?)$/;

function isSettingsSection(value: string): value is SettingsSection {
  return (SETTINGS_SECTIONS as readonly string[]).includes(value);
}

function renderPage(pathname: string, viewer: Profile) {
  if (pathname === '/home') return <HomePage viewer={viewer} />;
  if (pathname === '/reels')
    return (
      <ErrorBoundary>
        <ReelsPage viewer={viewer} />
      </ErrorBoundary>
    );
  if (pathname === '/search') return <SearchPage viewer={viewer} />;
  if (pathname === '/chat') return <ChatPage viewer={viewer} conversationId={null} />;
  if (pathname === '/notifications') return <NotificationsPage viewer={viewer} />;
  if (pathname === '/profile/edit') return <EditProfilePage profile={viewer} />;

  const chatMatch = /^\/chat\/([0-9a-f-]{36})$/.exec(pathname);
  if (chatMatch) return <ChatPage viewer={viewer} conversationId={chatMatch[1]} />;

  if (pathname === '/settings') return <SettingsPage viewer={viewer} section={null} />;
  const settingsMatch = /^\/settings\/([a-z-]+)$/.exec(pathname);
  if (settingsMatch && isSettingsSection(settingsMatch[1])) {
    return <SettingsPage viewer={viewer} section={settingsMatch[1]} />;
  }

  const connectionsMatch = /^\/u\/([a-z0-9_]+)\/(followers|following)$/.exec(pathname);
  if (connectionsMatch) {
    return (
      <ConnectionsPage
        username={connectionsMatch[1]}
        tab={connectionsMatch[2] as ConnectionTab}
        viewer={viewer}
      />
    );
  }

  const profileMatch = /^\/u\/([a-z0-9_]+)$/.exec(pathname);
  if (profileMatch) return <PublicProfilePage username={profileMatch[1]} viewer={viewer} />;

  const dashboardMatch = /^\/u\/([a-z0-9_]+)\/dashboard$/.exec(pathname);
  if (dashboardMatch) return <CreatorDashboardPage username={dashboardMatch[1]} />;

  return <NotFoundPage />;
}

function AppRoutes() {
  const { pathname } = useLocation();
  const { session, profile, isLoading } = useAuth();

  if (isLoading) return <LoadingScreen />;

  if (pathname === '/reset-password') return <ResetPasswordPage />;
  if (pathname === '/') return <Redirect to="/home" />;

  // Auth pages: show to logged-out users, redirect to /home if already logged in
  if (AUTH_PAGES.includes(pathname)) {
    if (session && profile) return <Redirect to="/home" />;
    if (session && !profile) return <ProfileUnavailable />;
    if (pathname === '/login') return <LoginPage />;
    if (pathname === '/signup') return <SignupPage />;
    if (pathname === '/verify-email') return <VerifyEmailPage />;
    if (pathname === '/forgot-password') return <ForgotPasswordPage />;
  }

  // Settings is available to guests so they can sign in or create an account.
  if (pathname === '/settings' || /^\/settings\/[a-z-]+$/.test(pathname)) {
    const viewer = profile ?? GUEST_PROFILE;
    return <AppShell profile={viewer}>{renderPage(pathname, viewer)}</AppShell>;
  }

  // Protected routes (chat, notifications, edit profile): require auth
  if (PROTECTED_PATHS.test(pathname)) {
    if (!session) return <Redirect to="/login" />;
    if (!profile) return <ProfileUnavailable />;
    return <AppShell profile={profile}>{renderPage(pathname, profile)}</AppShell>;
  }

  // Public browsable routes: allow guests with a guest profile
  if (PUBLIC_BROWSABLE_PATHS.test(pathname)) {
    const viewer = profile ?? GUEST_PROFILE;
    return <AppShell profile={viewer}>{renderPage(pathname, viewer)}</AppShell>;
  }

  return <NotFoundPage />;
}

export default function App() {
  if (!isSupabaseConfigured) return <SetupRequired />;

  return (
    <AudioProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </AudioProvider>
  );
}
