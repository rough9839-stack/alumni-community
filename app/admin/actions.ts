"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { MemberRole, MemberStatus, ReportStatus } from "@/lib/types";
import { fromKstInput, safePath, str, withFlash } from "@/lib/utils";

function done(back: string, msg?: string): never {
  revalidatePath(back.split("?")[0]);
  revalidatePath("/admin", "layout");
  redirect(msg ? withFlash(back, "msg", msg) : back);
}
function fail(back: string, message: string): never {
  redirect(withFlash(back, "error", message));
}

// ---------- 회원 ----------
const STATUSES: MemberStatus[] = ["pending", "active", "suspended", "rejected"];

export async function setMemberStatus(formData: FormData) {
  const me = await requireAdmin();
  const id = str(formData, "id");
  const status = str(formData, "status") as MemberStatus;
  const back = safePath(str(formData, "back"), "/admin/members");
  if (!STATUSES.includes(status)) fail(back, "잘못된 상태입니다.");
  if (id === me.id) fail(back, "본인 계정의 상태는 바꿀 수 없습니다.");

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ status }).eq("id", id);
  if (error) fail(back, error.message);
  done(back, "처리되었습니다.");
}

/** 대기 중 회원 일괄 승인 */
export async function approveMembers(formData: FormData) {
  await requireAdmin();
  const ids = formData.getAll("ids").map(String).filter(Boolean);
  const back = "/admin/members?status=pending";
  if (ids.length === 0) fail(back, "선택된 회원이 없습니다.");
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ status: "active" }).in("id", ids).eq("status", "pending");
  if (error) fail(back, error.message);
  done(back, `${ids.length}명을 승인했습니다.`);
}

export async function setMemberRole(formData: FormData) {
  const me = await requireAdmin();
  const id = str(formData, "id");
  const role = str(formData, "role") as MemberRole;
  const back = safePath(str(formData, "back"), "/admin/members");
  if (role !== "admin" && role !== "member") fail(back, "잘못된 권한입니다.");
  if (id === me.id) fail(back, "본인의 권한은 바꿀 수 없습니다.");

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ role }).eq("id", id);
  if (error) fail(back, error.message);
  done(back, "권한을 변경했습니다.");
}

export async function updateMemberAcademic(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  const back = safePath(str(formData, "back"), "/admin/members");
  const yr = str(formData, "admission_year");
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      student_id: str(formData, "student_id") || null,
      admission_year: /^\d{4}$/.test(yr) ? Number(yr) : null,
      department: str(formData, "department") || null,
    })
    .eq("id", id);
  if (error) fail(back, error.message);
  done(back, "학적 정보를 수정했습니다.");
}

// ---------- 게시물·신고 ----------
export async function setPostFlag(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const field = str(formData, "field");
  const value = str(formData, "value") === "true";
  const back = safePath(str(formData, "back"), "/admin/posts");
  if (field !== "is_hidden" && field !== "is_pinned") fail(back, "잘못된 요청입니다.");

  const supabase = await createClient();
  const { error } = await supabase.from("posts").update({ [field]: value }).eq("id", id);
  if (error) fail(back, error.message);
  revalidatePath("/board");
  done(back);
}

export async function adminDeletePost(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const back = safePath(str(formData, "back"), "/admin/posts");
  const supabase = await createClient();
  const { error } = await supabase.from("posts").delete().eq("id", id);
  if (error) fail(back, error.message);
  revalidatePath("/board");
  done(back, "삭제했습니다.");
}

export async function setCommentHidden(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const value = str(formData, "value") === "true";
  const back = safePath(str(formData, "back"), "/admin/posts");
  const supabase = await createClient();
  const { error } = await supabase.from("comments").update({ is_hidden: value }).eq("id", id);
  if (error) fail(back, error.message);
  done(back);
}

export async function resolveReport(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const status = str(formData, "status") as ReportStatus;
  const hide = str(formData, "hide") === "true";
  const back = "/admin/posts";
  if (status !== "resolved" && status !== "dismissed") fail(back, "잘못된 요청입니다.");

  const supabase = await createClient();
  if (hide) {
    const { data: r } = await supabase.from("reports").select("post_id, comment_id").eq("id", id).single();
    if (r?.post_id) await supabase.from("posts").update({ is_hidden: true }).eq("id", r.post_id);
    if (r?.comment_id) await supabase.from("comments").update({ is_hidden: true }).eq("id", r.comment_id);
  }
  const { error } = await supabase
    .from("reports")
    .update({ status, handled_at: new Date().toISOString() })
    .eq("id", id);
  if (error) fail(back, error.message);
  revalidatePath("/board");
  done(back, hide ? "숨김 처리하고 신고를 종료했습니다." : "처리했습니다.");
}

// ---------- 행사 ----------
export async function saveEvent(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id")) || null;
  const back = id ? `/admin/events/${id}` : "/admin/events";
  const title = str(formData, "title");
  const starts_at = fromKstInput(str(formData, "starts_at"));
  const ends_at = fromKstInput(str(formData, "ends_at"));
  const capacity = Number(str(formData, "capacity")) || null;
  if (!title || !starts_at) fail(back, "제목과 시작 일시는 필수입니다.");
  if (ends_at && ends_at < starts_at) fail(back, "종료 일시가 시작보다 빠릅니다.");

  const row = {
    title,
    description: str(formData, "description") || null,
    location: str(formData, "location") || null,
    starts_at,
    ends_at,
    capacity,
  };
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("events").update(row).eq("id", id)
    : await supabase.from("events").insert(row);
  if (error) fail(back, error.message);
  revalidatePath("/events");
  done(back, id ? "수정했습니다." : "행사를 등록했습니다.");
}

export async function deleteEvent(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const supabase = await createClient();
  const { error } = await supabase.from("events").delete().eq("id", id);
  if (error) fail(`/admin/events/${id}`, error.message);
  revalidatePath("/events");
  done("/admin/events", "행사를 삭제했습니다.");
}

// ---------- 회비 ----------
export async function recordDues(formData: FormData) {
  await requireAdmin();
  const user_id = str(formData, "user_id");
  const year = Number(formData.get("year"));
  const amount = Number(str(formData, "amount"));
  const back = `/admin/dues?year=${year}`;
  if (!user_id || !year || !Number.isFinite(amount) || amount < 0) fail(back, "금액을 확인하세요.");

  const supabase = await createClient();
  const { error } = await supabase.from("dues").upsert(
    {
      user_id,
      year,
      amount,
      paid_at: str(formData, "paid_at") || new Date().toISOString().slice(0, 10),
      memo: str(formData, "memo") || null,
    },
    { onConflict: "user_id,year" },
  );
  if (error) fail(back, error.message);
  done(back);
}

export async function deleteDues(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const year = Number(formData.get("year"));
  const supabase = await createClient();
  const { error } = await supabase.from("dues").delete().eq("id", id);
  const back = `/admin/dues?year=${year}`;
  if (error) fail(back, error.message);
  done(back);
}
