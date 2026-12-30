/*
# Creator withdrawals table

1. New Tables
- `withdrawals`
  - `id` (uuid, primary key, auto-generated)
  - `user_id` (uuid, NOT NULL, references auth.users on delete cascade, defaults to the
    authenticated user) — the creator requesting the withdrawal
  - `amount_inr` (numeric 12,2, NOT NULL) — requested amount in Indian Rupees
  - `method` (text, NOT NULL, check: upi | bank) — payout method
  - `destination` (text, NOT NULL) — UPI ID or masked bank account reference
  - `status` (text, NOT NULL, default 'pending', check: pending | completed | rejected)
  - `created_at` (timestamptz, default now())

2. Security
- RLS enabled.
- SELECT policy: authenticated users read ONLY their own withdrawal rows.
- INSERT policy: authenticated users can create withdrawals ONLY for themselves AND only
  for amounts of at least 500 (the minimum withdrawal), enforced in the policy itself.
- No UPDATE/DELETE policies: withdrawal rows are immutable from the client; status changes
  are made by the platform via the service role.
- Grants: SELECT + INSERT to authenticated; SELECT to service_role.
*/

CREATE TABLE IF NOT EXISTS withdrawals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  amount_inr numeric(12,2) NOT NULL,
  method text NOT NULL CHECK (method IN ('upi', 'bank')),
  destination text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE withdrawals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Creators can view own withdrawals" ON withdrawals;
CREATE POLICY "Creators can view own withdrawals"
ON withdrawals FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Creators can request withdrawals of at least 500" ON withdrawals;
CREATE POLICY "Creators can request withdrawals of at least 500"
ON withdrawals FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id AND amount_inr >= 500);

GRANT SELECT, INSERT ON withdrawals TO authenticated;
GRANT SELECT ON withdrawals TO service_role;
