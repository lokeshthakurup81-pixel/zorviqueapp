import { useEffect, useState } from 'react';
import { MessagesSquare, Search } from 'lucide-react';
import Alert from '@/components/Alert';
import Button from '@/components/Button';
import Link from '@/components/Link';
import LoadingScreen from '@/components/LoadingScreen';
import ModalSheet from '@/components/ModalSheet';
import ConversationList from '@/components/chat/ConversationList';
import ConversationSearchBar from '@/components/chat/ConversationSearchBar';
import ConversationThread from '@/components/chat/ConversationThread';
import { fetchConversationIdsWithMessage, fetchConversations, hideConversation } from '@/lib/api/chat';
import { getErrorMessage } from '@/lib/errors';
import { matchConversations, normalizeConversationSearch } from '@/lib/conversationSearch';
import { navigate } from '@/lib/navigation';
import { useAsyncData } from '@/lib/useAsyncData';
import type { ConversationSummary, Profile } from '@/lib/types';

type ChatPageProps = {
  viewer: Profile;
  conversationId: string | null;
};

const SEARCH_DEBOUNCE_MS = 250;

export default function ChatPage({ viewer, conversationId }: ChatPageProps) {
  const conversations = useAsyncData(`conversations:${viewer.id}`, () => fetchConversations(viewer.id));
  const reloadList = conversations.reload;
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [removedIds, setRemovedIds] = useState<Set<string>>(() => new Set());
  const [pendingRemoval, setPendingRemoval] = useState<ConversationSummary | null>(null);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearchTerm(normalizeConversationSearch(searchInput)), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setRemovedIds(new Set());
  }, [conversations.data]);

  const allItems = (conversations.data ?? []).filter((item) => !removedIds.has(item.id));
  const messageMatches = useAsyncData(
    `chat-search:${viewer.id}:${allItems.length}:${searchTerm}`,
    () => fetchConversationIdsWithMessage(allItems.map((item) => item.id), searchTerm),
    { skip: searchTerm === '' || allItems.length === 0 },
  );
  const messageMatchIds = new Set(messageMatches.loading ? [] : messageMatches.data ?? []);
  const visibleItems = matchConversations(allItems, searchTerm, messageMatchIds);

  async function confirmRemove() {
    if (!pendingRemoval) return;
    const target = pendingRemoval;
    setRemoving(true);
    setRemoveError(null);
    try {
      await hideConversation(viewer.id, target.id);
      setRemovedIds((prev) => new Set([...prev, target.id]));
      setPendingRemoval(null);
      if (conversationId === target.id) navigate('/chat', { replace: true });
      reloadList();
    } catch (err) {
      setRemoveError(getErrorMessage(err, "Couldn't remove this conversation. Please try again."));
    } finally {
      setRemoving(false);
    }
  }

  return (
    <div className="grid gap-6 lg:h-[calc(100dvh-8rem)] lg:grid-cols-[320px_minmax(0,1fr)]">
      <section
        className={`min-h-0 flex-col gap-4 ${conversationId ? 'hidden lg:flex' : 'flex'}`}
        aria-label="Conversations"
      >
        <header className="animate-fade-up">
          <h1 className="text-2xl font-semibold tracking-tight text-white">Chat</h1>
          <p className="mt-1 text-sm text-ink-300">Private conversations with other members.</p>
        </header>

        <ConversationSearchBar value={searchInput} onChange={setSearchInput} />

        {conversations.loading && !conversations.data && <LoadingScreen label="Loading conversations" inline />}

        {conversations.error && (
          <div className="space-y-3">
            <Alert>{conversations.error}</Alert>
            <Button variant="secondary" onClick={conversations.reload}>
              Try again
            </Button>
          </div>
        )}

        {conversations.data?.length === 0 && (
          <div className="card space-y-4 p-6 text-center animate-fade-up">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-neon-purple to-neon-blue text-ink-950">
              <MessagesSquare className="h-6 w-6" aria-hidden />
            </span>
            <div>
              <p className="font-semibold text-white">No conversations yet</p>
              <p className="mt-2 text-sm text-ink-300">Open someone&apos;s profile and tap Message to start chatting.</p>
            </div>
            <Link
              to="/search"
              className="inline-flex items-center gap-2 text-sm font-semibold text-neon-blue transition hover:text-neon-blue-soft"
            >
              <Search className="h-4 w-4" aria-hidden />
              Find people
            </Link>
          </div>
        )}

        {conversations.data && conversations.data.length > 0 && visibleItems.length === 0 && (
          <div className="card p-6 text-center text-sm text-ink-300 animate-fade-up">No conversations found</div>
        )}

        {messageMatches.error && <Alert>{messageMatches.error}</Alert>}

        {visibleItems.length > 0 && (
          <ConversationList
            items={visibleItems}
            activeId={conversationId}
            onRemove={(item) => {
              setRemoveError(null);
              setPendingRemoval(item);
            }}
          />
        )}
      </section>

      <section
        className={`min-h-0 ${conversationId ? 'flex h-[calc(100dvh-13.5rem)] lg:h-full' : 'hidden lg:flex'}`}
        aria-label="Conversation"
      >
        {conversationId ? (
          <ConversationThread key={conversationId} conversationId={conversationId} viewer={viewer} onRead={reloadList} />
        ) : (
          <div className="card flex w-full items-center justify-center p-10 text-center animate-fade-up">
            <div className="space-y-3">
              <p className="text-lg font-semibold text-white">Select a conversation</p>
              <p className="text-sm text-ink-300">Your messages will appear here.</p>
            </div>
          </div>
        )}
      </section>

      {pendingRemoval && (
        <ModalSheet
          label="Remove conversation"
          align="center"
          onClose={() => {
            if (!removing) setPendingRemoval(null);
          }}
        >
          <div className="card space-y-5 p-6 text-center">
            <div className="space-y-2">
              <p className="text-lg font-semibold text-white">Remove this conversation?</p>
              <p className="text-sm text-ink-300">
                It will only be removed from your chat list.{' '}
                {pendingRemoval.other.full_name || pendingRemoval.other.username} keeps the conversation and its messages.
              </p>
            </div>
            {removeError && <Alert>{removeError}</Alert>}
            <div className="flex gap-3">
              <Button variant="secondary" fullWidth disabled={removing} onClick={() => setPendingRemoval(null)}>
                Cancel
              </Button>
              <Button fullWidth loading={removing} onClick={confirmRemove}>
                Remove
              </Button>
            </div>
          </div>
        </ModalSheet>
      )}
    </div>
  );
}
