import { X } from 'lucide-react';
import Avatar from '@/components/Avatar';
import Link from '@/components/Link';
import { formatRelativeTime } from '@/lib/format';
import type { ConversationSummary } from '@/lib/types';

type ConversationListProps = {
  items: ConversationSummary[];
  activeId: string | null;
  onRemove: (item: ConversationSummary) => void;
};

export default function ConversationList({ items, activeId, onRemove }: ConversationListProps) {
  return (
    <ul className="card flex-1 space-y-1 overflow-y-auto p-2">
      {items.map((item) => {
        const name = item.other.full_name || item.other.username;
        const active = item.id === activeId;
        return (
          <li key={item.id} className="flex items-center gap-1">
            <Link
              to={`/chat/${item.id}`}
              aria-current={active ? 'true' : undefined}
              className={`flex min-w-0 flex-1 items-center gap-3 rounded-xl p-3 transition duration-200 ${
                active ? 'bg-neon-purple/15 ring-1 ring-neon-purple/40' : 'hover:bg-white/5'
              }`}
            >
              <Avatar name={name} src={item.other.avatar_url} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className={`truncate text-sm ${item.unread ? 'font-semibold text-white' : 'text-ink-100'}`}>{name}</span>
                  {item.lastMessage && (
                    <time dateTime={item.lastMessage.created_at} className="shrink-0 text-[11px] text-ink-400">
                      {formatRelativeTime(item.lastMessage.created_at)}
                    </time>
                  )}
                </span>
                <span className={`block truncate text-xs ${item.unread ? 'text-ink-100' : 'text-ink-400'}`}>
                  {item.lastMessage ? item.lastMessage.body : 'No messages yet'}
                </span>
              </span>
              {item.unread && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-neon-blue shadow-[0_0_10px_rgba(23,195,255,0.8)]" aria-label="Unread" />}
            </Link>
            <button
              type="button"
              onClick={() => onRemove(item)}
              aria-label={`Remove conversation with ${name}`}
              className="mr-1 shrink-0 rounded-lg p-1.5 text-ink-400 transition hover:bg-white/5 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
