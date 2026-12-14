-- Supabase 보안 Advisor 대응

-- 트리거 함수 search_path 고정
alter function public.protect_profile_fields()    set search_path = public;
alter function public.protect_moderation_fields() set search_path = public;

-- 트리거 전용 함수는 RPC로 호출할 수 없게 (트리거 실행에는 영향 없음)
revoke execute on function public.handle_new_user()      from public, anon, authenticated;
revoke execute on function public.check_event_capacity() from public, anon, authenticated;

-- 권한 헬퍼는 로그인 사용자의 RLS 평가에만 필요
revoke execute on function public.is_admin()         from public, anon;
revoke execute on function public.is_active_member() from public, anon;
grant  execute on function public.is_admin()         to authenticated;
grant  execute on function public.is_active_member() to authenticated;
