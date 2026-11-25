-- =====================================================================
-- 마린딜러 S2 · 두 번째 판 (2026-11-25): 관리자 승인 + 서버에서 점수 다시 계산
-- 사용법: Supabase 대시보드 → SQL Editor → New query → 이 파일 전체를 붙여 넣고 Run
--          (schema.sql을 먼저 실행한 프로젝트에서만. 이 파일은 여러 번 실행해도 된다.)
-- 실행 뒤 한 번: 맨 아래 '관리자 지정' 줄의 이메일을 내 가입 이메일로 바꿔 따로 실행한다.
--
-- 바뀌는 것
--  · 새 매물의 '노출 중단' 여부를 화면이 보낸 점수(risk_client)가 아니라 서버가 계산한 점수(risk_server)로 정한다.
--  · '공개 / 노출 중단 / 검수 대기'로 바꾸는 일은 관리자만, 함수(admin_set_status)로만 한다. 바꿀 때마다 기록이 남는다.
--  · 관리자는 검수할 매물과 등록 명의·본인인증 이름을 함께 본다 (admin_queue). 일반 회원은 여전히 못 본다.
-- 점수 규칙은 화면(index.html assess)과 같게 맞췄다. 가중치는 모두 [설계 가정]이다.
--  +10 이 계정의 첫 매물 · +25 같은 선종 공개 매물 시세보다 30% 넘게 쌈 · +30 등록 명의 ≠ 본인인증 이름
--  +5 × 고지 '모름' 개수 · +5 사진 3장 미만 · +2 × 빠진 필수 사진(화면이 보낸 경우만) · +40 다른 매물 사진과 지문 거리 10 이하
--  서버가 못 하는 것 (사실대로): 사진 지문은 화면이 계산해 보낸 값을 그대로 쓴다 (서버가 사진을 다시 읽지 않음).
--  시세 비교는 서버에 '공개'된 같은 선종 매물이 있을 때만 한다 (화면의 시연 매물은 서버에 없음).
-- =====================================================================

-- 1) 새 칸: 서버 점수·근거, 필수 사진 체크
alter table public.listings add column if not exists risk_server    int;
alter table public.listings add column if not exists signals_server jsonb not null default '[]';
alter table public.listings add column if not exists shots          text[];   -- null = 화면이 안 보냄 (옛 판)
grant insert (shots) on public.listings to authenticated;

-- 2) 시연용 기존 매물 사진 지문 (index.html KNOWN_PHOTOS와 같은 값)
create table if not exists public.known_photos (
  h     text primary key check (h ~ '^[0-9a-f]{16}$'),
  label text not null
);
alter table public.known_photos enable row level security;   -- 정책 없음 = 아무도 직접 못 봄 (함수만 씀)
insert into public.known_photos (h, label) values
  ('295cd0c84c45690c','Jeanneau Sun Odyssey 349'), ('0ed64c1c1c189440','Azimut 55'),
  ('0f0f0f1571614717','Boston Whaler 280 Outrage'), ('010b01011129190f','Beneteau Oceanis 46.1'),
  ('5db1ed8e130b1bcb','Axopar 37'), ('004048b2a6c6c8c8','Princess V40'), ('80808079ce1c60c0','Bavaria SR36')
on conflict (h) do nothing;

-- 3) 관리자 명단과 기록
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table public.admins enable row level security;          -- 정책 없음 = 직접 못 봄

create table if not exists public.admin_actions (
  id          bigint generated always as identity primary key,
  listing_id  uuid not null references public.listings(id) on delete cascade,
  admin_id    uuid not null references auth.users(id),
  from_status text not null,
  to_status   text not null,
  note        text not null default '' check (char_length(note) <= 200),
  at          timestamptz not null default now()
);
alter table public.admin_actions enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- 4) 서버 점수 계산
create or replace function public.md_hamming(a text, b text) returns int
language sql immutable as $$
  select bit_count((('x' || a)::bit(64)) # (('x' || b)::bit(64)))::int;
$$;

create or replace function public.recompute_risk(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  l public.listings; p public.listing_private;
  sig jsonb := '[]'; total int := 0; unk int; miss int; med numeric; ratio numeric;
  best_d int; best_label text; d int; h text; k record;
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
         status = case when status = 'approved' then status          -- 관리자가 공개한 것은 그대로
                       when total >= 70 then 'blocked' else 'pending' end
   where id = p_id;
end $$;
revoke all on function public.recompute_risk(uuid) from public, anon, authenticated;

-- 새 매물은 무조건 '검수 대기'로 들어오고, 바로 서버 점수로 다시 정한다
create or replace function public.listings_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.owner_id := auth.uid(); new.status := 'pending'; new.created_at := now();
  return new;
end $$;

create or replace function public.listings_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin perform public.recompute_risk(new.id); return null; end $$;
drop trigger if exists listings_after_insert on public.listings;
create trigger listings_after_insert after insert on public.listings
  for each row execute function public.listings_after_insert();

-- 개인정보(명의·이름)는 매물 다음에 들어오므로, 들어오면 한 번 더 계산
create or replace function public.private_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin perform public.recompute_risk(new.listing_id); return null; end $$;
drop trigger if exists private_after_insert on public.listing_private;
create trigger private_after_insert after insert on public.listing_private
  for each row execute function public.private_after_insert();

-- 5) 관리자 함수
create or replace function public.admin_queue()
returns table (id uuid, name text, boat_type text, length_ft numeric, year int, port text, price_man bigint,
               photo_paths text[], risk_client int, risk_server int, signals_server jsonb, status text,
               created_at timestamptz, reg_owner text, id_name text, bid_count bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '관리자만 볼 수 있어요' using errcode = '42501'; end if;
  return query
    select l.id, l.name, l.boat_type, l.length_ft, l.year, l.port, l.price_man, l.photo_paths, l.risk_client,
           l.risk_server, l.signals_server, l.status, l.created_at, p.reg_owner, p.id_name,
           (select count(*) from public.bids b where b.listing_id = l.id)
      from public.listings l left join public.listing_private p on p.listing_id = l.id
     order by case l.status when 'pending' then 0 when 'blocked' then 1 else 2 end, l.created_at desc
     limit 200;
end $$;

create or replace function public.admin_set_status(p_id uuid, p_status text, p_note text default '')
returns text
language plpgsql security definer set search_path = public as $$
declare old text;
begin
  if not public.is_admin() then raise exception '관리자만 바꿀 수 있어요' using errcode = '42501'; end if;
  if p_status not in ('pending','approved','blocked') then raise exception '상태 값이 틀려요' using errcode = '22023'; end if;
  select status into old from public.listings where id = p_id for update;
  if not found then raise exception '매물이 없어요' using errcode = 'P0002'; end if;
  update public.listings set status = p_status where id = p_id;
  insert into public.admin_actions (listing_id, admin_id, from_status, to_status, note)
       values (p_id, auth.uid(), old, p_status, left(coalesce(p_note,''),200));
  return p_status;
end $$;

revoke all on function public.is_admin(), public.admin_queue(), public.admin_set_status(uuid,text,text) from public, anon;
grant execute on function public.is_admin(), public.admin_queue(), public.admin_set_status(uuid,text,text) to authenticated;

-- 6) 이미 들어 있는 매물도 서버 점수로 한 번 계산 (공개된 것은 상태 그대로)
select public.recompute_risk(id) from public.listings;

-- =====================================================================
-- 관리자 지정 (한 번만 · 이메일을 바꿔서 이 줄만 따로 실행)
-- insert into public.admins (user_id) select id from auth.users where email = '여기에-내-가입-이메일' on conflict do nothing;
-- =====================================================================
