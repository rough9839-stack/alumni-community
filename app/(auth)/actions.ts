"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { currentKstYear, safePath, str } from "@/lib/utils";

export type AuthState = { error?: string; message?: string };

export async function login(_: AuthState, formData: FormData): Promise<AuthState> {
  const email = str(formData, "email");
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "이메일과 비밀번호를 입력하세요." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "email_not_confirmed") return { error: "메일함에서 인증 링크를 먼저 눌러 주세요." };
    return { error: "이메일 또는 비밀번호가 올바르지 않습니다." };
  }
  redirect(safePath(str(formData, "next")));
}

export async function signup(_: AuthState, formData: FormData): Promise<AuthState> {
  const name = str(formData, "name");
  const email = str(formData, "email");
  const password = String(formData.get("password") ?? "");
  const student_id = str(formData, "student_id");
  const admission_year = str(formData, "admission_year");
  const department = str(formData, "department");

  if (!name || !email || !department) return { error: "필수 항목을 모두 입력하세요." };
  if (password.length < 8) return { error: "비밀번호는 8자 이상이어야 합니다." };
  const y = Number(admission_year);
  if (!/^\d{4}$/.test(admission_year) || y < 1950 || y > currentKstYear())
    return { error: "입학년도를 4자리 숫자로 입력하세요. (예: 2015)" };

  // 접속한 주소(PC: localhost, 휴대폰: 192.168.x.x)로 인증 링크가 돌아오도록 요청 origin 우선
  const origin =
    (await headers()).get("origin") || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/callback`,
      data: { name, student_id, admission_year, department },
    },
  });
  if (error) return { error: error.message };

  // 이메일 인증을 끈 프로젝트라면 바로 세션이 생김
  if (data.session) redirect("/pending");

  return {
    message: "인증 메일을 보냈습니다. 메일의 링크를 누른 뒤, 관리자 승인이 끝나면 이용할 수 있습니다.",
  };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
