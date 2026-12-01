-- =====================================================================
-- 마린딜러 S2 · 네 번째 판 (2026-11-25): 감사 기록 보존 + 사진 지문 무결성 보강
-- 사용법: Supabase 대시보드 → SQL Editor → New query → 이 파일 전체를 붙여 넣고 Run
--          (schema.sql → 002-admin-server-score.sql 실행 후 적용. 여러 번 실행해도 안전.)
--
-- 바뀌는 것
--  1) admin_actions 감사 기록 보존:
--     - 매물(listings)이 삭제되어도 관리자 조치 기록이 지워지지 않도록 on delete set null로 변경
--     - 삭제된 매물도 추적할 수 있게 listing_ref(원본 uuid)와 listing_name(당시 매물명)을 함께 저장
--     - 관리자용 조회 함수 admin_action_log(p_limit) 추가
--  2) 사진 지문(dHash) 무결성 검증 보강:
--     - listings에 hash_verified(서버 검증 여부) 칸 추가
--     - recompute_risk()에서 photo_paths 개수보다 유효한 16자리 hex 지문이 적으면 +20 감점 신호 추가
--       (클라이언트가 빈 배열이나 가짜 문자열을 보내 중복 탐지를 우회하는 것을 방지)
--     - Edge Function(service_role) 전용 server_set_photo_hashes() 함수 추가
-- =====================================================================

-- 1) admin_actions 감사 기록 보존
alter table public.admin_actions add column if not exists listing_ref  uuid;
alter table public.admin_actions add column if not exists listing_name text not null default '';

-- 기존 기록에 listing_ref / listing_name 채우기
update public.admin_actions a
   set listing_ref  = coalesce(a.listing_ref, a.listing_id),
       listing_name = case when a.listing_name = '' then coalesce(l.name, '') else a.listing_name end
  from public.listings l
 where a.listing_id = l.id
   and (a.listing_ref is null or a.listing_name = '');

-- listing_id nullable + on delete set null 로 외래키 교체
alter table public.admin_actions alter column listing_id drop not null;
alter table public.admin_actions drop constraint if exists admin_actions_listing_id_fkey;
alter table public.admin_actions
  add constraint admin_actions_listing_id_fkey
  foreign key (listing_id) references public.listings(id) on delete set null;

-- admin_set_status가 listing_ref와 listing_name을 함께 남기도록 갱신
create or replace function public.admin_set_status(p_id uuid, p_status text, p_note text default '')
returns text
language plpgsql security definer set search_path = public as $$
declare old text; nm text;
begin
  if not public.is_admin() then raise exception '관리자만 바꿀 수 있어요' using errcode = '42501'; end if;
  if p_status not in ('pending','approved','blocked') then raise exception '상태 값이 틀려요' using errcode = '22023'; end if;
  select status, name into old, nm from public.listings where id = p_id for update;
  if not found then raise exception '매물이 없어요' using errcode = 'P0002'; end if;
  update public.listings set status = p_status where id = p_id;
  insert into public.admin_actions (listing_id, listing_ref, listing_name, admin_id, from_status, to_status, note)
       values (p_id, p_id, coalesce(nm,''), auth.uid(), old, p_status, left(coalesce(p_note,''),200));
  return p_status;
end $$;

-- 관리자 감사 기록 조회 함수 (삭제된 매물 기록 포함)
create or replace function public.admin_action_log(p_limit int default 100)
returns table (id bigint, listing_id uuid, listing_ref uuid, listing_name text,
               admin_id uuid, from_status text, to_status text, note text, at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '관리자만 볼 수 있어요' using errcode = '42501'; end if;
  return query
    select a.id, a.listing_id, a.listing_ref, a.listing_name,
           a.admin_id, a.from_status, a.to_status, a.note, a.at
      from public.admin_actions a
     order by a.at desc, a.id desc
     limit greatest(1, least(coalesce(p_limit, 100), 500));
end $$;

revoke all on function public.admin_action_log(int) from public, anon;
grant execute on function public.admin_action_log(int) to authenticated;

-- 2) 사진 지문 무결성 보강 + 서버 검증 상태
alter table public.listings add column if not exists hash_verified boolean not null default false;

