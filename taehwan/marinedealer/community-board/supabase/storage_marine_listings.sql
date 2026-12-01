-- marine-listings 버킷과 Storage 정책 (2026-11-30 Supabase에 적용함: storage_marine_listings_bucket_and_policies)
-- 업로드는 서버 액션이 로그인 사용자 세션으로 하고, 저장 경로는 `${userId}/...` 형태임.
-- 공개 버킷이라 사진 주소(URL)로 누구나 읽을 수 있고, 파일 목록 조회용 공개 정책은 만들지 않음.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('marine-listings', 'marine-listings', true, 5242880, ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO UPDATE
  SET public = true, file_size_limit = 5242880, allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp'];

DROP POLICY IF EXISTS "marine_listings_insert_own_folder" ON storage.objects;
CREATE POLICY "marine_listings_insert_own_folder" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'marine-listings' AND (storage.foldername(name))[1] = (select auth.uid())::text);

DROP POLICY IF EXISTS "marine_listings_select_own_folder" ON storage.objects;
CREATE POLICY "marine_listings_select_own_folder" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'marine-listings' AND (storage.foldername(name))[1] = (select auth.uid())::text);

DROP POLICY IF EXISTS "marine_listings_update_own_folder" ON storage.objects;
CREATE POLICY "marine_listings_update_own_folder" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'marine-listings' AND (storage.foldername(name))[1] = (select auth.uid())::text)
  WITH CHECK (bucket_id = 'marine-listings' AND (storage.foldername(name))[1] = (select auth.uid())::text);

DROP POLICY IF EXISTS "marine_listings_delete_own_folder" ON storage.objects;
CREATE POLICY "marine_listings_delete_own_folder" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'marine-listings' AND (storage.foldername(name))[1] = (select auth.uid())::text);
