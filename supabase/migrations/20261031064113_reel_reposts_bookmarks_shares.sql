/*
# Reposts, bookmarks and shares for reels and posts

1. New Tables
- `reposts`: one row per member who reposted a post (post_id, user_id, created_at). Primary key (post_id, user_id) so a member can repost a post only once.
- `bookmarks`: one row per member who saved a post (post_id, user_id, created_at). Primary key (post_id, user_id).
- `shares`: one row per share action (id, post_id, user_id, created_at). A member can share the same post more than once; each share is counted.

2. Security
- Row level security is enabled on all three tables.
- Signed-in members can read all rows so counts and their own state can be shown.
- Members can only insert and delete rows where user_id is their own id (reposts and bookmarks). Shares are insert-only.
- Grants are limited to the verbs the app uses (no UPDATE, no anon access).

3. Notes
- Foreign keys cascade when a post or profile is deleted, so orphaned counts cannot remain.
- Every statement is idempotent so the migration can be re-applied safely.
*/

CREATE TABLE IF NOT EXISTS reposts (
  post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS bookmarks (
  post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS reposts_post_id_idx ON reposts (post_id);
CREATE INDEX IF NOT EXISTS bookmarks_post_id_idx ON bookmarks (post_id);
CREATE INDEX IF NOT EXISTS bookmarks_user_id_idx ON bookmarks (user_id);
CREATE INDEX IF NOT EXISTS shares_post_id_idx ON shares (post_id);

ALTER TABLE reposts ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE shares ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON reposts TO authenticated;
GRANT SELECT, INSERT, DELETE ON bookmarks TO authenticated;
GRANT SELECT, INSERT ON shares TO authenticated;

DROP POLICY IF EXISTS "reposts_select_signed_in" ON reposts;
CREATE POLICY "reposts_select_signed_in" ON reposts FOR SELECT
  TO authenticated USING (true);
DROP POLICY IF EXISTS "reposts_insert_own" ON reposts;
CREATE POLICY "reposts_insert_own" ON reposts FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "reposts_delete_own" ON reposts;
CREATE POLICY "reposts_delete_own" ON reposts FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "bookmarks_select_own" ON bookmarks;
CREATE POLICY "bookmarks_select_own" ON bookmarks FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "bookmarks_insert_own" ON bookmarks;
CREATE POLICY "bookmarks_insert_own" ON bookmarks FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "bookmarks_delete_own" ON bookmarks;
CREATE POLICY "bookmarks_delete_own" ON bookmarks FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "shares_select_signed_in" ON shares;
CREATE POLICY "shares_select_signed_in" ON shares FOR SELECT
  TO authenticated USING (true);
DROP POLICY IF EXISTS "shares_insert_own" ON shares;
CREATE POLICY "shares_insert_own" ON shares FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
