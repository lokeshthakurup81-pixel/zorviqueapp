import { Plus } from 'lucide-react';
import Avatar from '@/components/Avatar';

export type StoryRingState = 'none' | 'seen' | 'unseen';

type StoryRingProps = {
  name: string;
  src: string | null;
  state: StoryRingState;
  size: 'md' | 'lg';
  showPlus?: boolean;
};

const WRAPPER = {
  md: 'h-[60px] w-[60px] p-[3px]',
  lg: 'h-[92px] w-[92px] p-[3px]',
} as const;

const PLUS_BADGE = {
  md: 'h-5 w-5 -bottom-0.5 -right-0.5',
  lg: 'h-6 w-6 bottom-0 right-0',
} as const;

export default function StoryRing({ name, src, state, size, showPlus = false }: StoryRingProps) {
  const ringClass =
    state === 'unseen'
      ? 'bg-gradient-to-tr from-neon-purple via-neon-blue to-neon-blue'
      : state === 'seen'
        ? 'bg-white/20'
        : 'bg-transparent';

  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center rounded-full ${WRAPPER[size]} ${ringClass}`}>
      <span className="flex rounded-full bg-ink-950 p-[2px]">
        <Avatar name={name} src={src} size={size === 'lg' ? 'lg' : 'md'} />
      </span>
      {showPlus && (
        <span
          className={`absolute flex items-center justify-center rounded-full border-2 border-ink-950 bg-neon-blue text-ink-950 ${PLUS_BADGE[size]}`}
          aria-hidden
        >
          <Plus className="h-3 w-3" strokeWidth={3} />
        </span>
      )}
    </span>
  );
}
