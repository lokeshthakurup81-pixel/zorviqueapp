import { Link as LinkIcon, Trash2 } from 'lucide-react';
import { useState } from 'react';
import Alert from '@/components/Alert';
import ModalSheet from '@/components/ModalSheet';

type ReelMenuProps = {
  noun?: string;
  isOwner: boolean;
  deleting: boolean;
  error: string | null;
  onCopyLink: () => void;
  onDelete: () => void;
  onClose: () => void;
};

export default function ReelMenu({ noun = 'reel', isOwner, deleting, error, onCopyLink, onDelete, onClose }: ReelMenuProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  return (
    <ModalSheet label={`${noun} options`} onClose={onClose}>
      <div className="card max-h-[min(70dvh,28rem)] w-full space-y-1 overflow-y-auto overscroll-contain p-2">
        <button
          type="button"
          role="menuitem"
          onClick={onCopyLink}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm text-ink-100 transition hover:bg-white/5"
        >
          <LinkIcon className="h-4 w-4" aria-hidden />
          Copy link
        </button>
        {isOwner && !confirmingDelete && (
          <button
            type="button"
            role="menuitem"
            onClick={() => setConfirmingDelete(true)}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm text-rose-200 transition hover:bg-rose-500/10"
          >
            <Trash2 className="h-4 w-4" aria-hidden />
            Delete {noun}
          </button>
        )}
        {isOwner && confirmingDelete && (
          <div className="space-y-2 p-2">
            <p className="px-2 text-sm text-ink-200">Delete this {noun} for everyone? This cannot be undone.</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                className="flex-1 rounded-xl border border-white/15 px-4 py-2.5 text-sm text-ink-100 transition hover:bg-white/5"
              >
                Keep
              </button>
              <button
                type="button"
                onClick={onDelete}
                disabled={deleting}
                className="flex-1 rounded-xl bg-rose-500/80 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        )}
        {error && (
          <div className="p-2">
            <Alert>{error}</Alert>
          </div>
        )}
      </div>
    </ModalSheet>
  );
}
