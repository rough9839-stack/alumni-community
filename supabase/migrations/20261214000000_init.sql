-- =========================================================
-- 대학교 동창회 커뮤니티 - 초기 스키마
-- Supabase SQL Editor에 그대로 붙여넣어 실행하거나
-- `supabase db push`로 적용하세요.
-- =========================================================

-- ---------- ENUM ----------
create type public.member_status as enum ('pending', 'active', 'suspended', 'rejected');
create type public.member_role   as enum ('member', 'admin');
create type public.post_category as enum ('notice', 'free', 'news', 'family');   -- 공지/자유/동문소식/경조사
create type public.report_status as enum ('open', 'resolved', 'dismissed');
create type public.rsvp_status   as enum ('going', 'not_going');

-- ---------- PROFILES ----------
create table public.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  email           text not null,
  name            text not null,
  student_id      text,                 -- 학번
  admission_year  int,                  -- 입학년도
  department      text,                 -- 학과
  phone           text,
  company         text,
  job_title       text,
  region          text,
  bio             text,
  phone_public    boolean not null default false,
  email_public    boolean not null default false,
  role            public.member_role   not null default 'member',
  status          public.member_status not null default 'pending',
  approved_at     timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index profiles_status_idx on public.profiles(status);
create index profiles_year_idx   on public.profiles(admission_year);

-- 권한 헬퍼 (security definer: RLS 재귀 방지)
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and role = 'admin' and status = 'active');
$$;

create or replace function public.is_active_member()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and status = 'active');
$$;

