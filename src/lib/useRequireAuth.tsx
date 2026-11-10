import { useState, useCallback } from 'react';
import { useAuth } from '@/contexts/auth-context';
import AuthPrompt from '@/components/AuthPrompt';

export function useRequireAuth() {
  const { session } = useAuth();
  const [promptOpen, setPromptOpen] = useState(false);

  const guard = useCallback(
    (action: () => void) => {
      if (session) {
        action();
      } else {
        setPromptOpen(true);
      }
    },
    [session]
  );

  const prompt = promptOpen ? <AuthPrompt onClose={() => setPromptOpen(false)} /> : null;

  return { guard, prompt, isAuthenticated: Boolean(session) };
}
