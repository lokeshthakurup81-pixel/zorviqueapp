import { CircleUser, Clapperboard, Home, LogOut, MessagesSquare, Search, type LucideIcon } from 'lucide-react';
import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import Alert from '@/components/Alert';
import Avatar from '@/components/Avatar';
import Link from '@/components/Link';
import { useRequireAuth } from '@/lib/useRequireAuth';
import { isGuestId } from '@/lib/guest';
import { fetchUnreadCount } from '@/lib/api/notifications';
import { fetchUnreadMessageCount } from '@/lib/api/chat';
import { useLocation } from '@/lib/navigation';
import { useAuth } from '@/contexts/auth-context';
import type { Profile } from '@/lib/types';

type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
  isActive: (pathname: string) => boolean;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
};

function NavEntry({ item, active, compact = false }: { item: NavItem; active: boolean; compact?: boolean }) {
  const Icon = item.icon;
  const badgeLabel = item.badge && item.badge > 9 ? '9+' : String(item.badge ?? '');

  if (compact) {
    return (
      <Link
        to={item.to}
        aria-current={active ? 'page' : undefined}
        onClick={item.onClick}
        className="group relative flex flex-1 flex-col items-center gap-1 rounded-xl py-2 text-[11px] transition duration-200"
      >
        <span className="relative flex h-8 w-12 items-center justify-center">
          <span
            className={`flex h-full w-full items-center justify-center rounded-xl transition duration-300 ${
              active ? 'bg-neon-purple/15 shadow-[0_0_18px_rgba(178,107,255,0.45)]' : 'group-hover:bg-white/5'
            }`}
          >
            <Icon
              className={`h-5 w-5 transition duration-300 group-hover:-translate-y-0.5 group-active:scale-90 ${
                active ? 'text-neon-purple drop-shadow-[0_0_8px_rgba(178,107,255,0.9)]' : 'text-ink-300 group-hover:text-white'
              }`}
              aria-hidden
            />
          </span>
          {item.badge ? (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-neon-blue px-1 text-[10px] font-bold text-ink-950 shadow-[0_0_10px_rgba(23,195,255,0.6)]">
              {badgeLabel}
            </span>
          ) : null}
        </span>
        <span className={active ? 'font-semibold text-white' : 'text-ink-400'}>{item.label}</span>
      </Link>
    );
  }

  return (
    <Link
      to={item.to}
      aria-current={active ? 'page' : undefined}
      onClick={item.onClick}
      className={`group relative flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition duration-200 ${
        active ? 'bg-white/10 font-semibold text-white' : 'text-ink-300 hover:bg-white/5 hover:text-white'
      }`}
    >
      <span className="relative">
        <Icon
          className={`h-[18px] w-[18px] transition duration-300 group-hover:scale-110 ${
            active ? 'text-neon-purple drop-shadow-[0_0_8px_rgba(178,107,255,0.9)]' : ''
          }`}
          aria-hidden
        />
        {item.badge ? (
          <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-neon-blue px-1 text-[10px] font-bold text-ink-950">
            {badgeLabel}
          </span>
        ) : null}
      </span>
      <span>{item.label}</span>
    </Link>
  );
}

type AppShellProps = {
  profile: Profile;
  children: ReactNode;
};

export default function AppShell({ profile, children }: AppShellProps) {
  const { pathname } = useLocation();
  const { signOut } = useAuth();
  const { guard, prompt } = useRequireAuth();
  function protectChat(event: MouseEvent<HTMLAnchorElement>) {
    if (isGuest) {
      event.preventDefault();
      guard(() => undefined);
    }
  }
  const isGuest = isGuestId(profile.id);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const isReels = pathname === '/reels';
  const isHome = pathname === '/home';

  useEffect(() => {
    let active = true;
    if (isGuest) {
      setUnreadMessages(0);
      return () => {
        active = false;
      };
    }
    Promise.all([fetchUnreadCount(profile.id), fetchUnreadMessageCount()])
      .then(([, messages]) => {
        if (!active) return;
        setUnreadMessages(messages);
      })
      .catch(() => {
        if (!active) return;
        setUnreadMessages(0);
      });
    return () => {
      active = false;
    };
  }, [isGuest, profile.id, pathname]);

  const profilePath = isGuest ? '/settings' : `/u/${profile.username}`;
  const items: NavItem[] = [
    { to: '/home', label: 'Home', icon: Home, isActive: (p) => p === '/home' },
    { to: '/reels', label: 'Reels', icon: Clapperboard, isActive: (p) => p === '/reels' },
    {
      to: '/chat',
      label: 'Chat',
      icon: MessagesSquare,
      badge: unreadMessages,
      isActive: (p) => p === '/chat' || p.startsWith('/chat/'),
      onClick: protectChat,
    },
    { to: '/search', label: 'Search', icon: Search, isActive: (p) => p === '/search' },
    {
      to: profilePath,
      label: 'Profile',
      icon: CircleUser,
      isActive: (p) => p === profilePath || p === '/profile/edit' || p.startsWith('/settings'),
    },
  ];

  async function handleSignOut() {
    setSigningOut(true);
    setSignOutError(null);
    const error = await signOut();
    setSigningOut(false);
    if (error) setSignOutError(error);
  }

  return (
    <div className="min-h-screen">
      <div className={`mx-auto flex max-w-6xl gap-8 lg:px-6 ${isHome ? 'px-0' : 'px-4'}`}>
        <aside className="sticky hidden w-60 shrink-0 flex-col py-8 lg:flex top-0 h-[100dvh]">
          <nav className="flex flex-col gap-1" aria-label="Main">
            {items.map((item) => (
              <NavEntry key={item.label} item={item} active={item.isActive(pathname)} />
            ))}
          </nav>
          <div className="mt-auto space-y-3">
            <Link
              to={profilePath}
              className="flex items-center gap-3 rounded-xl border border-white/10 bg-ink-900/70 p-3 transition hover:border-neon-purple/50"
            >
              <Avatar name={isGuest ? 'Guest' : profile.full_name || profile.username} src={profile.avatar_url} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{isGuest ? 'Guest' : profile.full_name || profile.username}</p>
                <p className="truncate text-xs text-ink-400">{isGuest ? 'Sign in to personalize' : `@${profile.username}`}</p>
              </div>
            </Link>
            {isGuest ? (
              <Link to="/settings" className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-ink-300 transition duration-200 hover:bg-white/5 hover:text-white">
                <LogOut className="h-[18px] w-[18px]" aria-hidden />
                Sign in or create account
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-ink-300 transition duration-200 hover:bg-rose-500/10 hover:text-rose-200 disabled:opacity-60"
              >
                <LogOut className="h-[18px] w-[18px]" aria-hidden />
                {signingOut ? 'Logging out...' : 'Log out'}
              </button>
            )}
          </div>
        </aside>

        <main className={`min-w-0 flex-1 ${isReels ? 'py-0 lg:py-0' : isHome ? 'py-0 pb-28 lg:py-8 lg:pb-12' : 'pt-[env(safe-area-inset-top)] pb-28 lg:py-8 lg:pb-12'}`}>
          {signOutError && (
            <div className="mb-6">
              <Alert>{signOutError}</Alert>
            </div>
          )}
          <div key={pathname} className="animate-fade-up">
            {children}
          </div>
        </main>
      </div>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 flex h-16 border-t border-white/10 bg-ink-950/90 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      >
        {items.map((item) => (
          <NavEntry key={item.label} item={item} active={item.isActive(pathname)} compact />
        ))}
      </nav>
      {prompt}
    </div>
  );
}
