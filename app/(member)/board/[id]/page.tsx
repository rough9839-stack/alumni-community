import Link from "next/link";
import { notFound } from "next/navigation";
import { setCommentHidden, setPostFlag } from "@/app/admin/actions";
import { Flash } from "@/components/Flash";
import { ReportButton } from "@/components/ReportButton";
import { SubmitButton } from "@/components/SubmitButton";
import { requireMember } from "@/lib/auth";
import { authorLabel, getAuthors } from "@/lib/authors";
import { CATEGORY_LABEL } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import type { Comment, Post } from "@/lib/types";
import { fmtDateTime, type SearchParams } from "@/lib/utils";
import { addComment, deleteComment, deletePost } from "../../actions";

export default async function PostPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: SearchParams;
}) {
  const me = await requireMember();
  const isAdmin = me.role === "admin";
  const id = Number((await params).id);
  const supabase = await createClient();

  const [{ data: postData }, { data: commentData }] = await Promise.all([
    supabase.from("posts").select("*").eq("id", id).maybeSingle(),
    supabase.from("comments").select("*").eq("post_id", id).order("created_at"),
  ]);
  const post = postData as Post | null;
  if (!post) notFound();
  const comments = (commentData ?? []) as Comment[];
  const authors = await getAuthors(supabase, [post.author_id, ...comments.map((c) => c.author_id)]);
  const back = `/board/${id}`;
  const canEdit = post.author_id === me.id || isAdmin;

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/board" className="link text-sm">← 목록</Link>
      <div className="mt-3">
        <Flash params={await searchParams} />
      </div>

      <article className="card">
        <div className="mb-2 flex items-center gap-2">
          <span className="badge">{CATEGORY_LABEL[post.category]}</span>
          {post.is_pinned && <span className="badge bg-amber-100 text-amber-700">고정</span>}
          {post.is_hidden && <span className="badge bg-red-100 text-red-700">숨김 처리됨</span>}
        </div>
        <h1 className="text-xl font-bold">{post.title}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {authorLabel(authors.get(post.author_id))} · {fmtDateTime(post.created_at)}
          {post.updated_at !== post.created_at && " (수정됨)"}
        </p>
        <div className="mt-6 whitespace-pre-wrap break-words leading-relaxed">{post.body}</div>

        <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
          {canEdit && (
            <>
              <Link href={`/board/${id}/edit`} className="btn btn-sm">수정</Link>
              <form action={deletePost}>
                <input type="hidden" name="id" value={id} />
                <SubmitButton className="btn-danger btn-sm" confirmText="이 글을 삭제할까요?">삭제</SubmitButton>
              </form>
            </>
          )}
          {isAdmin && (
            <>
              <form action={setPostFlag}>
                <input type="hidden" name="id" value={id} />
                <input type="hidden" name="field" value="is_pinned" />
                <input type="hidden" name="value" value={String(!post.is_pinned)} />
                <input type="hidden" name="back" value={back} />
                <SubmitButton className="btn btn-sm">{post.is_pinned ? "고정 해제" : "상단 고정"}</SubmitButton>
              </form>
              <form action={setPostFlag}>
                <input type="hidden" name="id" value={id} />
                <input type="hidden" name="field" value="is_hidden" />
                <input type="hidden" name="value" value={String(!post.is_hidden)} />
                <input type="hidden" name="back" value={back} />
                <SubmitButton className="btn btn-sm">{post.is_hidden ? "숨김 해제" : "숨기기"}</SubmitButton>
              </form>
            </>
          )}
          {post.author_id !== me.id && (
            <span className="ml-auto"><ReportButton back={back} postId={id} /></span>
          )}
        </div>
      </article>

      <section className="mt-6">
        <h2 className="mb-3 font-semibold">댓글 {comments.length}</h2>
        <ul className="space-y-3">
          {comments.map((c) => (
            <li key={c.id} className={`card py-3 ${c.is_hidden ? "opacity-60" : ""}`}>
              <div className="mb-1 flex items-center gap-2 text-xs text-slate-500">
                <span className="font-medium text-slate-700">{authorLabel(authors.get(c.author_id))}</span>
                <span>{fmtDateTime(c.created_at)}</span>
                {c.is_hidden && <span className="text-red-500">(숨김)</span>}
                <span className="ml-auto flex items-center gap-2">
                  {isAdmin && (
                    <form action={setCommentHidden}>
                      <input type="hidden" name="id" value={c.id} />
                      <input type="hidden" name="value" value={String(!c.is_hidden)} />
                      <input type="hidden" name="back" value={back} />
                      <SubmitButton className="text-slate-400 hover:text-slate-700">{c.is_hidden ? "숨김 해제" : "숨기기"}</SubmitButton>
                    </form>
                  )}
                  {(c.author_id === me.id || isAdmin) && (
                    <form action={deleteComment}>
                      <input type="hidden" name="id" value={c.id} />
                      <input type="hidden" name="post_id" value={id} />
                      <SubmitButton className="text-slate-400 hover:text-red-600" confirmText="댓글을 삭제할까요?">삭제</SubmitButton>
                    </form>
                  )}
                  {c.author_id !== me.id && <ReportButton back={back} commentId={c.id} />}
                </span>
              </div>
              <p className="whitespace-pre-wrap break-words text-sm">{c.body}</p>
            </li>
          ))}
        </ul>

        <form action={addComment} className="mt-4 flex gap-2">
          <input type="hidden" name="post_id" value={id} />
          <textarea name="body" required maxLength={2000} rows={2} placeholder="댓글을 입력하세요" className="input" />
          <SubmitButton className="btn-primary shrink-0">등록</SubmitButton>
        </form>
      </section>
    </div>
  );
}
