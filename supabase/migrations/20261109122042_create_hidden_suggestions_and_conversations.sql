/*
# Per-user hidden suggestions and hidden conversations

1. New Tables
- `hidden_suggestions`: records that a signed-in user removed a suggested member from their Search suggestions. Columns: `user_id`, `hidden_user_id`, `created_at`.
- `hidden_conversations`: records that a signed-in user removed a conversation from their own Chat list. Columns: `user_id`, `conversation_id`, `hidden_at`.

2. Security
- Row level security enabled on both tables.
- Only signed-in users can access these tables, and only for rows where `user_id` is their own account.
- Hiding a conversation requires the user to be a member of it.
- No messages, conversations, profiles or accounts are changed or deleted.

3. Important Notes
- Hiding a conversation is per user. The other person keeps the conversation and all messages.
- A hidden conversation reappears in the Chat list only when a newer message arrives in it.
*/

CREATE TABLE IF NOT EXISTS hidden_suggestions (
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  hidden_user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, hidden_user_id),
  CHECK (user_id <> hidden_user_id)
);

ALTER TABLE hidden_suggestions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON hidden_suggestions TO authenticated;

DROP POLICY IF EXISTS "select_own_hidden_suggestions" ON hidden_suggestions;
CREATE POLICY "select_own_hidden_suggestions" ON hidden_suggestions FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_hidden_suggestions" ON hidden_suggestions;
CREATE POLICY "insert_own_hidden_suggestions" ON hidden_suggestions FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS hidden_conversations (
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  hidden_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, conversation_id)
);

ALTER TABLE hidden_conversations ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON hidden_conversations TO authenticated;
GRANT UPDATE (hidden_at) ON hidden_conversations TO authenticated;

DROP POLICY IF EXISTS "select_own_hidden_conversations" ON hidden_conversations;
CREATE POLICY "select_own_hidden_conversations" ON hidden_conversations FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_hidden_conversations" ON hidden_conversations;
CREATE POLICY "insert_own_hidden_conversations" ON hidden_conversations FOR INSERT
  TO authenticated WITH CHECK (
    auth.uid() = user_id AND EXISTS (
      SELECT 1 FROM conversation_members m
      WHERE m.conversation_id = hidden_conversations.conversation_id AND m.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "update_own_hidden_conversations" ON hidden_conversations;
CREATE POLICY "update_own_hidden_conversations" ON hidden_conversations FOR UPDATE
  TO authenticated USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id AND EXISTS (
      SELECT 1 FROM conversation_members m
      WHERE m.conversation_id = hidden_conversations.conversation_id AND m.user_id = auth.uid()
    )
  );
