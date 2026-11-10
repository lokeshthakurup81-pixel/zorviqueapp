import { Camera, PenLine } from 'lucide-react';
import ModalSheet from '@/components/ModalSheet';

type HomeCreateSheetProps = {
  onNewPost: () => void;
  onNewStory: () => void;
  onClose: () => void;
};

export default function HomeCreateSheet({ onNewPost, onNewStory, onClose }: HomeCreateSheetProps) {
  return (
    <ModalSheet label="Create" onClose={onClose}>
      <div className="card w-full space-y-1 p-2">
        <button
          type="button"
          onClick={onNewPost}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm text-ink-100 transition hover:bg-white/5"
        >
          <PenLine className="h-4 w-4" aria-hidden />
          New post
        </button>
        <button
          type="button"
          onClick={onNewStory}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm text-ink-100 transition hover:bg-white/5"
        >
          <Camera className="h-4 w-4" aria-hidden />
          Add story
        </button>
      </div>
    </ModalSheet>
  );
}
