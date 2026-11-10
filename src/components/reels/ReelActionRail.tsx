import { Bookmark, Heart, MessageCircle, MoreHorizontal, Repeat2, Send } from 'lucide-react';
import type { ReactNode } from 'react';
import { formatCount } from '@/lib/format';

type ReelActionRailProps = {
  liked: boolean;
  likeCount: number;
  commentCount: number;
  reposted: boolean;
  repostCount: number;
  shareCount: number;
  saved: boolean;
  saveCount: number;
  onLike: () => void;
  onComment: () => void;
  onRepost: () => void;
  onShare: () => void;
  onSave: () => void;
  onMore: () => void;
};

export default function ReelActionRail(props: ReelActionRailProps) {
  return (
    <div className="flex flex-col items-center gap-1">
      <RailButton
        label="Like"
        count={props.likeCount}
        onClick={props.onLike}
        active={props.liked}
        activeClass="text-red-500 drop-shadow-[0_0_10px_rgba(239,68,68,0.6)]"
        pressed={props.liked}
      >
        <Heart className={`h-7 w-7 transition-transform duration-300 ${props.liked ? 'fill-red-500 scale-110' : ''}`} aria-hidden />
      </RailButton>
      <RailButton label="Comment" count={props.commentCount} onClick={props.onComment}>
        <MessageCircle className="h-7 w-7" aria-hidden />
      </RailButton>
      <RailButton
        label="Repost"
        count={props.repostCount}
        onClick={props.onRepost}
        active={props.reposted}
        activeClass="text-neon-blue drop-shadow-[0_0_10px_rgba(23,195,255,0.6)]"
        pressed={props.reposted}
      >
        <Repeat2 className="h-7 w-7" aria-hidden />
      </RailButton>
      <RailButton label="Share" count={props.shareCount} onClick={props.onShare}>
        <Send className="h-7 w-7" aria-hidden />
      </RailButton>
      <RailButton
        label="Save"
        count={props.saveCount}
        onClick={props.onSave}
        active={props.saved}
        activeClass="text-neon-purple drop-shadow-[0_0_10px_rgba(178,107,255,0.7)]"
        pressed={props.saved}
      >
        <Bookmark className={`h-7 w-7 ${props.saved ? 'fill-neon-purple' : ''}`} aria-hidden />
      </RailButton>
      <RailButton label="More options" onClick={props.onMore}>
        <MoreHorizontal className="h-7 w-7" aria-hidden />
      </RailButton>
    </div>
  );
}

type RailButtonProps = {
  label: string;
  count?: number;
  onClick: () => void;
  children: ReactNode;
  active?: boolean;
  activeClass?: string;
  pressed?: boolean;
};

function RailButton({ label, count, onClick, children, active = false, activeClass = '', pressed }: RailButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      className="flex w-10 flex-col items-center gap-0.5 text-white transition duration-200 active:scale-90"
    >
      <span className={`flex h-9 w-9 items-center justify-center rounded-full transition duration-200 hover:bg-white/10 ${active ? activeClass : ''}`}>
        {children}
      </span>
      {count !== undefined && (
        <span className="text-[11px] font-semibold leading-none tabular-nums text-white drop-shadow">{formatCount(count)}</span>
      )}
    </button>
  );
}
