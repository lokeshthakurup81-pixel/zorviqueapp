import { X } from 'lucide-react';
import PostCard from '@/components/feed/PostCard';
import ModalSheet from '@/components/ModalSheet';
import type { Post } from '@/lib/types';

type ProfilePostDialogProps = {
  post: Post;
  viewerId: string;
  onUpdate: (post: Post) => void;
  onDelete: (postId: string) => void;
  onClose: () => void;
};

export default function ProfilePostDialog({ post, viewerId, onUpdate, onDelete, onClose }: ProfilePostDialogProps) {
  return (
    <ModalSheet label="Post" onClose={onClose}>
      <div className="relative max-h-[90dvh] w-full overflow-y-auto overscroll-contain rounded-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close post"
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur transition duration-200 hover:bg-black/80 active:scale-95"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
        <PostCard post={post} viewerId={viewerId} onUpdate={onUpdate} onDelete={onDelete} />
      </div>
    </ModalSheet>
  );
}
