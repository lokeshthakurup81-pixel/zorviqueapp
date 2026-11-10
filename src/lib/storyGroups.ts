import type { Story, StoryGroup } from '@/lib/types';

export function groupActiveStories(stories: Story[], now = Date.now()): StoryGroup[] {
  const groups = new Map<string, StoryGroup>();
  for (const story of stories) {
    if (!story.author || new Date(story.expires_at).getTime() <= now) continue;
    const group = groups.get(story.user_id);
    if (group) {
      group.stories.push(story);
    } else {
      groups.set(story.user_id, { authorId: story.user_id, author: story.author, stories: [story] });
    }
  }
  return Array.from(groups.values()).map((group) => ({
    ...group,
    stories: [...group.stories].sort((a, b) => a.created_at.localeCompare(b.created_at)),
  }));
}

export function formatStoryExpiry(expiresAt: string, now = Date.now()): string {
  const minutes = Math.max(0, Math.round((new Date(expiresAt).getTime() - now) / 60000));
  if (minutes < 60) return `${Math.max(1, minutes)}m left`;
  return `${Math.round(minutes / 60)}h left`;
}
