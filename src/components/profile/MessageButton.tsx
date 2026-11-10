import { MessageCircle } from 'lucide-react';
import { useState } from 'react';
import Alert from '@/components/Alert';
import { navigate } from '@/lib/navigation';
import { startConversation } from '@/lib/api/chat';
import { getErrorMessage } from '@/lib/errors';
import { useAuth } from '@/contexts/auth-context';
import { useRequireAuth } from '@/lib/useRequireAuth';

type MessageButtonProps = {
  targetId: string;
};

export default function MessageButton({ targetId }: MessageButtonProps) {
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { guard, prompt } = useRequireAuth();
  const { session } = useAuth();

  async function handleClick() {
    if (!session) {
      guard(() => undefined);
      return;
    }
    setOpening(true);
    setError(null);
    try {
      const conversationId = await startConversation(targetId);
      navigate(`/chat/${conversationId}`);
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't open a conversation. Please try again."));
    } finally {
      setOpening(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={opening}
        className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-ink-800/70 px-4 py-2.5 text-sm font-medium text-ink-100 transition hover:border-neon-blue/60 hover:bg-ink-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <MessageCircle className="h-4 w-4" aria-hidden />
        {opening ? 'Opening...' : 'Message'}
      </button>
      {error && <Alert>{error}</Alert>}
      {prompt}
    </div>
  );
}
