import { LogIn, UserPlus, X } from 'lucide-react';
import Button from '@/components/Button';
import ModalSheet from '@/components/ModalSheet';
import { navigate } from '@/lib/navigation';

type AuthPromptProps = {
  onClose: () => void;
};

export default function AuthPrompt({ onClose }: AuthPromptProps) {
  return (
    <ModalSheet label="Sign in required" onClose={onClose}>
      <div className="card w-full space-y-5 p-6 text-center">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 rounded-lg p-2 text-ink-400 transition hover:bg-white/5 hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-neon-purple to-neon-blue text-ink-950">
          <LogIn className="h-7 w-7" aria-hidden />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-white">Join ZORVIQUE</h2>
          <p className="mt-2 text-sm text-ink-300">
            Create an account or sign in to like, comment, follow, and share your own content.
          </p>
        </div>
        <div className="space-y-2">
          <Button className="w-full" onClick={() => { onClose(); navigate('/login'); }}>
            <LogIn className="h-4 w-4" aria-hidden />
            Sign in
          </Button>
          <Button variant="secondary" className="w-full" onClick={() => { onClose(); navigate('/signup'); }}>
            <UserPlus className="h-4 w-4" aria-hidden />
            Create account
          </Button>
        </div>
      </div>
    </ModalSheet>
  );
}
