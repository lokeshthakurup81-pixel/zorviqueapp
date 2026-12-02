/*
# Fix Creator Dashboard access: readable view history + locked-down earnings

1. Modified Tables
- `post_views`: grants SELECT to authenticated and adds a SELECT policy. Previously the
  table was INSERT-only for clients, so the Creator Dashboard's view-growth queries failed
  with a permission error and the page showed "Something went wrong". The new policy lets a
  signed-in user read ONLY (a) rows where they are the viewer, or (b) rows on posts they
  own. Nobody can browse the full view log.
- `creator_earnings`: revokes the broad anon INSERT/UPDATE/DELETE/SELECT grants that were
  mistakenly present. Earnings remain readable only by their owner (authenticated, own
  rows via the existing policy); writes stay service-role only.

2. Security
- No new columns or tables. RLS stays enabled on both tables.
- post_views SELECT policy is deny-by-default outside the two cases above; anon still has
  no access to post_views.
*/

GRANT SELECT ON post_views TO authenticated;

DROP POLICY IF EXISTS "post_views_select_owner_or_viewer" ON post_views;
CREATE POLICY "post_views_select_owner_or_viewer"
ON post_views FOR SELECT
TO authenticated
USING (
  auth.uid() = viewer_id
  OR EXISTS (
    SELECT 1 FROM posts p
    WHERE p.id = post_views.post_id AND p.user_id = auth.uid()
  )
);

REVOKE ALL ON creator_earnings FROM anon;
