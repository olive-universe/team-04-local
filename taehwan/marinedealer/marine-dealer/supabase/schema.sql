-- =====================================================================
-- 마린딜러 S2 · 데이터베이스 첫 판 (2026-11-25)
-- 사용법: Supabase 대시보드 → 왼쪽 SQL Editor → New query → 이 파일 전체를 붙여 넣고 Run
-- 한 번만 실행한다. 다시 실행하면 "already exists" 오류가 난다 (그땐 알려 주기).
--
-- 원칙
--  · 새 매물은 무조건 '검수 대기(pending)'로 들어간다. 화면이 보낸 점수가 70 이상이면 '노출 중단(blocked)'.
--  · '공개(approved)'로 바꾸는 건 관리자만 (지금은 대시보드 Table Editor에서 직접. 관리자 화면은 나중에).
--  · 남에게 보이는 건 공개 매물뿐. 등록 명의·본인인증 이름은 본인만 보는 표에 따로 둔다.
--  · 한계 (사실대로): AI 사전 점검 점수는 아직 화면(브라우저)에서 계산해 보낸다. 서버에서 다시 계산하는 건 나중 단계.
-- =====================================================================

-- 1) 매물 (공개용 정보)
create table public.listings (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  boat_type     text not null check (boat_type in ('sail','motor','power','fish','pwc')),
  name          text not null check (char_length(name) between 1 and 20),
  length_ft     numeric not null check (length_ft between 8 and 150),
  year          int  not null check (year between 1970 and 2100),
  port          text not null check (port in ('thebay','wangsan','jeongok')),
  price_man     bigint not null check (price_man between 100 and 9999999),   -- 희망가 (만 원)
  d1 text not null default 'unk' check (d1 in ('no','yes','unk')),            -- 판매자 고지 확약 4항
  d2 text not null default 'unk' check (d2 in ('no','yes','unk')),
  d3 text not null default 'unk' check (d3 in ('no','yes','unk')),
  d4 text not null default 'unk' check (d4 in ('no','yes','unk')),
  photo_paths   text[] not null default '{}' check (cardinality(photo_paths) between 0 and 6),
  photo_hashes  text[] not null default '{}',                                  -- 사진 지문 (dHash 16자리)
  risk_client   int  not null default 0 check (risk_client between 0 and 100), -- 화면이 계산한 점수
  signals       jsonb not null default '[]',                                   -- 점수 근거 목록
  status        text not null default 'pending' check (status in ('pending','approved','blocked')),
  created_at    timestamptz not null default now()
);
create index listings_status_idx on public.listings (status, created_at desc);
create index listings_owner_idx  on public.listings (owner_id);

-- 2) 매물 개인정보 (본인만)
create table public.listing_private (
  listing_id  uuid primary key references public.listings(id) on delete cascade,
  owner_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  reg_owner   text not null check (char_length(reg_owner) between 1 and 30),  -- 선박 등록 명의
  id_name     text not null check (char_length(id_name) between 1 and 30)     -- 본인인증 이름
);

-- 3) 입찰
create table public.bids (
  id          uuid primary key default gen_random_uuid(),
  listing_id  uuid not null references public.listings(id) on delete cascade,
  bidder_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  amount_man  bigint not null check (amount_man between 100 and 9999999),
  created_at  timestamptz not null default now()
);
create index bids_listing_idx on public.bids (listing_id, amount_man desc);

-- 4) 새 매물: 주인은 로그인한 본인, 상태는 서버가 정한다
create or replace function public.listings_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.owner_id := auth.uid();
  new.status   := case when new.risk_client >= 70 then 'blocked' else 'pending' end;
  new.created_at := now();
  return new;
end $$;
create trigger listings_before_insert before insert on public.listings
  for each row execute function public.listings_before_insert();

-- 5) 권한: 표를 자동으로 열지 않게 만들었으므로 필요한 것만 직접 연다
grant usage on schema public to anon, authenticated;
grant select on public.listings to anon, authenticated;
grant insert (boat_type, name, length_ft, year, port, price_man, d1, d2, d3, d4,
              photo_paths, photo_hashes, risk_client, signals) on public.listings to authenticated;
grant delete on public.listings to authenticated;
grant select, insert (listing_id, reg_owner, id_name), delete on public.listing_private to authenticated;
grant select, insert (listing_id, amount_man) on public.bids to authenticated;

-- 6) 잠금장치 (RLS)
alter table public.listings        enable row level security;
alter table public.listing_private enable row level security;
alter table public.bids            enable row level security;

-- 매물: 공개 매물은 누구나, 내 매물은 상태와 관계없이 나만
create policy "공개 매물 또는 내 매물 보기" on public.listings for select
  using (status = 'approved' or owner_id = auth.uid());
create policy "로그인한 사람만 등록" on public.listings for insert to authenticated
  with check (true);  -- 주인·상태는 4)의 트리거가 덮어쓴다
create policy "내 매물만 삭제" on public.listings for delete to authenticated
  using (owner_id = auth.uid());

-- 개인정보: 본인만, 내 매물에만
create policy "내 개인정보만 보기" on public.listing_private for select to authenticated
  using (owner_id = auth.uid());
create policy "내 매물에만 개인정보 등록" on public.listing_private for insert to authenticated
  with check (owner_id = auth.uid()
              and exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = auth.uid()));
create policy "내 개인정보만 삭제" on public.listing_private for delete to authenticated
  using (owner_id = auth.uid());

-- 입찰: 공개 매물에만, 내 매물에는 못 함 / 보기는 입찰자 본인과 판매자만
create policy "공개된 남의 매물에만 입찰" on public.bids for insert to authenticated
  with check (bidder_id = auth.uid()
              and exists (select 1 from public.listings l
                          where l.id = listing_id and l.status = 'approved' and l.owner_id <> auth.uid()));
create policy "입찰자·판매자만 입찰 보기" on public.bids for select to authenticated
  using (bidder_id = auth.uid()
         or exists (select 1 from public.listings l where l.id = listing_id and l.owner_id = auth.uid()));

-- 7) 사진 보관함: 공개 읽기(주소를 아는 경우), 올리기·지우기는 내 폴더(내 사용자 번호)에만
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-photos', 'listing-photos', true, 10485760, array['image/jpeg','image/png','image/webp']);

create policy "내 폴더에만 사진 올리기" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "내 폴더 사진만 지우기" on storage.objects for delete to authenticated
  using (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = auth.uid()::text);
