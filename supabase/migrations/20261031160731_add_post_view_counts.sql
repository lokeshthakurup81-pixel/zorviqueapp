/*
# Post view counts

1. Modified Tables
- `posts`: new column `view_count` (integer, default 0). It holds how many distinct members have watched the post. Existing posts start at 0.

2. New Tables
- `post_views`: one row per member per post (post_id, viewer_id, created_at). The primary key (post_id, viewer_id) means each member is counted only once per post.

3. Security
- Row level security is enabled on `post_views`.
- Signed-in members may insert only their own view rows, and only for posts written by someone else, so authors cannot inflate their own counts.
- Members cannot read the view rows, so nobody can see who watched a post. Only the total is shown.
- Grants: INSERT on `post_views` to `authenticated` only.
- A trigger adds 1 to `posts.view_count` for each new view row. The trigger function is not callable by app roles, so counts can only change through a real view.

4. Notes
- Foreign keys cascade when a post or profile is deleted, so orphaned views cannot remain.
- Every statement is idempotent so the migration can be re-applied safely.
*/

ALTER TABLE posts ADD COLUMN IF NOT EXISTS view_count integer NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS post_views (
  post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  viewer_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, viewer_id)
);

CREATE INDEX IF NOT EXISTS post_views_viewer_id_idx ON post_views (viewer_id);

ALTER TABLE post_views ENABLE ROW LEVEL SECURITY;

GRANT INSERT ON post_views TO authenticated;

DROP POLICY IF EXISTS "post_views_insert_viewer" ON post_views;
CREATE POLICY "post_views_insert_viewer" ON post_views FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = viewer_id
    AND NOT EXISTS (
      SELECT 1 FROM posts WHERE posts.id = post_views.post_id AND posts.user_id = auth.uid()
    )
  );

CREATE OR REPLACE FUNCTION public.bump_post_view_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.posts SET view_count = view_count + 1 WHERE id = NEW.post_id;
  RETURN NULL;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.bump_post_view_count() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS post_views_bump_count ON public.post_views;
CREATE TRIGGER post_views_bump_count
  AFTER INSERT ON public.post_views
  FOR EACH ROW EXECUTE FUNCTION public.bump_post_view_count();
