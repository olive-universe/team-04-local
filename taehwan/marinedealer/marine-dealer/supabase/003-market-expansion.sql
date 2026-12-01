-- =====================================================================
-- 마린딜러 S2 · 세 번째 판 (2026-11-25): 시장 넓히기 (1단계 화면 개편에 맞춘 DB)
-- 사용법: Supabase 대시보드 → SQL Editor → New query → 이 파일 전체를 붙여 넣고 Run
--          (schema.sql → 002-admin-server-score.sql 을 먼저 실행한 프로젝트에서만. 이 파일은 여러 번 실행해도 된다.)
-- 상태: [초안] 아직 실행해 보지 않았다. 실행 전 사람이 한 번 읽고, 실행 뒤 오류가 나면 그 문장을 알려 준다.
--
-- 더하는 것 (기존 표·함수는 지우거나 덮어쓰지 않는다. 002의 listings_before_insert·recompute_risk도 그대로)
--  1) listings 에 칸 추가: 선종 구분·톤수·지역·마력·추진 방식·제조사·거래 단계  + 계류지 3곳 제한 풀기
--  2) verifications : 신뢰 배지 3단계 (서류·원부 / 현장 실사 / 엔진·선체). 바꾸는 건 관리자 함수로만, 기록이 남는다
--  3) equipment_listings : 설비·기자재 매물 (값은 '원' 단위. 선박은 기존대로 '만 원')
--  4) buy_requests : 맞춤 매물 의뢰 (역경매 게시판)
--  5) offers : 의뢰에 대한 매물 제안
--  6) listing_seller_mask() : 판매자 이름 가림 표기 ("김*** (부산)") — 이름 원문은 여전히 본인·관리자만
--
-- 원칙 (schema.sql·002와 같음)
--  · 새로 들어오는 것은 무조건 '검수 대기(pending)'. '공개(approved)'는 관리자만.
--  · 남에게 보이는 건 공개된 것만. 주인·상태·단계 같은 칸은 화면이 보내도 서버가 덮어쓴다.
--  · 어선·낚시어선(vessel_class 'fishing','charter')은 칸만 만들고 서버에서 등록을 막는다.
--    어선 중개에는 어선중개업 등록(교육·보증보험·사무소)이 필요할 수 있다 [확인 필요: 어선법]
--    근거: research/2026-11-25-어선거래시스템-벤치마킹.md
--  · 비율·한도·글자 수는 모두 [설계 가정]이다.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) listings 칸 추가
-- ---------------------------------------------------------------------
alter table public.listings add column if not exists vessel_class     text not null default 'leisure';
alter table public.listings add column if not exists tonnage          numeric;          -- 총톤수 (어선 톤수 구간용, 레저는 비워도 됨)
alter table public.listings add column if not exists fishing_licenses text[] not null default '{}';  -- 어업허가 종류 (어선용, 지금은 안 씀)
alter table public.listings add column if not exists region_sido      text;             -- 계류 시·도 (가림 표기 "(부산)"에 씀)
alter table public.listings add column if not exists hp               int;              -- 엔진 마력 (판매자 입력 · 검수 때 확인)
alter table public.listings add column if not exists propulsion       text;             -- 추진 방식
alter table public.listings add column if not exists maker            text;             -- 제조사
alter table public.listings add column if not exists deal_stage       text not null default 'inspecting';

