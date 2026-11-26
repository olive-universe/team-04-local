-- =====================================================================
-- 마린딜러 S2 · 다섯 번째 판 (2026-11-25): 검수원 41항목 입력·저장
-- 사용법: Supabase 대시보드 → SQL Editor → New query → 이 파일 전체를 붙여 넣고 Run
--          (schema.sql → 002 → 003 → 004 실행 후 적용. 여러 번 실행해도 안전.)
--
-- 더하는 것
--  · admin_save_inspection(p_listing, p_report, p_note):
--    관리자(검수원)가 41항목 등급(A~D·N)·메모·예상 수리비를 JSON으로 저장하면
--    verifications.report에 기록하고 docs / site / engine_hull 배지 상태를 자동 계산하며
--    admin_actions 감사 로그에 남긴다.
--  · admin_get_inspection(p_listing): 저장된 41항목 report를 불러온다.
-- =====================================================================

create or replace function public.admin_get_inspection(p_listing uuid)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.is_admin() then raise exception '관리자만 볼 수 있어요' using errcode = '42501'; end if;
  select report into r from public.verifications where listing_id = p_listing and kind = 'site';
  return coalesce(r, '{}'::jsonb);
end $$;

create or replace function public.admin_save_inspection(p_listing uuid, p_report jsonb, p_note text default '')
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  nm text;
  st_docs text := 'passed';
  st_eng  text := 'passed';
  st_site text := 'passed';
  k text; v jsonb; g text;
begin
  if not public.is_admin() then raise exception '관리자만 저장할 수 있어요' using errcode = '42501'; end if;
  if jsonb_typeof(p_report) <> 'object' then raise exception '검수 보고서 형식이 틀려요' using errcode = '22023'; end if;

  select name into nm from public.listings where id = p_listing;
  if not found then raise exception '매물이 없어요' using errcode = 'P0002'; end if;

  -- 항목 코드 접두사별 배지 상태 계산 (D: failed, N: pending, 그 외: passed)
  for k, v in select * from jsonb_each(p_report) loop
    g := upper(coalesce(v->>'g', 'A'));
    if g not in ('A','B','C','D','N') then
      raise exception '잘못된 등급 값: %', g using errcode = '22023';
    end if;
    if k like 'D-%' then
      if g = 'D' then st_docs := 'failed';
      elsif g = 'N' and st_docs <> 'failed' then st_docs := 'pending'; end if;
    elsif k like 'E-%' then
      if g = 'D' then st_eng := 'failed';
      elsif g = 'N' and st_eng <> 'failed' then st_eng := 'pending'; end if;
    else
      if g = 'D' then st_site := 'failed';
      elsif g = 'N' and st_site <> 'failed' then st_site := 'pending'; end if;
    end if;
  end loop;

  insert into public.verifications (listing_id, kind, status, checked_by, checked_at, note, report)
  values
    (p_listing, 'docs',        st_docs, auth.uid(), now(), left(coalesce(p_note,''),300), '{}'::jsonb),
    (p_listing, 'engine_hull', st_eng,  auth.uid(), now(), left(coalesce(p_note,''),300), '{}'::jsonb),
    (p_listing, 'site',        st_site, auth.uid(), now(), left(coalesce(p_note,''),300), p_report)
  on conflict (listing_id, kind) do update
    set status     = excluded.status,
        checked_by = excluded.checked_by,
        checked_at = excluded.checked_at,
        note       = excluded.note,
        report     = case when verifications.kind = 'site' then excluded.report else verifications.report end;

  insert into public.admin_actions (listing_id, listing_ref, listing_name, admin_id, from_status, to_status, note)
  values (p_listing, p_listing, coalesce(nm,''), auth.uid(), 'inspect:update',
          format('docs:%s,eng:%s,site:%s', st_docs, st_eng, st_site), left(coalesce(p_note,''),200));

  return jsonb_build_object('docs', st_docs, 'engine_hull', st_eng, 'site', st_site);
end $$;

revoke all on function public.admin_get_inspection(uuid), public.admin_save_inspection(uuid, jsonb, text) from public, anon;
grant execute on function public.admin_get_inspection(uuid), public.admin_save_inspection(uuid, jsonb, text) to authenticated;
