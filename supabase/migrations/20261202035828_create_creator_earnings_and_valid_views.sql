/*
# Creator earnings table + valid-view counter

1. New Tables
- `creator_earnings`
  - `id` (uuid, primary key, auto-generated)
  - `user_id` (uuid, NOT NULL, references auth.users on delete cascade, defaults to the
    authenticated user) — the creator who earned the amount
  - `post_id` (uuid, nullable, references posts on delete set null) — the post that
    generated the earning, when known
  - `amount_inr` (numeric 12,2, NOT NULL) — earning amount in Indian Rupees
  - `status` (text, NOT NULL, default 'pending', check: pending | approved | rejected)
  - `created_at` (timestamptz, default now())
  - `approved_at` (timestamptz, nullable) — when the earning was approved

2. New Functions
- `count_valid_views(p_user_id uuid)` returns bigint: counts deduplicated, monetization-
  eligible views (one row per distinct viewer+post pair, excluding the post author's own
  views) for the given creator. Runs with the caller's privileges so row level security
  still applies. Used by the Creator Dashboard "Valid views" card.

3. Security
- RLS enabled on `creator_earnings`.
- SELECT policy: authenticated users can read ONLY their own earning rows
  (auth.uid() = user_id). There are deliberately NO insert/update/delete policies for
  client roles — earnings are written by the platform (service role), never by users.
- Grants: SELECT on `creator_earnings` to authenticated and service_role only.
- `count_valid_views`: EXECUTE granted to authenticated; revoked from PUBLIC and anon.
*/

CREATE TABLE IF NOT EXISTS creator_earnings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  post_id uuid REFERENCES posts(id) ON DELETE SET NULL,
  amount_inr numeric(12,2) NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  approved_at timestamptz
);

ALTER TABLE creator_earnings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Creators can view own earnings" ON creator_earnings;
CREATE POLICY "Creators can view own earnings"
ON creator_earnings FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

GRANT SELECT ON creator_earnings TO authenticated, service_role;

CREATE OR REPLACE FUNCTION count_valid_views(p_user_id uuid)
RETURNS bigint
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT count(DISTINCT (pv.post_id, pv.viewer_id))::bigint
  FROM post_views pv
  JOIN posts p ON p.id = pv.post_id
  WHERE p.user_id = p_user_id
    AND pv.viewer_id IS DISTINCT FROM p.user_id;
$$;

REVOKE EXECUTE ON FUNCTION count_valid_views(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION count_valid_views(uuid) TO authenticated;
