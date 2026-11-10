/*
# Direct messages: conversations, members and messages

1. Summary
- Adds private one-to-one conversations between two users, with messages and read tracking.
- Adds a way to start a conversation with someone, and a count of unread messages for the signed-in user.

2. New tables
- conversations: one row per conversation.
- conversation_members: which two users belong to a conversation, and when each last read it (last_read_at).
- messages: text messages (1 to 1000 characters) with sender and time.

3. New functions
- is_conversation_member(conversation): checks whether the signed-in user belongs to a conversation. Used by the access rules.
- start_conversation(other_user): returns the existing conversation with that person, or creates one. Signed-in users only.
- unread_message_count(): number of messages from others that the signed-in user has not read yet.

4. Security
- Row-level security is enabled on all three tables.
- Only members can read a conversation, its members and its messages.
- Messages can only be sent by the signed-in user, into conversations they belong to.
- Users can update only their own last_read_at value.
- Conversations and members cannot be created or edited directly; start_conversation handles that.
- Anonymous visitors have no access.

5. Important notes
- Deleting a user removes their memberships and messages (cascade).
*/

CREATE TABLE IF NOT EXISTS conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS conversation_members (
  conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  last_read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (conversation_id, user_id)
);

CREATE INDEX IF NOT EXISTS conversation_members_user_idx ON conversation_members (user_id);

CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS messages_conversation_created_idx ON messages (conversation_id, created_at);

ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_conversation_member(conversation uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.conversation_members cm
    WHERE cm.conversation_id = conversation AND cm.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.start_conversation(other_user uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  me uuid := auth.uid();
  existing uuid;
  new_id uuid;
BEGIN
  IF me IS NULL THEN
    RAISE EXCEPTION 'Sign in to send messages' USING ERRCODE = '42501';
  END IF;
  IF other_user IS NULL OR other_user = me THEN
    RAISE EXCEPTION 'Choose someone else to message' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = other_user) THEN
    RAISE EXCEPTION 'That person is no longer on ZORVIQUE' USING ERRCODE = 'P0002';
  END IF;

  SELECT m1.conversation_id INTO existing
  FROM public.conversation_members m1
  JOIN public.conversation_members m2
    ON m2.conversation_id = m1.conversation_id AND m2.user_id = other_user
  WHERE m1.user_id = me
  LIMIT 1;

  IF existing IS NOT NULL THEN
    RETURN existing;
  END IF;

  INSERT INTO public.conversations DEFAULT VALUES RETURNING id INTO new_id;
  INSERT INTO public.conversation_members (conversation_id, user_id) VALUES (new_id, me), (new_id, other_user);
  RETURN new_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.unread_message_count()
RETURNS integer
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT count(*)::integer
  FROM public.messages m
  JOIN public.conversation_members cm
    ON cm.conversation_id = m.conversation_id AND cm.user_id = auth.uid()
  WHERE m.sender_id <> auth.uid() AND m.created_at > cm.last_read_at;
$$;

REVOKE EXECUTE ON FUNCTION public.is_conversation_member(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.start_conversation(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.unread_message_count() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_conversation_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.start_conversation(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.unread_message_count() TO authenticated;

GRANT SELECT ON conversations TO authenticated;
GRANT SELECT ON conversation_members TO authenticated;
GRANT UPDATE (last_read_at) ON conversation_members TO authenticated;
GRANT SELECT, INSERT ON messages TO authenticated;

DROP POLICY IF EXISTS "conversations_select_members" ON conversations;
CREATE POLICY "conversations_select_members" ON conversations FOR SELECT
  TO authenticated
  USING (public.is_conversation_member(id));

DROP POLICY IF EXISTS "conversation_members_select_members" ON conversation_members;
CREATE POLICY "conversation_members_select_members" ON conversation_members FOR SELECT
  TO authenticated
  USING (public.is_conversation_member(conversation_id));

DROP POLICY IF EXISTS "conversation_members_update_own" ON conversation_members;
CREATE POLICY "conversation_members_update_own" ON conversation_members FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "messages_select_members" ON messages;
CREATE POLICY "messages_select_members" ON messages FOR SELECT
  TO authenticated
  USING (public.is_conversation_member(conversation_id));

DROP POLICY IF EXISTS "messages_insert_own" ON messages;
CREATE POLICY "messages_insert_own" ON messages FOR INSERT
  TO authenticated
  WITH CHECK (sender_id = auth.uid() AND public.is_conversation_member(conversation_id));
