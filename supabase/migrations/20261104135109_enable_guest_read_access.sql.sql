/*
# Enable Public Guest Browsing

## Purpose
Convert ZORVIQUE from a sign-in-required app to a public social platform where
unauthenticated guests can browse all public content. Writes remain
authenticated-only.

## Changes
1. Grant anon SELECT on all public-content tables so the anon-key client can read.
2. Add anon SELECT policies (alongside existing authenticated ones) on:
   - profiles (all profiles are public)
   - posts (all posts are public)
   - comments (all comments on public posts)
   - likes (all likes are public — needed for like counts)
   - followers (all follow relationships are public — needed for counts)
   - reposts (public — needed for repost counts)
   - shares (public — needed for share counts)
   - post_tags (public — needed for tagged-posts grid)
   - stories (active stories are public — needed for story rail)
3. Chat tables (conversations, conversation_members, messages) stay
   authenticated-only — private messaging must never be exposed to guests.
4. Notifications stay authenticated-only — private to each user.
5. post_views stays authenticated-only INSERT (no SELECT needed by the app).
6. All write operations (INSERT/UPDATE/DELETE) remain authenticated-only.

## Security Notes
- No private data is exposed: chat messages, notifications, and post_views
  remain authenticated-only.
- Guests can READ public content but cannot WRITE anything.
- The USING (true) on SELECT policies is intentional: all content on these
  tables is public by design (this is a public social platform).
*/

-- profiles: anon can read all public profiles
GRANT SELECT ON profiles TO anon;
DROP POLICY IF EXISTS "profiles_select_signed_in" ON profiles;
CREATE POLICY "profiles_select_public"
  ON profiles FOR SELECT
  TO anon, authenticated USING (true);

-- posts: anon can read all public posts
GRANT SELECT ON posts TO anon;
DROP POLICY IF EXISTS "posts_select_signed_in" ON posts;
CREATE POLICY "posts_select_public"
  ON posts FOR SELECT
  TO anon, authenticated USING (true);

-- comments: anon can read all comments
GRANT SELECT ON comments TO anon;
DROP POLICY IF EXISTS "comments_select_signed_in" ON comments;
CREATE POLICY "comments_select_public"
  ON comments FOR SELECT
  TO anon, authenticated USING (true);

-- likes: anon can read all likes (for like counts and liked-by display)
GRANT SELECT ON likes TO anon;
DROP POLICY IF EXISTS "likes_select_signed_in" ON likes;
CREATE POLICY "likes_select_public"
  ON likes FOR SELECT
  TO anon, authenticated USING (true);

-- followers: anon can read all follow relationships (for follower/following counts)
GRANT SELECT ON followers TO anon;
DROP POLICY IF EXISTS "followers_select_signed_in" ON followers;
CREATE POLICY "followers_select_public"
  ON followers FOR SELECT
  TO anon, authenticated USING (true);

-- reposts: anon can read (for repost counts)
GRANT SELECT ON reposts TO anon;
DROP POLICY IF EXISTS "reposts_select_signed_in" ON reposts;
CREATE POLICY "reposts_select_public"
  ON reposts FOR SELECT
  TO anon, authenticated USING (true);

-- shares: anon can read (for share counts)
GRANT SELECT ON shares TO anon;
DROP POLICY IF EXISTS "shares_select_signed_in" ON shares;
CREATE POLICY "shares_select_public"
  ON shares FOR SELECT
  TO anon, authenticated USING (true);

-- post_tags: anon can read (for tagged-posts grid)
GRANT SELECT ON post_tags TO anon;
DROP POLICY IF EXISTS "post_tags_select_signed_in" ON post_tags;
CREATE POLICY "post_tags_select_public"
  ON post_tags FOR SELECT
  TO anon, authenticated USING (true);

-- stories: anon can read active (non-expired) stories
GRANT SELECT ON stories TO anon;
DROP POLICY IF EXISTS "stories_select_active_signed_in" ON stories;
CREATE POLICY "stories_select_active_public"
  ON stories FOR SELECT
  TO anon, authenticated USING (expires_at > now());

-- is_username_available RPC: allow anon to call (needed for search)
-- Already has EXECUTE on PUBLIC by default, no change needed.
