import { X } from 'lucide-react';
import CommentsPanel from '@/components/feed/CommentsPanel';
import ModalSheet from '@/components/ModalSheet';

type ReelCommentsSheetProps = {
  postId: string;
  viewerId: string;
  onAdded: (commentId: string) => void;
  onRemoved: (commentId: string) => void;
  onClose: () => void;
};

export default function ReelCommentsSheet({ postId, viewerId, onAdded, onRemoved, onClose }: ReelCommentsSheetProps) {
  return (
    <ModalSheet label="Comments" onClose={onClose}>
      <div className="card flex max-h-[min(70dvh,36rem)] w-full flex-col overflow-hidden rounded-b-none">
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="text-base font-semibold text-white">Comments</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comments"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-ink-200 transition hover:bg-white/5 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
          <CommentsPanel postId={postId} viewerId={viewerId} onAdded={onAdded} onRemoved={onRemoved} />
        </div>
      </div>
    </ModalSheet>
  );
}
