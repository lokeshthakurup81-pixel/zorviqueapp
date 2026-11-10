import Alert from '@/components/Alert';
import StoryRing, { type StoryRingState } from '@/components/stories/StoryRing';
import { isGuestId } from '@/lib/guest';
import type { Profile, StoryGroup } from '@/lib/types';

type StoryRailProps = {
  viewer: Profile;
  groups: StoryGroup[];
  seenIds: Set<string>;
  error: string | null;
  onOpenGroup: (groupIndex: number) => void;
  onPublish: () => void;
  onRetry: () => void;
};

function ringStateFor(group: StoryGroup, seenIds: Set<string>): StoryRingState {
  return group.stories.every((story) => seenIds.has(story.id)) ? 'seen' : 'unseen';
}

export default function StoryRail({ viewer, groups, seenIds, error, onOpenGroup, onPublish, onRetry }: StoryRailProps) {
  const isGuest = isGuestId(viewer.id);
  const ownIndex = groups.findIndex((group) => group.authorId === viewer.id);
  const ownGroup = ownIndex >= 0 ? groups[ownIndex] : null;
  const viewerName = viewer.full_name || viewer.username || 'Guest';

  return (
    <div className="space-y-2">
      <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {!isGuest && (
          <button
            type="button"
            onClick={ownGroup ? () => onOpenGroup(ownIndex) : onPublish}
            className="flex w-[96px] shrink-0 snap-start flex-col items-center gap-1.5 transition active:scale-95"
            aria-label={ownGroup ? 'View your story' : 'Add your story'}
          >
            <StoryRing
              name={viewerName}
              src={viewer.avatar_url}
              size="lg"
              state={ownGroup ? ringStateFor(ownGroup, seenIds) : 'none'}
              showPlus
            />
            <span className="w-full truncate text-center text-xs text-ink-200">Your story</span>
          </button>
        )}

        {groups.map((group, index) => {
          if (group.authorId === viewer.id) return null;
          const name = group.author.full_name || group.author.username;
          return (
            <button
              key={group.authorId}
              type="button"
              onClick={() => onOpenGroup(index)}
              className="flex w-[96px] shrink-0 snap-start flex-col items-center gap-1.5 transition hover:opacity-90 active:scale-95"
              aria-label={`View ${name}'s story`}
            >
              <StoryRing name={name} src={group.author.avatar_url} size="lg" state={ringStateFor(group, seenIds)} />
              <span className="w-full truncate text-center text-xs text-ink-200">@{group.author.username}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <Alert>
          {error}{' '}
          <button type="button" onClick={onRetry} className="font-semibold underline underline-offset-2">
            Try again
          </button>
        </Alert>
      )}
    </div>
  );
}
