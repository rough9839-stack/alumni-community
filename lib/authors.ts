import type { SupabaseClient } from "@supabase/supabase-js";

export type AuthorInfo = { id: string; name: string; admission_year: number | null };

/** 작성자 표시용 이름 조회 (연락처가 가려진 member_directory 사용) */
export async function getAuthors(supabase: SupabaseClient, ids: string[]) {
  const unique = [...new Set(ids)];
  const map = new Map<string, AuthorInfo>();
  if (unique.length === 0) return map;
  const { data } = await supabase
    .from("member_directory")
    .select("id, name, admission_year")
    .in("id", unique);
  (data ?? []).forEach((a) => map.set(a.id, a as AuthorInfo));
  return map;
}

export function authorLabel(a: AuthorInfo | undefined) {
  if (!a) return "(탈퇴·정지 회원)";
  return a.admission_year ? `${a.name} (${String(a.admission_year).slice(2)}학번)` : a.name;
}
