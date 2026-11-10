/*
# Narrow grants on post_views and post_tags

1. What changed
- Supabase gave the anon and authenticated roles every privilege on new public tables by default. This migration removes all of them from `post_views` and `post_tags`.
- It then grants back only what the app uses.

2. Resulting access
- `post_views`: authenticated may INSERT only. Nobody may read, update, delete or truncate it.
- `post_tags`: authenticated may SELECT, INSERT and DELETE. anon has no access. No UPDATE or TRUNCATE.

3. Security
- Row level security policies from the earlier migrations are unchanged and still decide which rows each member can touch.

4. Notes
- Every statement is idempotent so the migration can be re-applied safely.
*/

REVOKE ALL ON post_views FROM anon, authenticated;
GRANT INSERT ON post_views TO authenticated;

REVOKE ALL ON post_tags FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON post_tags TO authenticated;
