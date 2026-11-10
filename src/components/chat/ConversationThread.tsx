import { ArrowLeft, Send } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import Alert from '@/components/Alert';
import Avatar from '@/components/Avatar';
import Button from '@/components/Button';
import Link from '@/components/Link';
import LoadingScreen from '@/components/LoadingScreen';
import { fetchConversationPartner, fetchMessages, markConversationRead, sendMessage } from '@/lib/api/chat';
import { getErrorMessage } from '@/lib/errors';
import { formatRelativeTime } from '@/lib/format';
import { useAsyncData } from '@/lib/useAsyncData';
import type { Message, Profile } from '@/lib/types';
import { LIMITS } from '@/lib/validation';

const POLL_INTERVAL_MS = 8000;

type ConversationThreadProps = {
  conversationId: string;
  viewer: Profile;
  onRead: () => void;
};

export default function ConversationThread({ conversationId, viewer, onRead }: ConversationThreadProps) {
  const partner = useAsyncData(`partner:${conversationId}`, () => fetchConversationPartner(conversationId, viewer.id));
  const messages = useAsyncData(`messages:${conversationId}`, () => fetchMessages(conversationId));
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const lastMarkedRef = useRef<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const reloadMessages = messages.reload;
  const messageCount = messages.data?.length ?? 0;

  useEffect(() => {
    const id = window.setInterval(reloadMessages, POLL_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [reloadMessages]);

  useEffect(() => {
    const list = messages.data;
    if (!list || list.length === 0) return;
    const latest = list[list.length - 1];
    if (latest.id === lastMarkedRef.current) return;
    lastMarkedRef.current = latest.id;
    markConversationRead(conversationId, viewer.id)
      .then(() => {
        setReadError(null);
        onRead();
      })
      .catch((err: unknown) => {
        setReadError(getErrorMessage(err, "Couldn't update read status."));
      });
  }, [messages.data, conversationId, viewer.id, onRead]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messageCount]);

  async function handleSend(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const body = draft.trim();
    setSendError(null);
    if (!body) return;
    if (body.length > LIMITS.message) {
      setSendError(`Messages can be up to ${LIMITS.message} characters.`);
      return;
    }
    setSending(true);
    try {
      const sent = await sendMessage(conversationId, viewer.id, body);
      messages.setData((prev) => [...(prev ?? []), sent]);
      setDraft('');
    } catch (err) {
      setSendError(getErrorMessage(err, "Your message couldn't be sent. Please try again."));
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void handleSend();
    }
  }

  const partnerName = partner.data ? partner.data.full_name || partner.data.username : 'Conversation';

  return (
    <div className="card flex min-h-0 w-full flex-1 flex-col overflow-hidden animate-fade-up">
      <header className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
        <Link
          to="/chat"
          aria-label="Back to conversations"
          className="flex h-9 w-9 items-center justify-center rounded-xl text-ink-200 transition hover:bg-white/5 hover:text-white lg:hidden"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </Link>
        {partner.data && <Avatar name={partnerName} src={partner.data.avatar_url} size="sm" />}
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">{partnerName}</p>
          {partner.data && <p className="truncate text-xs text-ink-400">@{partner.data.username}</p>}
        </div>
      </header>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-5">
        {messages.loading && !messages.data && <LoadingScreen label="Loading messages" inline />}

        {messages.error && !messages.data && (
          <div className="space-y-3">
            <Alert>{messages.error}</Alert>
            <Button variant="secondary" onClick={messages.reload}>
              Try again
            </Button>
          </div>
        )}

        {messages.data?.length === 0 && (
          <p className="py-10 text-center text-sm text-ink-400">No messages yet. Say hello below.</p>
        )}

        {messages.data?.map((message) => (
          <MessageBubble key={message.id} message={message} mine={message.sender_id === viewer.id} />
        ))}
        <div ref={endRef} />
      </div>

      <div className="space-y-3 border-t border-white/10 p-4">
        {sendError && <Alert>{sendError}</Alert>}
        {readError && <Alert>{readError}</Alert>}
        <form onSubmit={handleSend} noValidate className="flex items-end gap-3">
          <label htmlFor="chat-message" className="sr-only">
            Message
          </label>
          <textarea
            id="chat-message"
            rows={1}
            value={draft}
            maxLength={LIMITS.message + 50}
            placeholder="Write a message"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            className="field-input max-h-40 min-h-[44px] flex-1 resize-y"
          />
          <Button type="submit" loading={sending} disabled={!draft.trim()} aria-label="Send message">
            {!sending && <Send className="h-4 w-4" aria-hidden />}
            <span className="hidden sm:inline">Send</span>
          </Button>
        </form>
      </div>
    </div>
  );
}

function MessageBubble({ message, mine }: { message: Message; mine: boolean }) {
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'} animate-fade-up`}>
      <div className="max-w-[80%] space-y-1">
        <p
          className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
            mine
              ? 'rounded-br-md bg-gradient-to-r from-neon-purple to-neon-blue text-ink-950'
              : 'rounded-bl-md bg-ink-800 text-ink-100'
          }`}
        >
          {message.body}
        </p>
        <time dateTime={message.created_at} className={`block text-[11px] text-ink-400 ${mine ? 'text-right' : ''}`}>
          {formatRelativeTime(message.created_at)}
        </time>
      </div>
    </div>
  );
}
