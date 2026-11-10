/*
# Restrict reel action table grants to signed-in members

1. Modified Tables
- `reposts`, `bookmarks`, `shares`: removed grants that Supabase applied by default to the `anon` role.
- `reposts`, `bookmarks`, `shares`: removed unused table privileges (TRIGGER, TRUNCATE, REFERENCES, UPDATE) from `authenticated`.

2. Security
- Anonymous visitors have no privileges on these tables at all.
- Signed-in members keep only the verbs their policies use:
  - reposts and bookmarks: SELECT, INSERT, DELETE
  - shares: SELECT, INSERT

3. Notes
- Row level security and existing policies are unchanged.
- No data is modified.
*/

REVOKE ALL ON reposts, bookmarks, shares FROM anon;
REVOKE ALL ON reposts, bookmarks, shares FROM authenticated;
GRANT SELECT, INSERT, DELETE ON reposts, bookmarks TO authenticated;
GRANT SELECT, INSERT ON shares TO authenticated;
