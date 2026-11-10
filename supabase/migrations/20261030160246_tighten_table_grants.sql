/*
# Tighten table privileges for the social schema

1. Summary
- Removes the broad default privileges Supabase gives new public tables (including TRUNCATE, REFERENCES, TRIGGER and table-wide UPDATE/INSERT) from the anonymous and signed-in roles.
- Re-grants only the actions the app uses, so row-level rules and column-level limits apply exactly as intended.

2. Changes
- profiles: signed-in users can read profiles and update only username, full_name, bio, website, avatar_url and updated_at. Profile rows are created by the sign-up trigger, never by users directly.
- posts, followers, likes, comments: signed-in users can read, create and delete (rows they own are enforced by row-level policies).
- notifications: signed-in users can read and mark as read (is_read only). Notifications are created by database triggers.
- anon: no privileges on any table. The app requires sign-in.

3. Important notes
- No data is removed or altered. Only permissions change.
- Existing row policies are unchanged.
*/

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

GRANT SELECT ON profiles TO authenticated;
GRANT UPDATE (username, full_name, bio, website, avatar_url, updated_at) ON profiles TO authenticated;

GRANT SELECT, INSERT, DELETE ON posts TO authenticated;
GRANT SELECT, INSERT, DELETE ON followers TO authenticated;
GRANT SELECT, INSERT, DELETE ON likes TO authenticated;
GRANT SELECT, INSERT, DELETE ON comments TO authenticated;

GRANT SELECT ON notifications TO authenticated;
GRANT UPDATE (is_read) ON notifications TO authenticated;
