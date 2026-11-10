/*
# Restrict story table privileges for signed-in members

1. Modified tables
- `stories`: removed table privileges that the database added by default (UPDATE, TRUNCATE, TRIGGER, REFERENCES) from the `authenticated` role.

2. Security
- Signed-in members keep only SELECT, INSERT and DELETE, which match the story policies.
- Stories cannot be edited or truncated by app users.

3. Notes
- Row level security and existing policies are unchanged.
- No data is modified.
*/

REVOKE UPDATE, TRUNCATE, TRIGGER, REFERENCES ON stories FROM authenticated;
