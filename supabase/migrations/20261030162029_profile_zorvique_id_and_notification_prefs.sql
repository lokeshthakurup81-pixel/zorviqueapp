/*
# Profile ZORVIQUE ID and notification preferences

1. Summary
- Gives every profile a unique ZORVIQUE ID (for example ZV-7F3A9C21) that other people can search for.
- Adds three notification switches per user (follows, likes, comments). The notification triggers now respect them.

2. New columns on profiles
- zorvique_id (text, unique): generated automatically for new and existing profiles.
- notify_follows, notify_likes, notify_comments (boolean, default true): whether the user wants those notifications.

3. Modified functions
- notify_on_follow, notify_on_like, notify_on_comment: only create a notification when the recipient has that switch on.

4. Security
- Users can update their own notification switches through the existing own-profile update policy and column grant.
- The ZORVIQUE ID is public like the username and cannot be changed by users.

5. Important notes
- No existing data is removed or changed. Existing profiles receive a new ZORVIQUE ID automatically.
*/

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS zorvique_id text;

UPDATE profiles
SET zorvique_id = 'ZV-' || upper(substr(md5(gen_random_uuid()::text), 1, 8))
WHERE zorvique_id IS NULL;

ALTER TABLE profiles ALTER COLUMN zorvique_id SET DEFAULT ('ZV-' || upper(substr(md5(gen_random_uuid()::text), 1, 8)));
ALTER TABLE profiles ALTER COLUMN zorvique_id SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_zorvique_id_key') THEN
    ALTER TABLE profiles ADD CONSTRAINT profiles_zorvique_id_key UNIQUE (zorvique_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_zorvique_id_format') THEN
    ALTER TABLE profiles ADD CONSTRAINT profiles_zorvique_id_format CHECK (zorvique_id ~ '^ZV-[A-Z0-9]{8}$');
  END IF;
END $$;

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS notify_follows boolean NOT NULL DEFAULT true;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS notify_likes boolean NOT NULL DEFAULT true;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS notify_comments boolean NOT NULL DEFAULT true;

REVOKE UPDATE (username, full_name, bio, website, avatar_url, updated_at) ON profiles FROM authenticated;
GRANT UPDATE (username, full_name, bio, website, avatar_url, updated_at, notify_follows, notify_likes, notify_comments) ON profiles TO authenticated;

CREATE OR REPLACE FUNCTION public.notify_on_follow()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  INSERT INTO public.notifications (recipient_id, actor_id, type)
  SELECT NEW.following_id, NEW.follower_id, 'follow'
  FROM public.profiles p
  WHERE p.id = NEW.following_id AND p.notify_follows;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.notify_on_like()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  INSERT INTO public.notifications (recipient_id, actor_id, type, post_id)
  SELECT p.user_id, NEW.user_id, 'like', p.id
  FROM public.posts p
  JOIN public.profiles r ON r.id = p.user_id
  WHERE p.id = NEW.post_id AND p.user_id <> NEW.user_id AND r.notify_likes;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.notify_on_comment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  INSERT INTO public.notifications (recipient_id, actor_id, type, post_id)
  SELECT p.user_id, NEW.user_id, 'comment', p.id
  FROM public.posts p
  JOIN public.profiles r ON r.id = p.user_id
  WHERE p.id = NEW.post_id AND p.user_id <> NEW.user_id AND r.notify_comments;
  RETURN NEW;
END;
$function$;