-- 가입 시 프로필 자동 생성
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  yr text := new.raw_user_meta_data->>'admission_year';
begin
  insert into public.profiles (id, email, name, student_id, admission_year, department)
  values (
    new.id,
    new.email,
    coalesce(nullif(trim(new.raw_user_meta_data->>'name'), ''), split_part(new.email, '@', 1)),
    nullif(trim(new.raw_user_meta_data->>'student_id'), ''),
    case when yr ~ '^\d{4}$' then yr::int end,
    nullif(trim(new.raw_user_meta_data->>'department'), '')
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 일반 회원은 역할/상태/학적 정보를 직접 바꿀 수 없음
-- (auth.uid()가 null인 SQL Editor·service role은 허용 → 최초 관리자 지정용)
create or replace function public.protect_profile_fields()
returns trigger language plpgsql as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.role           is distinct from old.role
    or new.status         is distinct from old.status
    or new.email          is distinct from old.email
    or new.approved_at    is distinct from old.approved_at
    or new.student_id     is distinct from old.student_id
    or new.admission_year is distinct from old.admission_year
    or new.department     is distinct from old.department then
      raise exception '이 항목은 관리자만 변경할 수 있습니다.';
    end if;
  end if;
  if new.status = 'active' and old.status is distinct from 'active' and new.approved_at is null then
    new.approved_at := now();
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_protect
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

alter table public.profiles enable row level security;

create policy "본인 또는 관리자 조회" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
create policy "본인 또는 관리자 수정" on public.profiles
  for update using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- 동문 명부 뷰: 승인된 회원만, 비공개 연락처는 가림
-- (뷰 소유자 권한으로 실행되어 profiles RLS를 우회하므로 WHERE 절로 접근을 제한)
create view public.member_directory with (security_barrier = true) as
select p.id, p.name, p.admission_year, p.department, p.company, p.job_title,
       p.region, p.bio, p.role,
       case when p.phone_public then p.phone end as phone,
       case when p.email_public then p.email end as email
from public.profiles p
where p.status = 'active' and public.is_active_member();

revoke all on public.member_directory from anon, public;
grant select on public.member_directory to authenticated;

-- ---------- POSTS ----------
create table public.posts (
  id          bigint generated always as identity primary key,
  author_id   uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  category    public.post_category not null default 'free',
  title       text not null check (char_length(title) between 1 and 200),
  body        text not null check (char_length(body) between 1 and 20000),
  is_pinned   boolean not null default false,
  is_hidden   boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index posts_list_idx on public.posts(category, is_pinned desc, created_at desc);

create table public.comments (
  id          bigint generated always as identity primary key,
  post_id     bigint not null references public.posts(id) on delete cascade,
  author_id   uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body        text not null check (char_length(body) between 1 and 2000),
  is_hidden   boolean not null default false,
  created_at  timestamptz not null default now()
);
create index comments_post_idx on public.comments(post_id, created_at);

-- 고정/숨김 플래그는 관리자만
create or replace function public.protect_moderation_fields()
returns trigger language plpgsql as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.is_hidden := false;
      if tg_table_name = 'posts' then new.is_pinned := false; end if;
    else
      if new.is_hidden is distinct from old.is_hidden then
        raise exception '관리자만 변경할 수 있습니다.';
      end if;
      if tg_table_name = 'posts' then
        if new.is_pinned is distinct from old.is_pinned then
          raise exception '관리자만 변경할 수 있습니다.';
        end if;
      end if;
    end if;
  end if;
  if tg_table_name = 'posts' and tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;
  return new;
end $$;

create trigger posts_protect before insert or update on public.posts
  for each row execute function public.protect_moderation_fields();
create trigger comments_protect before insert or update on public.comments
  for each row execute function public.protect_moderation_fields();

alter table public.posts    enable row level security;
alter table public.comments enable row level security;

create policy "회원 조회" on public.posts for select using (
  public.is_active_member() and (not is_hidden or author_id = auth.uid() or public.is_admin()));
create policy "회원 작성" on public.posts for insert with check (
  public.is_active_member() and author_id = auth.uid()
  and (category <> 'notice' or public.is_admin()));
create policy "작성자·관리자 수정" on public.posts for update
  using (public.is_active_member() and (author_id = auth.uid() or public.is_admin()))
  with check (category <> 'notice' or public.is_admin());
create policy "작성자·관리자 삭제" on public.posts for delete using (
  author_id = auth.uid() or public.is_admin());

create policy "회원 조회" on public.comments for select using (
  public.is_active_member()
  and (not is_hidden or author_id = auth.uid() or public.is_admin())
  and exists (select 1 from public.posts p where p.id = post_id));
create policy "회원 작성" on public.comments for insert with check (
  public.is_active_member() and author_id = auth.uid()
  and exists (select 1 from public.posts p where p.id = post_id));
create policy "관리자 수정" on public.comments for update using (public.is_admin());
create policy "작성자·관리자 삭제" on public.comments for delete using (
  author_id = auth.uid() or public.is_admin());

-- ---------- REPORTS (신고) ----------
create table public.reports (
  id           bigint generated always as identity primary key,
  reporter_id  uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  post_id      bigint references public.posts(id) on delete cascade,
  comment_id   bigint references public.comments(id) on delete cascade,
  reason       text not null check (char_length(reason) between 1 and 500),
  status       public.report_status not null default 'open',
  handled_at   timestamptz,
  created_at   timestamptz not null default now(),
  check ((post_id is not null) <> (comment_id is not null))
);
create index reports_status_idx on public.reports(status, created_at desc);

alter table public.reports enable row level security;
create policy "회원 신고" on public.reports for insert with check (
  public.is_active_member() and reporter_id = auth.uid() and status = 'open');
create policy "관리자 조회" on public.reports for select using (public.is_admin());
create policy "관리자 처리" on public.reports for update using (public.is_admin());

-- ---------- EVENTS (행사) ----------
create table public.events (
  id           bigint generated always as identity primary key,
  title        text not null check (char_length(title) between 1 and 200),
  description  text,
  location     text,
  starts_at    timestamptz not null,
  ends_at      timestamptz,
  capacity     int check (capacity is null or capacity > 0),
  created_by   uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at   timestamptz not null default now()
);
create index events_starts_idx on public.events(starts_at);

create table public.event_rsvps (
  event_id    bigint not null references public.events(id) on delete cascade,
  user_id     uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  status      public.rsvp_status not null default 'going',
  created_at  timestamptz not null default now(),
  primary key (event_id, user_id)
);

-- 정원 초과 방지
create or replace function public.check_event_capacity()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  cap int;
  going int;
begin
  if new.status <> 'going' then return new; end if;
  if tg_op = 'UPDATE' and old.status = 'going' then return new; end if;
  select capacity into cap from public.events where id = new.event_id for update;
  if cap is null then return new; end if;
  select count(*) into going from public.event_rsvps
   where event_id = new.event_id and status = 'going';
  if going >= cap then
    raise exception '정원이 마감되었습니다.';
  end if;
  return new;
end $$;

create trigger rsvp_capacity before insert or update on public.event_rsvps
  for each row execute function public.check_event_capacity();

alter table public.events      enable row level security;
alter table public.event_rsvps enable row level security;

create policy "회원 조회" on public.events for select using (public.is_active_member());
create policy "관리자 관리" on public.events for all using (public.is_admin()) with check (public.is_admin());

create policy "회원 조회" on public.event_rsvps for select using (public.is_active_member());
create policy "본인 신청" on public.event_rsvps for insert with check (
  public.is_active_member() and user_id = auth.uid());
create policy "본인 변경" on public.event_rsvps for update using (user_id = auth.uid())
  with check (user_id = auth.uid());
create policy "본인·관리자 취소" on public.event_rsvps for delete using (
  user_id = auth.uid() or public.is_admin());

-- ---------- DUES (회비) ----------
create table public.dues (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  year        int not null check (year between 1950 and 2200),
  amount      int not null check (amount >= 0),
  paid_at     date not null default current_date,
  memo        text,
  created_at  timestamptz not null default now(),
  unique (user_id, year)
);
create index dues_year_idx on public.dues(year);

alter table public.dues enable row level security;
create policy "본인·관리자 조회" on public.dues for select using (
  user_id = auth.uid() or public.is_admin());
create policy "관리자 관리" on public.dues for all using (public.is_admin()) with check (public.is_admin());

-- ---------- 관리자 대시보드 통계 ----------
create or replace function public.admin_stats()
returns json language plpgsql stable security definer set search_path = public as $$
declare
  result json;
  this_year int := extract(year from (now() at time zone 'Asia/Seoul'))::int;
begin
  if not public.is_admin() then
    raise exception 'forbidden';
  end if;
  select json_build_object(
    'members', coalesce((select json_object_agg(status, c)
                          from (select status, count(*) c from profiles group by status) s), '{}'::json),
    'by_year', coalesce((select json_agg(json_build_object('year', admission_year, 'count', c) order by admission_year)
                          from (select admission_year, count(*) c from profiles
                                where status = 'active' and admission_year is not null
                                group by admission_year) y), '[]'::json),
    'posts_7d',        (select count(*) from posts    where created_at > now() - interval '7 days'),
    'comments_7d',     (select count(*) from comments where created_at > now() - interval '7 days'),
    'new_members_30d', (select count(*) from profiles where created_at > now() - interval '30 days'),
    'open_reports',    (select count(*) from reports  where status = 'open'),
    'upcoming_events', (select count(*) from events   where starts_at > now()),
    'dues_year',       this_year,
    'dues_paid_count', (select count(*) from dues where year = this_year),
    'dues_paid_amount',(select coalesce(sum(amount), 0) from dues where year = this_year)
  ) into result;
  return result;
end $$;

revoke execute on function public.admin_stats() from anon, public;
grant execute on function public.admin_stats() to authenticated;
