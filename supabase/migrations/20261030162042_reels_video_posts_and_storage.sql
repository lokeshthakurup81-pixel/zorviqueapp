/*
# Reels: video posts and video storage

1. Summary
- Posts can now carry a short video (a "reel"). The caption stays in the existing post text.
- Adds a public storage bucket for reel videos.

2. Modified tables
- posts: new column video_url (optional link to the video file, up to 500 characters).

3. New storage bucket
- reels: public read, up to 50 MB per file, MP4, WebM or QuickTime only.

4. Security
- Signed-in users can read reel files.
- Users can upload and delete only inside their own folder (the folder is named after their user ID).
- Existing post policies still decide who can create and delete posts.

5. Important notes
- Existing posts are unchanged; video_url is empty for them.
*/

ALTER TABLE posts ADD COLUMN IF NOT EXISTS video_url text;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'posts_video_url_length') THEN
    ALTER TABLE posts ADD CONSTRAINT posts_video_url_length CHECK (video_url IS NULL OR char_length(video_url) <= 500);
  END IF;
END $$;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('reels', 'reels', true, 52428800, ARRAY['video/mp4', 'video/webm', 'video/quicktime'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "reels_select_signed_in" ON storage.objects;
CREATE POLICY "reels_select_signed_in" ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'reels');

DROP POLICY IF EXISTS "reels_insert_own_folder" ON storage.objects;
CREATE POLICY "reels_insert_own_folder" ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'reels' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "reels_delete_own_folder" ON storage.objects;
CREATE POLICY "reels_delete_own_folder" ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'reels' AND (storage.foldername(name))[1] = auth.uid()::text);
