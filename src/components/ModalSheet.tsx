import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

type ModalSheetProps = {
  label: string;
  onClose: () => void;
  align?: 'bottom' | 'center';
  children: ReactNode;
};

export default function ModalSheet({ label, onClose, align = 'bottom', children }: ModalSheetProps) {
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const alignment = align === 'center' ? 'items-center' : 'items-end sm:items-center';

  return createPortal(
    <div
      className={`fixed inset-0 z-[60] flex justify-center bg-black/70 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-[calc(env(safe-area-inset-top)+0.75rem)] backdrop-blur-sm animate-fade-up sm:p-4 ${alignment}`}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="flex max-h-full w-full max-w-md flex-col overflow-hidden"
        onClick={(event) => event.stopPropagation()}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}
