import { Copy, Search, Send, Share2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import Alert from '@/components/Alert';
import Avatar from '@/components/Avatar';
import ModalSheet from '@/components/ModalSheet';
import { searchProfilesByTerm } from '@/lib/api/search';
import { fetchConversations, startConversation, sendMessage } from '@/lib/api/chat';
import { getErrorMessage } from '@/lib/errors';
import { isGuestId } from '@/lib/guest';
import { useRequireAuth } from '@/lib/useRequireAuth';
import type { ProfileSummary, ConversationSummary, Post } from '@/lib/types';

type ShareSheetProps = {
  post: Post;
  viewerId: string;
  onClose: () => void;
  onShared: (count: number) => void;
};

type ShareTarget = {
  profile: ProfileSummary;
  conversationId: string | null;
};

export default function ShareSheet({ post, viewerId, onClose, onShared }: ShareSheetProps) {
  const isGuest = isGuestId(viewerId);
  const { prompt } = useRequireAuth();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(!isGuest);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [term, setTerm] = useState('');
  const [results, setResults] = useState<ProfileSummary[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState<Map<string, ShareTarget>>(new Map());
  const [sending, setSending] = useState(false);
  const [sentCount, setSentCount] = useState(0);
  const [sendError, setSendError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const postUrl = `${window.location.origin}/reels?reel=${post.id}`;
  const caption = post.body.replace(/\s+/g, ' ').trim() || 'ZORVIQUE post';
  const authorName = post.author?.full_name || post.author?.username || 'Unknown member';
  const alreadySent = sentCount > 0;

  useEffect(() => {
    if (isGuest) return;
    let active = true;
    fetchConversations(viewerId)
      .then((list) => {
        if (!active) return;
        setConversations(list);
        setLoadError(null);
      })
      .catch((err: unknown) => {
        if (active) setLoadError(getErrorMessage(err, "Couldn't load your chats. Please try again."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isGuest, viewerId]);

  useEffect(() => {
    const value = term.trim();
    if (!value) {
      setResults(null);
      setSearching(false);
      return;
    }
    let active = true;
    setSearching(true);
    const timer = window.setTimeout(() => {
      searchProfilesByTerm(value)
        .then((found) => {
          if (active) setResults(found);
        })
        .catch(() => {
          if (active) setResults([]);
        })
        .finally(() => {
          if (active) setSearching(false);
        });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [term]);

  function toggleSelect(profile: ProfileSummary, conversationId: string | null) {
    setSelected((prev) => {
      const next = new Map(prev);
      if (next.has(profile.id)) next.delete(profile.id);
      else next.set(profile.id, { profile, conversationId });
      return next;
    });
  }

  function isChosen(profileId: string, conversationId: string | null): boolean {
    const entry = selected.get(profileId);
    return entry !== undefined && entry.conversationId === conversationId;
  }

  async function handleSend() {
    if (selected.size === 0 || sending || alreadySent) return;
    setSending(true);
    setSendError(null);
    const body = `${authorName} shared a post with you: ${caption} → ${postUrl}`;
    let succeeded = 0;
    const failures: string[] = [];
    for (const target of selected.values()) {
      try {
        const conversationId = target.conversationId ?? (await startConversation(target.profile.id));
        await sendMessage(conversationId, viewerId, body);
        succeeded += 1;
      } catch {
        failures.push(target.profile.username);
      }
    }
    setSending(false);
    if (succeeded > 0) {
      setSentCount((current) => current + succeeded);
      setSelected(new Map());
      onShared(succeeded);
    }
    if (failures.length > 0) {
      setSendError(`Couldn't send to ${failures.map((name) => `@${name}`).join(', ')}. Please try again.`);
    }
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(postUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      setSendError(getErrorMessage(err, "Couldn't copy the link. Please try again."));
    }
  }

  async function handleNativeShare() {
    try {
      if (navigator.share) {
        await navigator.share({ title: 'ZORVIQUE', text: caption, url: postUrl });
        onShared(1);
      } else {
        await handleCopyLink();
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setSendError(getErrorMessage(err, "Couldn't share this post. Please try again."));
    }
  }

  const searchMatches = results ?? [];
  const existingIds = new Set(conversations.map((conversation) => conversation.other.id));
  const extraMatches = searchMatches.filter((profile) => !existingIds.has(profile.id));

  return (
    <ModalSheet label="Share post" onClose={onClose}>
      <div className="card overflow-hidden rounded-2xl border border-neon-purple/30 shadow-[0_0_30px_rgba(178,107,255,0.2)]">
        <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="flex items-center gap-2 text-base font-semibold text-white">
            <Share2 className="h-5 w-5 text-neon-purple" aria-hidden />
            Share
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-ink-300 transition hover:bg-white/5 hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </header>

        <div className="flex items-center gap-3 px-5 py-4">
          {post.video_url ? (
            <video src={post.video_url} className="h-14 w-14 shrink-0 rounded-xl object-cover" muted playsInline preload="metadata" />
          ) : (
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-neon-purple to-neon-blue text-sm font-bold text-ink-950">
              ZV
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{authorName}</p>
            <p className="line-clamp-2 text-xs leading-relaxed text-ink-400">{caption}</p>
          </div>
        </div>

        {isGuest && (
          <div className="px-5 pb-3">
            <Alert>Sign in to share posts with friends. You can still copy the link.</Alert>
          </div>
        )}
        {loadError && (
          <div className="px-5 pb-3">
            <Alert>{loadError}</Alert>
          </div>
        )}
        {sendError && (
          <div className="px-5 pb-3">
            <Alert>{sendError}</Alert>
          </div>
        )}
        {alreadySent && (
          <div className="px-5 pb-3">
            <Alert>
              Sent to {sentCount} {sentCount === 1 ? 'friend' : 'friends'}.
            </Alert>
          </div>
        )}

        {!isGuest && (
          <div className="px-5 pb-2">
            <label className="relative block">
              <span className="sr-only">Search friends</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden />
              <input
                type="search"
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                placeholder="Search friends by name or username"
                className="field-input w-full pl-10"
              />
            </label>
          </div>
        )}

        <div className="max-h-64 min-h-32 overflow-y-auto px-5 pb-2">
          {loading ? (
            <p className="py-8 text-center text-sm text-ink-400">Loading your chats…</p>
          ) : (
            <>
              {conversations.map((conversation) => (
                <PersonRow
                  key={conversation.id}
                  name={conversation.other.full_name || conversation.other.username}
                  username={conversation.other.username}
                  avatarUrl={conversation.other.avatar_url}
                  selected={isChosen(conversation.other.id, conversation.id)}
                  disabled={alreadySent}
                  onClick={() => toggleSelect(conversation.other, conversation.id)}
                />
              ))}
              {extraMatches.map((profile) => (
                <PersonRow
                  key={profile.id}
                  name={profile.full_name || profile.username}
                  username={profile.username}
                  avatarUrl={profile.avatar_url}
                  selected={isChosen(profile.id, null)}
                  disabled={alreadySent}
                  onClick={() => toggleSelect(profile, null)}
                />
              ))}
              {!searching && term.trim() && extraMatches.length === 0 && conversations.length === 0 && (
                <p className="py-6 text-center text-sm text-ink-400">No friends found for “{term.trim()}”.</p>
              )}
            </>
          )}
        </div>

        {!isGuest && (
          <div className="border-t border-white/10 px-5 py-4">
            <button
              type="button"
              onClick={() => void handleSend()}
              disabled={selected.size === 0 || sending || alreadySent}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-neon-purple to-neon-blue px-4 py-3 text-sm font-semibold text-ink-950 shadow-lg shadow-neon-purple/30 transition duration-200 hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
            >
              <Send className="h-4 w-4" aria-hidden />
              {sending
                ? 'Sending…'
                : alreadySent
                  ? 'Sent'
                  : `Send to ${selected.size === 0 ? '' : selected.size} ${selected.size === 1 ? 'friend' : 'friends'}`.trim()}
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 border-t border-white/10 px-5 py-4">
          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-ink-800/70 px-4 py-3 text-sm font-medium text-ink-100 transition duration-200 hover:border-neon-blue/60 hover:text-white active:scale-[0.98]"
          >
            <Copy className="h-4 w-4" aria-hidden />
            {copied ? 'Copied!' : 'Copy link'}
          </button>
          <button
            type="button"
            onClick={() => void handleNativeShare()}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-ink-800/70 px-4 py-3 text-sm font-medium text-ink-100 transition duration-200 hover:border-neon-purple/60 hover:text-white active:scale-[0.98]"
          >
            <Share2 className="h-4 w-4" aria-hidden />
            More options
          </button>
        </div>
      </div>
      {prompt}
    </ModalSheet>
  );
}

function PersonRow({
  name,
  username,
  avatarUrl,
  selected,
  disabled,
  onClick,
}: {
  name: string;
  username: string;
  avatarUrl: string | null;
  selected: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={`flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition duration-200 disabled:opacity-50 ${
        selected ? 'bg-neon-purple/15 ring-1 ring-neon-purple/60' : 'hover:bg-white/5'
      }`}
    >
      <Avatar name={name} src={avatarUrl} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-white">{name}</span>
        <span className="block truncate text-xs text-ink-400">@{username}</span>
      </span>
      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs transition duration-200 ${
          selected ? 'border-neon-purple bg-neon-purple text-ink-950' : 'border-white/30'
        }`}
        aria-hidden
      >
        {selected ? '✓' : ''}
      </span>
    </button>
  );
}
