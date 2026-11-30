-- 0. 내부 함수 실행 권한 회수 (2026-11-30 Supabase에 적용함)
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;

-- 1. 주요 테이블 RLS 활성화
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.board_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comment_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_inquiries ENABLE ROW LEVEL SECURITY;

-- 2. anon / authenticated 직접 테이블 접근 기본 차단
REVOKE ALL ON TABLE public.users FROM anon, authenticated;
REVOKE ALL ON TABLE public.market_inquiries FROM anon, authenticated;
REVOKE ALL ON TABLE public.post_votes FROM anon, authenticated;
REVOKE ALL ON TABLE public.comment_votes FROM anon, authenticated;

-- 2-1. 공개 테이블도 쓰기 권한은 회수 (모든 쓰기는 서버 Prisma 경로로만. RLS와 이중 방어)
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.board_posts FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.comments FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.market_listings FROM anon, authenticated;

-- 3. 공개 조회용 매물/게시글/댓글은 읽기만 허용
GRANT SELECT ON TABLE public.market_listings TO anon, authenticated;
GRANT SELECT ON TABLE public.board_posts TO anon, authenticated;
GRANT SELECT ON TABLE public.comments TO anon, authenticated;

DROP POLICY IF EXISTS "market_listings_public_read" ON public.market_listings;
CREATE POLICY "market_listings_public_read"
  ON public.market_listings
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "board_posts_public_read" ON public.board_posts;
CREATE POLICY "board_posts_public_read"
  ON public.board_posts
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "comments_public_read" ON public.comments;
CREATE POLICY "comments_public_read"
  ON public.comments
  FOR SELECT
  TO anon, authenticated
  USING (true);
