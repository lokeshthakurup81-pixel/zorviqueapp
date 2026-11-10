import { Heart, MessageCircle, UserPlus, type LucideIcon } from 'lucide-react';
import Alert from '@/components/Alert';
import Avatar from '@/components/Avatar';
import Button from '@/components/Button';
import Link from '@/components/Link';
import LoadingScreen from '@/components/LoadingScreen';
import { fetchNotifications, markNotificationsRead } from '@/lib/api/notifications';
import { formatRelativeTime } from '@/lib/format';
import { useAsyncData } from '@/lib/useAsyncData';
import type { AppNotification, NotificationType, Profile } from '@/lib/types';

const NOTIFICATION_COPY: Record<NotificationType, { text: string; Icon: LucideIcon; tint: string }> = {
  follow: { text: 'started following you', Icon: UserPlus, tint: 'text-neon-blue' },
  like: { text: 'liked your post', Icon: Heart, tint: 'text-neon-purple' },
  comment: { text: 'commented on your post', Icon: MessageCircle, tint: 'text-emerald-300' },
};

async function loadNotifications(recipientId: string): Promise<AppNotification[]> {
  const items = await fetchNotifications();
  if (items.some((item) => !item.is_read)) {
    markNotificationsRead(recipientId).catch(() => undefined);
  }
  return items;
}

type NotificationsPageProps = {
  viewer: Profile;
};

export default function NotificationsPage({ viewer }: NotificationsPageProps) {
  const notifications = useAsyncData(`notifications:${viewer.id}`, () => loadNotifications(viewer.id));

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="animate-fade-up">
        <h1 className="text-2xl font-semibold tracking-tight text-white">Notifications</h1>
        <p className="mt-1 text-sm text-ink-300">Follows, likes and comments on your posts.</p>
      </header>

      {notifications.loading && !notifications.data && <LoadingScreen label="Loading notifications" />}

      {notifications.error && (
        <div className="space-y-4">
          <Alert>{notifications.error}</Alert>
          <Button variant="secondary" onClick={notifications.reload}>
            Try again
          </Button>
        </div>
      )}

      {notifications.data?.length === 0 && (
        <div className="card p-8 text-center text-sm text-ink-300 animate-fade-up">
          When someone follows you or interacts with your posts, it will show up here.
        </div>
      )}

      <ul className="space-y-3">
        {notifications.data?.map((item) => (
          <NotificationRow key={item.id} item={item} />
        ))}
      </ul>
    </div>
  );
}

function NotificationRow({ item }: { item: AppNotification }) {
  const copy = NOTIFICATION_COPY[item.type];
  const name = item.actor?.full_name || item.actor?.username || 'Someone';
  const { Icon } = copy;

  return (
    <li
      className={`card flex items-center gap-4 p-4 transition duration-300 animate-fade-up ${
        item.is_read ? '' : 'border-neon-purple/40 bg-ink-850/90'
      }`}
    >
      {item.actor ? (
        <Link to={`/u/${item.actor.username}`}>
          <Avatar name={name} src={item.actor.avatar_url} />
        </Link>
      ) : (
        <Avatar name={name} src={null} />
      )}
      <div className="min-w-0 flex-1 text-sm leading-relaxed text-ink-200">
        <span className="font-semibold text-white">{name}</span> {copy.text}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <Icon className={`h-4 w-4 ${copy.tint}`} aria-hidden />
        <time dateTime={item.created_at} className="text-xs text-ink-400">
          {formatRelativeTime(item.created_at)}
        </time>
      </div>
    </li>
  );
}
