/*
# Restrict guest access to public profile columns

1. Changed Access
- Guests (anon role) previously could read every column of profiles, including notification preferences.
- Guests can now read only public profile fields: id, username, zorvique_id, full_name, bio, website, avatar_url, created_at.

2. Security
- Revoke table-wide SELECT on profiles from anon.
- Grant column-level SELECT on public fields only to anon.
- Signed-in access to profiles is unchanged.
- The existing anon row policy on profiles still applies, so guests can read rows but not private settings columns.
*/

REVOKE SELECT ON profiles FROM anon;
GRANT SELECT (id, username, zorvique_id, full_name, bio, website, avatar_url, created_at) ON profiles TO anon;
