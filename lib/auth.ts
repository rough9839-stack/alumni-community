import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import type { Profile } from "./types";

/** 현재 로그인 사용자의 프로필 (요청당 1회 조회) */
export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  return (data as Profile) ?? null;
});

/** 승인된 정회원만 통과 */
export async function requireMember() {
  const me = await getCurrentProfile();
  if (!me) redirect("/login");
  if (me.status !== "active") redirect("/pending");
  return me;
}

/** 관리자만 통과 */
export async function requireAdmin() {
  const me = await requireMember();
  if (me.role !== "admin") redirect("/board");
  return me;
}