create or replace function public.recompute_risk(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  l public.listings; p public.listing_private;
  sig jsonb := '[]'; total int := 0; unk int; miss int; med numeric; ratio numeric;
  best_d int; best_label text; d int; h text; k record; valid_hash_cnt int;
begin
  select * into l from public.listings where id = p_id; if not found then return; end if;
  select * into p from public.listing_private where listing_id = p_id;

  if not exists (select 1 from public.listings o where o.owner_id = l.owner_id and o.created_at < l.created_at) then
    sig := sig || jsonb_build_object('p',10,'ko','가입 계정의 첫 등록','en','First listing from this account'); end if;

  -- 시세: 같은 선종 · 길이 ±25% 공개 매물의 피트당 가격 가운데 값 (없으면 건너뜀)
  select percentile_cont(0.5) within group (order by (o.price_man / o.length_ft)::float8) into med
    from public.listings o where o.status = 'approved' and o.id <> l.id and o.boat_type = l.boat_type
     and abs(o.length_ft - l.length_ft) / l.length_ft <= 0.25;
  if med is not null and med > 0 then
    ratio := l.price_man / (med * l.length_ft);
    if ratio < 0.7 then
      sig := sig || jsonb_build_object('p',25,'ko',format('비슷한 공개 매물 시세보다 %s%% 낮음', round((1-ratio)*100)),
                                        'en',format('Priced %s%% below similar published listings', round((1-ratio)*100)));
    end if;
  end if;

  if p.listing_id is not null and lower(regexp_replace(p.reg_owner,'\s','','g')) <> lower(regexp_replace(p.id_name,'\s','','g')) then
    sig := sig || jsonb_build_object('p',30,'ko','선박 등록 명의 ≠ 본인인증 이름','en','Registered owner ≠ verified ID name'); end if;

  unk := (l.d1='unk')::int + (l.d2='unk')::int + (l.d3='unk')::int + (l.d4='unk')::int;
  if unk > 0 then sig := sig || jsonb_build_object('p',5*unk,'ko',format('고지 항목 ''모름'' %s개',unk),'en',format('%s disclosure item(s) answered "unknown"',unk)); end if;

  if cardinality(l.photo_paths) < 3 then sig := sig || jsonb_build_object('p',5,'ko','사진 3장 미만','en','Fewer than 3 photos'); end if;

  if l.shots is not null then
    miss := (select count(*) from unnest(array['full','hull','deck','eng','nav','cabin','doc']) s where not (s = any(l.shots)));
    if miss > 0 then sig := sig || jsonb_build_object('p',2*miss,'ko',format('필수 사진 %s개 빠짐',miss),'en',format('%s required photo(s) missing',miss)); end if;
  end if;

  -- 사진 지문 개수·형식 무결성 검사 (지문 누락으로 중복 탐지를 우회하는 것 방지)
  select count(*) into valid_hash_cnt
    from unnest(l.photo_hashes) x(h)
   where x.h ~ '^[0-9a-f]{16}$';
  if cardinality(l.photo_paths) > 0 and valid_hash_cnt < cardinality(l.photo_paths) then
    sig := sig || jsonb_build_object('p',20,'ko','사진 지문 누락·형식 오류','en','Photo hash missing or invalid');
  end if;

  -- 사진 지문: 시연 매물 + 다른 서버 매물과 비교
  foreach h in array l.photo_hashes loop
    continue when h !~ '^[0-9a-f]{16}$';
    for k in select kp.h as kh, kp.label from public.known_photos kp
             union all
             select x.h, o.name from public.listings o, unnest(o.photo_hashes) as x(h)
              where o.id <> l.id and x.h ~ '^[0-9a-f]{16}$' loop
      d := public.md_hamming(h, k.kh);
      if best_d is null or d < best_d then best_d := d; best_label := k.label; end if;
    end loop;
  end loop;
  if best_d is not null and best_d <= 10 then
    sig := sig || jsonb_build_object('p',40,'ko',format('다른 매물 사진과 %s%% 일치 (「%s」)', round((64-best_d)/64.0*100), best_label),
                                      'en',format('Photo %s%% identical to another listing ("%s")', round((64-best_d)/64.0*100), best_label));
  end if;

  select coalesce(sum((e->>'p')::int),0) into total from jsonb_array_elements(sig) e;
  total := least(100, total);
  update public.listings set risk_server = total, signals_server = sig,
         status = case when status = 'approved' then status
                       when total >= 70 then 'blocked' else 'pending' end
   where id = p_id;
end $$;
revoke all on function public.recompute_risk(uuid) from public, anon, authenticated;

-- Edge Function(service_role)이 서버에서 직접 계산한 지문을 반영하는 함수
create or replace function public.server_set_photo_hashes(p_id uuid, p_hashes text[])
returns void
language plpgsql security definer set search_path = public as $$
declare h text;
begin
  foreach h in array coalesce(p_hashes, '{}') loop
    if h !~ '^[0-9a-f]{16}$' then
      raise exception '잘못된 사진 지문 형식입니다' using errcode = '22023';
    end if;
  end loop;
  update public.listings
     set photo_hashes = coalesce(p_hashes, '{}'),
         hash_verified = true
   where id = p_id;
  if not found then raise exception '매물이 없어요' using errcode = 'P0002'; end if;
  perform public.recompute_risk(p_id);
end $$;

revoke all on function public.server_set_photo_hashes(uuid, text[]) from public, anon, authenticated;
grant execute on function public.server_set_photo_hashes(uuid, text[]) to service_role;