do $$ begin
  alter table public.listings add constraint listings_vessel_class_chk check (vessel_class in ('leisure','fishing','charter'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.listings add constraint listings_tonnage_chk check (tonnage is null or tonnage between 0.1 and 500);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.listings add constraint listings_region_chk check (region_sido is null or region_sido in
    ('seoul','busan','daegu','incheon','gwangju','daejeon','ulsan','sejong','gyeonggi','gangwon',
     'chungbuk','chungnam','jeonbuk','jeonnam','gyeongbuk','gyeongnam','jeju'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.listings add constraint listings_hp_chk check (hp is null or hp between 1 and 5000);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.listings add constraint listings_propulsion_chk check (propulsion is null or propulsion in ('outboard','inboard','sterndrive','saildrive','jet'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.listings add constraint listings_maker_chk check (maker is null or char_length(maker) between 1 and 40);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.listings add constraint listings_stage_chk check (deal_stage in ('inspecting','listed','bidding','escrow','done','closed'));
exception when duplicate_object then null; end $$;

-- 계류지: schema.sql은 3곳(thebay·wangsan·jeongok)만 허용했다. 지역을 넓히려고 제한을 푼다 (글자 수만 본다).
alter table public.listings drop constraint if exists listings_port_check;
do $$ begin
  alter table public.listings add constraint listings_port_len_chk check (char_length(port) between 1 and 40);
exception when duplicate_object then null; end $$;

-- 이미 공개된 매물은 '판매 중'으로 맞춘다 (여러 번 실행해도 같은 결과)
update public.listings set deal_stage = 'listed' where status = 'approved' and deal_stage = 'inspecting';

-- 화면이 보낼 수 있는 칸 (deal_stage는 서버만)
grant insert (vessel_class, tonnage, region_sido, hp, propulsion, maker) on public.listings to authenticated;

-- 서버가 정하는 것: 어선 막기 · 거래 단계는 '검수 중'으로 시작 · 시·도는 계류지에서 채움
create or replace function public.listings_market_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.vessel_class <> 'leisure' then
    raise exception '어선·낚시어선 등록은 아직 열지 않았어요' using errcode = '42501';
  end if;
  new.deal_stage := 'inspecting';
  new.fishing_licenses := '{}';
  if new.region_sido is null then
    new.region_sido := case new.port when 'thebay' then 'busan' when 'wangsan' then 'incheon' when 'jeongok' then 'gyeonggi' end;
  end if;
  return new;
end $$;
drop trigger if exists listings_market_guard on public.listings;
create trigger listings_market_guard before insert on public.listings
  for each row execute function public.listings_market_guard();

-- ---------------------------------------------------------------------
-- 2) 신뢰 배지 3단계 (마린딜러 자체 확인. 나라가 인증한 것이 아니다)
-- ---------------------------------------------------------------------
create table if not exists public.verifications (
  listing_id  uuid not null references public.listings(id) on delete cascade,
  kind        text not null check (kind in ('docs','site','engine_hull')),   -- 서류·원부 / 현장 실사 / 엔진·선체 점검
  status      text not null default 'pending' check (status in ('pending','passed','failed','na')),
  checked_by  uuid references auth.users(id),
  checked_at  timestamptz,
  note        text not null default '' check (char_length(note) <= 300),
  report      jsonb not null default '{}',                                   -- 41항목 결과 (operations-standard.md 1절)
  primary key (listing_id, kind)
);
alter table public.verifications enable row level security;
grant select on public.verifications to anon, authenticated;

drop policy if exists "공개 매물·내 매물의 배지 보기" on public.verifications;
create policy "공개 매물·내 매물의 배지 보기" on public.verifications for select
  using (exists (select 1 from public.listings l where l.id = listing_id
                  and (l.status = 'approved' or l.owner_id = auth.uid())) or public.is_admin());
-- 쓰기 정책 없음 = 아무도 직접 못 씀. 아래 트리거·관리자 함수만 쓴다.

create or replace function public.listings_make_badges() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.verifications (listing_id, kind)
  values (new.id,'docs'), (new.id,'site'), (new.id,'engine_hull') on conflict do nothing;
  return null;
end $$;
drop trigger if exists listings_make_badges on public.listings;
create trigger listings_make_badges after insert on public.listings
  for each row execute function public.listings_make_badges();

-- 이미 있는 매물에도 배지 칸 3개를 만들어 둔다
insert into public.verifications (listing_id, kind)
select l.id, k.kind from public.listings l cross join (values ('docs'),('site'),('engine_hull')) as k(kind)
on conflict do nothing;

-- 배지 바꾸기 (지금은 관리자가 검수원 역할을 대신한다. 검수원 계정은 나중에)
create or replace function public.admin_set_badge(p_listing uuid, p_kind text, p_status text, p_note text default '')
returns text
language plpgsql security definer set search_path = public as $$
declare old text;
begin
  if not public.is_admin() then raise exception '관리자만 바꿀 수 있어요' using errcode = '42501'; end if;
  if p_status not in ('pending','passed','failed','na') then raise exception '상태 값이 틀려요' using errcode = '22023'; end if;
  select status into old from public.verifications where listing_id = p_listing and kind = p_kind for update;
  if not found then raise exception '배지가 없어요' using errcode = 'P0002'; end if;
  update public.verifications set status = p_status, checked_by = auth.uid(), checked_at = now(), note = left(coalesce(p_note,''),300)
   where listing_id = p_listing and kind = p_kind;
  insert into public.admin_actions (listing_id, admin_id, from_status, to_status, note)
       values (p_listing, auth.uid(), 'badge:'||p_kind||':'||old, 'badge:'||p_kind||':'||p_status, left(coalesce(p_note,''),200));
  return p_status;
end $$;

-- 거래 단계 바꾸기 (관리자만 · 기록 남김)
create or replace function public.admin_set_stage(p_listing uuid, p_stage text, p_note text default '')
returns text
language plpgsql security definer set search_path = public as $$
declare old text;
begin
  if not public.is_admin() then raise exception '관리자만 바꿀 수 있어요' using errcode = '42501'; end if;
  if p_stage not in ('inspecting','listed','bidding','escrow','done','closed') then raise exception '단계 값이 틀려요' using errcode = '22023'; end if;
  select deal_stage into old from public.listings where id = p_listing for update;
  if not found then raise exception '매물이 없어요' using errcode = 'P0002'; end if;
  update public.listings set deal_stage = p_stage where id = p_listing;
  insert into public.admin_actions (listing_id, admin_id, from_status, to_status, note)
       values (p_listing, auth.uid(), 'stage:'||old, 'stage:'||p_stage, left(coalesce(p_note,''),200));
  return p_stage;
end $$;

-- ---------------------------------------------------------------------
-- 3) 설비·기자재 매물
-- ---------------------------------------------------------------------
create table if not exists public.equipment_listings (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category     text not null check (category in ('radio','fishing_gear','deck_mooring','lifesaving','electrical','engine_etc')),
  name         text not null check (char_length(name) between 1 and 40),
  spec         text not null default '' check (char_length(spec) <= 80),
  maker        text not null default '' check (char_length(maker) <= 40),
  condition    text not null default 'used' check (condition in ('new','used')),
  price_won    bigint not null check (price_won between 1000 and 1000000000),     -- 원 단위
  region_sido  text check (region_sido is null or char_length(region_sido) <= 20),
  photo_paths  text[] not null default '{}' check (cardinality(photo_paths) between 0 and 6),
  photo_hashes text[] not null default '{}',
  checked      boolean not null default false,       -- '상태 확인' 배지 (작동 영상·사진 확인, 관리자만)
  status       text not null default 'pending' check (status in ('pending','approved','blocked')),
  created_at   timestamptz not null default now()
);
create index if not exists equipment_status_idx on public.equipment_listings (status, category, created_at desc);
alter table public.equipment_listings enable row level security;
grant select on public.equipment_listings to anon, authenticated;
grant insert (category, name, spec, maker, condition, price_won, region_sido, photo_paths, photo_hashes) on public.equipment_listings to authenticated;
grant delete on public.equipment_listings to authenticated;

create or replace function public.equipment_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.owner_id := auth.uid(); new.status := 'pending'; new.checked := false; new.created_at := now();
  return new;
end $$;
drop trigger if exists equipment_before_insert on public.equipment_listings;
create trigger equipment_before_insert before insert on public.equipment_listings
  for each row execute function public.equipment_before_insert();

drop policy if exists "공개 설비 또는 내 설비 보기" on public.equipment_listings;
create policy "공개 설비 또는 내 설비 보기" on public.equipment_listings for select
  using (status = 'approved' or owner_id = auth.uid() or public.is_admin());
drop policy if exists "로그인한 사람만 설비 등록" on public.equipment_listings;
create policy "로그인한 사람만 설비 등록" on public.equipment_listings for insert to authenticated with check (true);
drop policy if exists "내 설비만 삭제" on public.equipment_listings;
create policy "내 설비만 삭제" on public.equipment_listings for delete to authenticated using (owner_id = auth.uid());

create or replace function public.admin_set_equipment(p_id uuid, p_status text, p_checked boolean default null)
returns text
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception '관리자만 바꿀 수 있어요' using errcode = '42501'; end if;
  if p_status not in ('pending','approved','blocked') then raise exception '상태 값이 틀려요' using errcode = '22023'; end if;
  update public.equipment_listings set status = p_status, checked = coalesce(p_checked, checked) where id = p_id;
  if not found then raise exception '설비가 없어요' using errcode = 'P0002'; end if;
  return p_status;
end $$;

-- 사진: 기존 보관함(listing-photos)을 같이 쓴다. 내 폴더(내 사용자 번호)에만 올리는 규칙은 schema.sql 그대로.

-- ---------------------------------------------------------------------
-- 4) 맞춤 매물 의뢰 (역경매 게시판)
-- ---------------------------------------------------------------------
create table if not exists public.buy_requests (
  id             uuid primary key default gen_random_uuid(),
  requester_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  target         text not null check (target in ('vessel','equipment')),
  vessel_class   text not null default 'leisure' check (vessel_class in ('leisure','fishing','charter')),
  boat_types     text[] not null default '{}',     -- 'sail','motor','power','fish','pwc'
  equip_category text check (equip_category is null or equip_category in ('radio','fishing_gear','deck_mooring','lifesaving','electrical','engine_etc')),
  length_min_ft  numeric check (length_min_ft is null or length_min_ft between 8 and 150),
  length_max_ft  numeric check (length_max_ft is null or length_max_ft between 8 and 150),
  tonnage_min    numeric check (tonnage_min is null or tonnage_min between 0.1 and 500),
  tonnage_max    numeric check (tonnage_max is null or tonnage_max between 0.1 and 500),
  budget_min_man bigint  check (budget_min_man is null or budget_min_man between 1 and 9999999),   -- 만 원
  budget_max_man bigint  check (budget_max_man is null or budget_max_man between 1 and 9999999),
  regions        text[] not null default '{}' check (cardinality(regions) <= 5),
  note           text not null default '' check (char_length(note) <= 300),
  status         text not null default 'open' check (status in ('open','matched','closed')),
  created_at     timestamptz not null default now(),
  check (length_min_ft is null or length_max_ft is null or length_min_ft <= length_max_ft),
  check (budget_min_man is null or budget_max_man is null or budget_min_man <= budget_max_man),
  check (target = 'equipment' or equip_category is null)
);
create index if not exists buy_requests_open_idx on public.buy_requests (status, target, created_at desc);
alter table public.buy_requests enable row level security;
grant select on public.buy_requests to anon, authenticated;
grant insert (target, vessel_class, boat_types, equip_category, length_min_ft, length_max_ft, tonnage_min, tonnage_max,
              budget_min_man, budget_max_man, regions, note) on public.buy_requests to authenticated;
grant update (status) on public.buy_requests to authenticated;
grant delete on public.buy_requests to authenticated;

create or replace function public.buy_requests_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.vessel_class <> 'leisure' then raise exception '어선·낚시어선 의뢰는 아직 열지 않았어요' using errcode = '42501'; end if;
  new.requester_id := auth.uid(); new.status := 'open'; new.created_at := now();
  -- 도배 막기 [설계 가정]: 열린 의뢰는 한 사람당 5개까지
  if (select count(*) from public.buy_requests where requester_id = auth.uid() and status = 'open') >= 5 then
    raise exception '열린 의뢰는 5개까지 올릴 수 있어요' using errcode = '54000';
  end if;
  return new;
end $$;
drop trigger if exists buy_requests_before_insert on public.buy_requests;
create trigger buy_requests_before_insert before insert on public.buy_requests
  for each row execute function public.buy_requests_before_insert();

drop policy if exists "의뢰는 누구나 보기" on public.buy_requests;
create policy "의뢰는 누구나 보기" on public.buy_requests for select using (true);   -- 의뢰자 이름은 없다 (번호만)
drop policy if exists "로그인한 사람만 의뢰" on public.buy_requests;
create policy "로그인한 사람만 의뢰" on public.buy_requests for insert to authenticated with check (true);
drop policy if exists "내 의뢰만 닫기" on public.buy_requests;
create policy "내 의뢰만 닫기" on public.buy_requests for update to authenticated
  using (requester_id = auth.uid()) with check (requester_id = auth.uid() and status = 'closed');
drop policy if exists "내 의뢰만 삭제" on public.buy_requests;
create policy "내 의뢰만 삭제" on public.buy_requests for delete to authenticated using (requester_id = auth.uid());

-- ---------------------------------------------------------------------
-- 5) 의뢰에 대한 매물 제안
-- ---------------------------------------------------------------------
create table if not exists public.offers (
  id           uuid primary key default gen_random_uuid(),
  request_id   uuid not null references public.buy_requests(id) on delete cascade,
  offerer_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  listing_id   uuid references public.listings(id) on delete cascade,
  equipment_id uuid references public.equipment_listings(id) on delete cascade,
  price_man    bigint check (price_man is null or price_man between 1 and 9999999),
  message      text not null default '' check (char_length(message) <= 300),
  status       text not null default 'sent' check (status in ('sent','accepted','declined')),
  created_at   timestamptz not null default now(),
  check (num_nonnulls(listing_id, equipment_id) = 1),     -- 제안은 공개 매물 하나를 꼭 가리킨다
  unique (request_id, listing_id),
  unique (request_id, equipment_id)
);
alter table public.offers enable row level security;
grant select on public.offers to authenticated;
grant insert (request_id, listing_id, equipment_id, price_man, message) on public.offers to authenticated;

create or replace function public.offers_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.offerer_id := auth.uid(); new.status := 'sent'; new.created_at := now();
  return new;
end $$;
drop trigger if exists offers_before_insert on public.offers;
create trigger offers_before_insert before insert on public.offers
  for each row execute function public.offers_before_insert();

drop policy if exists "열린 남의 의뢰에 내 공개 매물로만 제안" on public.offers;
create policy "열린 남의 의뢰에 내 공개 매물로만 제안" on public.offers for insert to authenticated
  with check (
    exists (select 1 from public.buy_requests r where r.id = request_id and r.status = 'open' and r.requester_id <> auth.uid())
    and (listing_id is null or exists (select 1 from public.listings l
          where l.id = listing_id and l.owner_id = auth.uid() and l.status = 'approved'))
    and (equipment_id is null or exists (select 1 from public.equipment_listings e
          where e.id = equipment_id and e.owner_id = auth.uid() and e.status = 'approved')));
drop policy if exists "제안한 사람·의뢰한 사람만 보기" on public.offers;
create policy "제안한 사람·의뢰한 사람만 보기" on public.offers for select to authenticated
  using (offerer_id = auth.uid()
         or exists (select 1 from public.buy_requests r where r.id = request_id and r.requester_id = auth.uid()));

-- 의뢰한 사람이 제안을 고르면: 그 제안 '수락', 같은 의뢰의 나머지 '거절', 의뢰는 '매칭됨'
create or replace function public.accept_offer(p_offer uuid) returns void
language plpgsql security definer set search_path = public as $$
declare rq uuid;
begin
  select o.request_id into rq from public.offers o join public.buy_requests r on r.id = o.request_id
   where o.id = p_offer and r.requester_id = auth.uid() and r.status = 'open' for update;
  if rq is null then raise exception '내 열린 의뢰의 제안만 고를 수 있어요' using errcode = '42501'; end if;
  update public.offers set status = case when id = p_offer then 'accepted' else 'declined' end where request_id = rq;
  update public.buy_requests set status = 'matched' where id = rq;
end $$;
-- 제안 개수는 누구나 볼 수 있게 (내용은 안 보임)
create or replace function public.offer_count(p_request uuid) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.offers where request_id = p_request;
$$;

-- ---------------------------------------------------------------------
-- 6) 판매자 이름 가림 표기: "김*** (부산)"
--    본인인증 이름 원문은 listing_private에 있고 본인·관리자만 본다. 남에게는 첫 글자만.
-- ---------------------------------------------------------------------
create or replace function public.listing_seller_mask(p_id uuid) returns text
language sql stable security definer set search_path = public as $$
  select left(p.id_name, 1) || '***'
    from public.listings l join public.listing_private p on p.listing_id = l.id
   where l.id = p_id and (l.status = 'approved' or l.owner_id = auth.uid() or public.is_admin());
$$;

-- ---------------------------------------------------------------------
-- 7) 함수 실행 권한 (002와 같은 방식)
-- ---------------------------------------------------------------------
revoke all on function public.admin_set_badge(uuid,text,text,text), public.admin_set_stage(uuid,text,text),
                       public.admin_set_equipment(uuid,text,boolean), public.accept_offer(uuid) from public, anon;
