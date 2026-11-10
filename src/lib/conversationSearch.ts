import type { ConversationSummary } from '@/lib/types';

export function normalizeConversationSearch(term: string): string {
  return term.trim().toLowerCase();
}

export function matchConversations(
  items: ConversationSummary[],
  needle: string,
  messageMatchIds: ReadonlySet<string>,
): ConversationSummary[] {
  if (!needle) return items;
  return items.filter((item) => {
    const { username, full_name } = item.other;
    return (
      username.toLowerCase().includes(needle) ||
      full_name.toLowerCase().includes(needle) ||
      messageMatchIds.has(item.id)
    );
  });
}
