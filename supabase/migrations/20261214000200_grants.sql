-- 테이블 권한 명시 (최근 Supabase 프로젝트는 public 스키마 테이블에 API 권한을 자동 부여하지 않음)
-- 행 단위 접근은 RLS 정책이 제어합니다. 비로그인(anon)에는 아무 권한도 주지 않습니다.

revoke truncate on all tables in schema public from anon, authenticated;

grant select, update                 on public.profiles    to authenticated;
grant select, insert, update, delete on public.posts       to authenticated;
grant select, insert, update, delete on public.comments    to authenticated;
grant select, insert, update         on public.reports     to authenticated;
grant select, insert, update, delete on public.events      to authenticated;
grant select, insert, update, delete on public.event_rsvps to authenticated;
grant select, insert, update, delete on public.dues        to authenticated;
grant usage on all sequences in schema public to authenticated;

-- 서버 측 관리 스크립트용
grant all on all tables    in schema public to service_role;
grant all on all sequences in schema public to service_role;
