/*
# Stories: 24-hour photo and video stories

1. New tables
- `stories`: one row per published story.
  - `id` (uuid, primary key)
  - `user_id` (uuid, the author; defaults to the signed-in user; references profiles)
  - `media_url` (text, public link to the uploaded photo or video, up to 500 characters)
  - `media_type` (text, either 'image' or 'video')
  - `caption` (text, optional, up to 200 characters)
  - `created_at` (timestamptz, when the story was published)
  - `expires_at` (timestamptz, defaults to 24 hours after publishing)

2. New storage bucket
- `stories`: public read, up to 50 MB per file, JPEG, PNG, WebP, GIF, MP4, WebM or QuickTime only.

3. Security
- Row level security is enabled on `stories`.
- Signed-in users can read stories that have not expired yet.
- Signed-in users can publish, and delete only their own stories. Stories cannot be edited.
- The `anon` role has no access to the table.
- Uploaded files are stored in a folder named after the uploader's user ID. Only that user can add or delete files there.

4. Important notes
- Expired stories stay in the table but are never returned to the app. They can be cleaned up later without affecting current stories.
*/

CREATE TABLE IF NOT EXISTS stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  media_url text NOT NULL,
  media_type text NOT NULL,
  caption text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '24 hours')
);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'stories_media_type_check') THEN
    ALTER TABLE stories ADD CONSTRAINT stories_media_type_check CHECK (media_type IN ('image', 'video'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'stories_media_url_length') THEN
    ALTER TABLE stories ADD CONSTRAINT stories_media_url_length CHECK (char_length(media_url) <= 500);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'stories_caption_length') THEN
    ALTER TABLE stories ADD CONSTRAINT stories_caption_length CHECK (char_length(caption) <= 200);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS stories_user_id_idx ON stories (user_id);
CREATE INDEX IF NOT EXISTS stories_expires_at_idx ON stories (expires_at);

ALTER TABLE stories ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON stories FROM anon;
GRANT SELECT, INSERT, DELETE ON stories TO authenticated;

DROP POLICY IF EXISTS "stories_select_active_signed_in" ON stories;
CREATE POLICY "stories_select_active_signed_in" ON stories FOR SELECT
  TO authenticated
  USING (expires_at > now());

DROP POLICY IF EXISTS "stories_insert_own" ON stories;
CREATE POLICY "stories_insert_own" ON stories FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND expires_at > now());

DROP POLICY IF EXISTS "stories_delete_own" ON stories;
CREATE POLICY "stories_delete_own" ON stories FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'stories',
  'stories',
  true,
  52428800,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "stories_files_select_signed_in" ON storage.objects;
CREATE POLICY "stories_files_select_signed_in" ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'stories');

DROP POLICY IF EXISTS "stories_files_insert_own_folder" ON storage.objects;
CREATE POLICY "stories_files_insert_own_folder" ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'stories' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "stories_files_delete_own_folder" ON storage.objects;
CREATE POLICY "stories_files_delete_own_folder" ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'stories' AND (storage.foldername(name))[1] = auth.uid()::text);
