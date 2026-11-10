/*
# Let signed-in members read bookmark rows for counts

1. Modified Tables
- `bookmarks`: the SELECT policy now allows any signed-in member to read rows, so the saved count on each reel is real. Previously only the owner could read rows, which would have made the count show only the viewer's own saves.

2. Security
- Writes are still restricted: members can insert and delete only rows where user_id is their own id.
- No anon access is granted.
*/

DROP POLICY IF EXISTS "bookmarks_select_own" ON bookmarks;
DROP POLICY IF EXISTS "bookmarks_select_signed_in" ON bookmarks;
CREATE POLICY "bookmarks_select_signed_in" ON bookmarks FOR SELECT
  TO authenticated USING (true);
