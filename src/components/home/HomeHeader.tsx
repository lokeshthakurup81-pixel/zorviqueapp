import { Heart, Plus } from 'lucide-react';
import BrandMark from '@/components/BrandMark';
import Link from '@/components/Link';

type HomeHeaderProps = {
  unreadCount: number;
  onCreate: () => void;
};

export default function HomeHeader({ unreadCount, onCreate }: HomeHeaderProps) {
  const badgeLabel = unreadCount > 9 ? '9+' : String(unreadCount);

  return (
    <header className="sticky top-0 z-30 border-b border-white/5 bg-[#090B10] px-3 pt-[env(safe-area-inset-top)]">
      <div className="grid h-14 grid-cols-[44px_1fr_44px] items-center">
        <button
          type="button"
          onClick={onCreate}
          aria-label="Create a post or story"
          className="flex h-10 w-10 items-center justify-center rounded-full text-white transition duration-200 hover:bg-white/5 active:scale-90"
        >
          <Plus className="h-6 w-6" strokeWidth={1.75} aria-hidden />
        </button>

        <div className="flex justify-center">
          <BrandMark to="/home" />
        </div>

        <Link
          to="/notifications"
          aria-label={unreadCount > 0 ? `Activity, ${unreadCount} unread` : 'Activity'}
          className="relative flex h-10 w-10 items-center justify-center justify-self-end rounded-full text-white transition duration-200 hover:bg-white/5 active:scale-90"
        >
          <Heart className="h-6 w-6" strokeWidth={1.75} aria-hidden />
          {unreadCount > 0 && (
            <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-[#090B10]">
              {badgeLabel}
            </span>
          )}
        </Link>
      </div>
    </header>
  );
}
