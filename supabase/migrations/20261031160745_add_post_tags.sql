/*
# Post tags for the profile Tagged tab

1. New Tables
- `post_tags`: one row per person tagged in a post (post_id, tagged_user_id, tagged_by, created_at). The primary key (post_id, tagged_user_id) means a person can be tagged in a post only once.

2. Security
- Row level security is enabled on `post_tags`.
- Signed-in members can read all tags, because tagged posts are shown on the tagged member's profile.
- Only the author of a post can add tags to it, and the tagger must be the signed-in member.
- Either the person who added the tag or the tagged person can remove it.
- Grants: SELECT, INSERT and DELETE to `authenticated` only. No UPDATE and no anon access.

3. Notes
- Foreign keys cascade when a post or profile is deleted, so orphaned tags cannot remain.
- Every statement is idempotent so the migration can be re-applied safely.
*/

CREATE TABLE IF NOT EXISTS post_tags (
  post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  tagged_user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  tagged_by uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, tagged_user_id)
);

CREATE INDEX IF NOT EXISTS post_tags_tagged_user_idx ON post_tags (tagged_user_id, created_at DESC);

ALTER TABLE post_tags ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON post_tags TO authenticated;

DROP POLICY IF EXISTS "post_tags_select_signed_in" ON post_tags;
CREATE POLICY "post_tags_select_signed_in" ON post_tags FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "post_tags_insert_post_author" ON post_tags;
CREATE POLICY "post_tags_insert_post_author" ON post_tags FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = tagged_by
    AND EXISTS (
      SELECT 1 FROM posts WHERE posts.id = post_tags.post_id AND posts.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "post_tags_delete_tagger_or_tagged" ON post_tags;
CREATE POLICY "post_tags_delete_tagger_or_tagged" ON post_tags FOR DELETE
  TO authenticated
  USING (auth.uid() = tagged_by OR auth.uid() = tagged_user_id);
