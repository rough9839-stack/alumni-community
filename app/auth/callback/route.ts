import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** 인증 메일 링크(PKCE code)를 세션으로 교환 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}/pending`);
  }

  const msg = encodeURIComponent("인증 링크가 만료되었거나 올바르지 않습니다. 다시 로그인해 주세요.");
  return NextResponse.redirect(`${origin}/login?error=${msg}`);
}
