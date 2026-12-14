"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { CATEGORIES } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import type { PostCategory, RsvpStatus } from "@/lib/types";
import { safePath, str, withFlash } from "@/lib/utils";

function fail(path: string, message: string): never {
  redirect(withFlash(path, "error", message));
}

// ---------- 게시글 ----------
export async function createPost(formData: FormData) {
  const me = await requireMember();
  const category = str(formData, "category") as PostCategory;
  const title = str(formData, "title");
  const body = str(formData, "body");

  if (!CATEGORIES.includes(category)) fail("/board/new", "카테고리를 선택하세요.");
  if (category === "notice" && me.role !== "admin") fail("/board/new", "공지는 관리자만 작성할 수 있습니다.");
  if (!title || !body) fail("/board/new", "제목과 내용을 입력하세요.");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("posts")
    .insert({ category, title, body, author_id: me.id })
    .select("id")
    .single();
  if (error) fail("/board/new", "등록하지 못했습니다: " + error.message);

  revalidatePath("/board");
  redirect(`/board/${data.id}`);
}

export async function updatePost(formData: FormData) {
  const me = await requireMember();
  const id = Number(formData.get("id"));
  const category = str(formData, "category") as PostCategory;
  const title = str(formData, "title");
  const body = str(formData, "body");
  const back = `/board/${id}/edit`;

  if (!CATEGORIES.includes(category)) fail(back, "카테고리를 선택하세요.");
  if (category === "notice" && me.role !== "admin") fail(back, "공지는 관리자만 작성할 수 있습니다.");
  if (!title || !body) fail(back, "제목과 내용을 입력하세요.");

  const supabase = await createClient();
  const { error, count } = await supabase
    .from("posts")
    .update({ category, title, body }, { count: "exact" })
    .eq("id", id);
  if (error || !count) fail(back, "수정 권한이 없거나 실패했습니다.");

  revalidatePath(`/board/${id}`);
  redirect(`/board/${id}`);
}

export async function deletePost(formData: FormData) {
  await requireMember();
  const id = Number(formData.get("id"));
  const supabase = await createClient();
  const { error, count } = await supabase.from("posts").delete({ count: "exact" }).eq("id", id);
  if (error || !count) fail(`/board/${id}`, "삭제 권한이 없거나 실패했습니다.");
  revalidatePath("/board");
  redirect(withFlash("/board", "msg", "삭제되었습니다."));
}

// ---------- 댓글 ----------
export async function addComment(formData: FormData) {
  const me = await requireMember();
  const post_id = Number(formData.get("post_id"));
  const body = str(formData, "body");
  const back = `/board/${post_id}`;
  if (!body) fail(back, "댓글 내용을 입력하세요.");

  const supabase = await createClient();
  const { error } = await supabase.from("comments").insert({ post_id, body, author_id: me.id });
  if (error) fail(back, "댓글을 등록하지 못했습니다.");
  revalidatePath(back);
  redirect(back);
}

export async function deleteComment(formData: FormData) {
  await requireMember();
  const id = Number(formData.get("id"));
  const back = `/board/${Number(formData.get("post_id"))}`;
  const supabase = await createClient();
  const { error, count } = await supabase.from("comments").delete({ count: "exact" }).eq("id", id);
  if (error || !count) fail(back, "삭제 권한이 없거나 실패했습니다.");
  revalidatePath(back);
  redirect(back);
}

// ---------- 신고 ----------
export async function reportContent(formData: FormData) {
  const me = await requireMember();
  const back = safePath(str(formData, "back"));
  const reason = str(formData, "reason");
  const postId = formData.get("post_id");
  const commentId = formData.get("comment_id");
  if (!reason) fail(back, "신고 사유를 입력하세요.");

  const supabase = await createClient();
  const { error } = await supabase.from("reports").insert({
    reporter_id: me.id,
    reason,
    post_id: postId ? Number(postId) : null,
    comment_id: commentId ? Number(commentId) : null,
  });
  if (error) fail(back, "신고하지 못했습니다.");
  redirect(withFlash(back, "msg", "신고가 접수되었습니다. 관리자가 확인합니다."));
}

// ---------- 내 정보 ----------
export async function updateProfile(formData: FormData) {
  const me = await requireMember();
  const name = str(formData, "name");
  if (!name) fail("/profile", "이름을 입력하세요.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      name,
      phone: str(formData, "phone") || null,
      company: str(formData, "company") || null,
      job_title: str(formData, "job_title") || null,
      region: str(formData, "region") || null,
      bio: str(formData, "bio") || null,
      phone_public: formData.get("phone_public") === "on",
      email_public: formData.get("email_public") === "on",
    })
    .eq("id", me.id);
  if (error) fail("/profile", "저장하지 못했습니다: " + error.message);
  revalidatePath("/", "layout");
  redirect(withFlash("/profile", "msg", "저장되었습니다."));
}

// ---------- 행사 참석 ----------
export async function setRsvp(formData: FormData) {
  const me = await requireMember();
  const event_id = Number(formData.get("event_id"));
  const status = str(formData, "status") as RsvpStatus | "cancel";
  const back = `/events/${event_id}`;
  const supabase = await createClient();

  if (status === "cancel") {
    await supabase.from("event_rsvps").delete().eq("event_id", event_id).eq("user_id", me.id);
  } else if (status === "going" || status === "not_going") {
    const { error } = await supabase
      .from("event_rsvps")
      .upsert({ event_id, user_id: me.id, status }, { onConflict: "event_id,user_id" });
    if (error) fail(back, error.message.includes("정원") ? "정원이 마감되었습니다." : "신청하지 못했습니다.");
  }
  revalidatePath(back);
  revalidatePath("/events");
  redirect(back);
}
