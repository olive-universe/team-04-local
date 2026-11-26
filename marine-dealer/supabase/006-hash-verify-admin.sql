-- =====================================================================
-- 마린딜러 S2 · 여섯 번째 판 (2026-11-26): 관리자 화면에 서버 지문 확인 여부 보여주기
-- 사용법: Supabase 대시보드 → SQL Editor → New query → 이 파일 전체를 붙여 넣고 Run
--          (schema.sql → 002 → 003 → 004 → 005 실행 후 적용. 여러 번 실행해도 안전.)
--
-- 배경: 002에서 만든 사진 지문 비교는 화면(브라우저)이 보낸 값을 믿는다. 004에서
-- Edge Function(verify-photo-hashes)이 사진을 서버가 직접 읽어 지문을 다시 계산하고
-- hash_verified를 true로 바꾸는 장치를 만들었지만, 2026-11-26까지 한 번도 배포·호출되지
-- 않았다. 오늘(2026-11-26) 배포하고 아래 두 곳에서 자동으로 부르게 한다:
--   1) index.html: 매물 등록 서버 저장 직후 (saveServer) — 가볍게, 실패해도 등록은 그대로 됨
--   2) index.html: 관리자 검수 창에 "서버 지문 다시 확인" 버튼
-- 이 판은 admin_queue()가 hash_verified도 같이 보여주도록 고친다.
-- =====================================================================

create or replace function public.admin_queue()
returns table (id uuid, name text, boat_type text, length_ft numeric, year int, port text, price_man bigint,
               photo_paths text[], risk_client int, risk_server int, signals_server jsonb, status text,
               created_at timestamptz, reg_owner text, id_name text, bid_count bigint, hash_verified boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '관리자만 볼 수 있어요' using errcode = '42501'; end if;
  return query
    select l.id, l.name, l.boat_type, l.length_ft, l.year, l.port, l.price_man, l.photo_paths, l.risk_client,
           l.risk_server, l.signals_server, l.status, l.created_at, p.reg_owner, p.id_name,
           (select count(*) from public.bids b where b.listing_id = l.id), l.hash_verified
      from public.listings l left join public.listing_private p on p.listing_id = l.id
     order by case l.status when 'pending' then 0 when 'blocked' then 1 else 2 end, l.created_at desc
     limit 200;
end $$;