grant execute on function public.admin_set_badge(uuid,text,text,text), public.admin_set_stage(uuid,text,text),
                          public.admin_set_equipment(uuid,text,boolean), public.accept_offer(uuid) to authenticated;
-- 새 표의 보기 규칙이 is_admin()을 부른다. 002는 로그인 안 한 사람(anon)에게 이 함수를 막아 두어서,
-- 그대로면 로그인 없이 설비·배지를 볼 때 "permission denied for function is_admin"이 난다 (2026-11-25 실행 뒤 발견).
-- is_admin()은 로그인 안 한 사람에게 항상 false만 돌려주므로 열어도 새는 정보가 없다.
grant execute on function public.is_admin() to anon;
revoke all on function public.offer_count(uuid), public.listing_seller_mask(uuid) from public;
grant execute on function public.offer_count(uuid), public.listing_seller_mask(uuid) to anon, authenticated;

-- =====================================================================
-- 하지 않은 것 (사실대로)
--  · 어선·낚시어선 등록, 어업허가 확인: 칸만 있고 서버가 막는다.
--  · 검수원 계정: 아직 없다. 배지는 관리자가 대신 바꾼다.
--  · 설비 사진 지문 비교·서버 점수: 아직 없다 (선박만 002에서 함).
--  · 제안 메시지에 전화번호를 적어 플랫폼 밖 거래로 끌고 가는 것: 아직 못 막는다 (3절 사기 대응과 연결할 일).
-- =====================================================================
