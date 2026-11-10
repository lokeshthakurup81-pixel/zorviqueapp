import { supabase } from '@/lib/supabase';
import type { ConversationSummary, Message, ProfileSummary } from '@/lib/types';

const SUMMARY_COLUMNS = 'id, username, full_name, avatar_url, zorvique_id';
const RECENT_MESSAGE_LIMIT = 300;

export async function startConversation(otherUserId: string): Promise<string> {
  const { data, error } = await supabase.rpc('start_conversation', { other_user: otherUserId });
  if (error) throw error;
  if (typeof data !== 'string') throw new Error('Conversation could not be opened.');
  return data;
}

export async function fetchUnreadMessageCount(): Promise<number> {
  const { data, error } = await supabase.rpc('unread_message_count');
  if (error) throw error;
  return typeof data === 'number' ? data : 0;
}

export async function fetchConversations(viewerId: string): Promise<ConversationSummary[]> {
  const { data: memberships, error: membershipError } = await supabase
    .from('conversation_members')
    .select('conversation_id, last_read_at')
    .eq('user_id', viewerId);
  if (membershipError) throw membershipError;
  const mine = (memberships ?? []) as { conversation_id: string; last_read_at: string }[];
  if (mine.length === 0) return [];

  const { data: hiddenRows, error: hiddenError } = await supabase
    .from('hidden_conversations')
    .select('conversation_id, hidden_at')
    .eq('user_id', viewerId);
  if (hiddenError) throw hiddenError;
  const hiddenAtByConversation = new Map(
    (hiddenRows ?? []).map((row) => [row.conversation_id as string, row.hidden_at as string])
  );

  const conversationIds = mine.map((row) => row.conversation_id);
  const [othersResult, messagesResult] = await Promise.all([
    supabase
      .from('conversation_members')
      .select('conversation_id, user_id')
      .in('conversation_id', conversationIds)
      .neq('user_id', viewerId),
    supabase
      .from('messages')
      .select('id, conversation_id, sender_id, body, created_at')
      .in('conversation_id', conversationIds)
      .order('created_at', { ascending: false })
      .limit(RECENT_MESSAGE_LIMIT),
  ]);
  if (othersResult.error) throw othersResult.error;
  if (messagesResult.error) throw messagesResult.error;

  const otherIds = [...new Set((othersResult.data ?? []).map((row) => row.user_id as string))];
  const { data: profileRows, error: profileError } = otherIds.length
    ? await supabase.from('profiles').select(SUMMARY_COLUMNS).in('id', otherIds)
    : { data: [], error: null };
  if (profileError) throw profileError;
  const profiles = new Map((profileRows as ProfileSummary[]).map((profile) => [profile.id, profile]));

  const otherByConversation = new Map<string, string>();
  for (const row of othersResult.data ?? []) {
    otherByConversation.set(row.conversation_id as string, row.user_id as string);
  }
  const lastByConversation = new Map<string, Message>();
  const unreadByConversation = new Set<string>();
  const readAt = new Map(mine.map((row) => [row.conversation_id, row.last_read_at]));
  for (const row of (messagesResult.data ?? []) as Message[]) {
    if (!lastByConversation.has(row.conversation_id)) lastByConversation.set(row.conversation_id, row);
    const last = readAt.get(row.conversation_id);
    if (row.sender_id !== viewerId && last && row.created_at > last) {
      unreadByConversation.add(row.conversation_id);
    }
  }

  const summaries: ConversationSummary[] = [];
  for (const id of conversationIds) {
    const otherId = otherByConversation.get(id);
    const other = otherId ? profiles.get(otherId) : undefined;
    if (!other) continue;
    const hiddenAt = hiddenAtByConversation.get(id);
    const lastMessage = lastByConversation.get(id) ?? null;
    if (hiddenAt && (!lastMessage || lastMessage.created_at <= hiddenAt)) continue;
    summaries.push({
      id,
      other,
      lastMessage,
      unread: unreadByConversation.has(id),
    });
  }
  return summaries.sort((a, b) => {
    const aTime = a.lastMessage?.created_at ?? '';
    const bTime = b.lastMessage?.created_at ?? '';
    return bTime.localeCompare(aTime);
  });
}

export async function hideConversation(viewerId: string, conversationId: string): Promise<void> {
  const hiddenAt = new Date().toISOString();
  const { data, error } = await supabase
    .from('hidden_conversations')
    .update({ hidden_at: hiddenAt })
    .eq('user_id', viewerId)
    .eq('conversation_id', conversationId)
    .select('conversation_id');
  if (error) throw error;
  if ((data ?? []).length > 0) return;

  const { error: insertError } = await supabase
    .from('hidden_conversations')
    .insert({ user_id: viewerId, conversation_id: conversationId });
  if (insertError) throw insertError;
}

export async function fetchConversationIdsWithMessage(conversationIds: string[], term: string): Promise<string[]> {
  if (conversationIds.length === 0 || term === '') return [];
  const escaped = term.replace(/[\\%_]/g, (char) => `\\${char}`);
  const { data, error } = await supabase
    .from('messages')
    .select('conversation_id')
    .in('conversation_id', conversationIds)
    .ilike('body', `%${escaped}%`)
    .limit(1000);
  if (error) throw error;
  return [...new Set((data ?? []).map((row) => row.conversation_id as string))];
}

export async function fetchMessages(conversationId: string): Promise<Message[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('id, conversation_id, sender_id, body, created_at')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })
    .limit(500);
  if (error) throw error;
  return (data ?? []) as Message[];
}

export async function sendMessage(conversationId: string, senderId: string, body: string): Promise<Message> {
  const { data, error } = await supabase
    .from('messages')
    .insert({ conversation_id: conversationId, sender_id: senderId, body })
    .select('id, conversation_id, sender_id, body, created_at')
    .single();
  if (error) throw error;
  return data as Message;
}

export async function markConversationRead(conversationId: string, viewerId: string): Promise<void> {
  const { error } = await supabase
    .from('conversation_members')
    .update({ last_read_at: new Date().toISOString() })
    .eq('conversation_id', conversationId)
    .eq('user_id', viewerId);
  if (error) throw error;
}

export async function fetchConversationPartner(conversationId: string, viewerId: string): Promise<ProfileSummary | null> {
  const { data, error } = await supabase
    .from('conversation_members')
    .select('user_id')
    .eq('conversation_id', conversationId)
    .neq('user_id', viewerId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select(SUMMARY_COLUMNS)
    .eq('id', (data as { user_id: string }).user_id)
    .maybeSingle();
  if (profileError) throw profileError;
  return (profile as ProfileSummary | null) ?? null;
}
