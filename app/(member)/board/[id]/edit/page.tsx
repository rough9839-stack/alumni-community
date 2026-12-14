import { notFound, redirect } from "next/navigation";
import { Flash } from "@/components/Flash";
import { PostForm } from "@/components/PostForm";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Post } from "@/lib/types";
import type { SearchParams } from "@/lib/utils";
import { updatePost } from "../../../actions";

export default async function EditPostPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: SearchParams;
}) {
  const me = await requireMember();
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("posts").select("*").eq("id", Number(id)).maybeSingle();
  const post = data as Post | null;
  if (!post) notFound();
  if (post.author_id !== me.id && me.role !== "admin") redirect(`/board/${id}`);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-4 text-2xl font-bold">글 수정</h1>
      <Flash params={await searchParams} />
      <PostForm action={updatePost} isAdmin={me.role === "admin"} post={post} />
    </div>
  );
}
