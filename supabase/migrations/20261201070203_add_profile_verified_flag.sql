/*
# Add verification flag to profiles

1. Modified Tables
- `profiles`: adds a nullable `is_verified` boolean column (defaults to false for existing rows).
  This drives the verification badge shown on the Creator Dashboard profile card.

2. Security
- The column is readable through the existing profile SELECT grants and is NOT granted for
  writes to any client role: only a service role / manual process can mark an account verified.
- RLS is unchanged; the existing profile policies continue to apply.
*/

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_verified boolean NOT NULL DEFAULT false;
