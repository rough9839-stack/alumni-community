import Link from "next/link";
import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { CATEGORY_LABEL } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import type { PostCategory } from "@/lib/types";
import { fmtDateTime, type SearchParams } from "@/lib/utils";
import { adminDeletePost, resolveReport, setPostFlag } from "../actions";

type ReportRow = {
  id: number;
  reason: string;
  created_at: string;
  reporter: { name: string } | null;
  post: { id: number; title: string; is_hidden: boolean } | null;
  comment: { id: number; body: string; post_id: number; is_hidden: boolean } | null;
};

type PostRow = {
  id: number;
  title: string;
  category: PostCategory;
  is_hidden: boolean;
  is_pinned: boolean;
  created_at: string;
  author: { name: string } | null;
};

export default async function AdminPostsPage({ searchParams }: { searchParams: SearchParams }) {
  const supabase = await createClient();
  const [{ data: reportData }, { data: postData }] = await Promise.all([
    supabase
      .from("reports")
      .select(
        "id, reason, created_at, reporter:profiles!reports_reporter_id_fkey(name), post:posts(id, title, is_hidden), comment:comments(id, body, post_id, is_hidden)",
      )
      .eq("status", "open")
      .order("created_at"),
    supabase
      .from("posts")
      .select("id, title, category, is_hidden, is_pinned, created_at, author:profiles!posts_author_id_fkey(name)")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);
  const reports = (reportData ?? []) as unknown as ReportRow[];
  const posts = (postData ?? []) as unknown as PostRow[];

  const Flag = ({ p, field, label }: { p: PostRow; field: "is_hidden" | "is_pinned"; label: string }) => (
    <form action={setPostFlag}>
      <input type="hidden" name="id" value={p.id} />
      <input type="hidden" name="field" value={field} />
      <input type="hidden" name="value" value={String(!p[field])} />
      <input type="hidden" name="back" value="/admin/posts" />
      <SubmitButton className="btn btn-sm">{label}</SubmitButton>
    </form>
  );

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">게시물·신고 관리</h1>
      <Flash params={await searchParams} />

      <section className="mb-8">
        <h2 className="mb-2 font-semibold">미처리 신고 ({reports.length})</h2>
        <div className="space-y-2">
          {reports.map((r) => {
            const postId = r.post?.id ?? r.comment?.post_id;
            return (
              <div key={r.id} className="card flex flex-wrap items-start gap-3 py-3">
                <div className="min-w-0 flex-1 text-sm">
                  <p>
                    <span className="badge mr-2">{r.post ? "게시글" : "댓글"}</span>
                    {postId ? (
                      <Link href={`/board/${postId}`} className="link">
                        {r.post ? r.post.title : r.comment?.body.slice(0, 80)}
                      </Link>
                    ) : (
                      <span className="text-slate-400">(삭제된 콘텐츠)</span>
                    )}
                    {(r.post?.is_hidden || r.comment?.is_hidden) && <span className="ml-2 text-xs text-red-500">(숨김됨)</span>}
                  </p>
                  <p className="mt-1 text-slate-600">사유: {r.reason}</p>
                  <p className="text-xs text-slate-400">
                    신고자 {r.reporter?.name ?? "-"} · {fmtDateTime(r.created_at)}
                  </p>
                </div>
                <div className="flex gap-1">
                  <form action={resolveReport}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="status" value="resolved" />
                    <input type="hidden" name="hide" value="true" />
                    <SubmitButton className="btn-danger btn-sm">숨기고 처리</SubmitButton>
                  </form>
                  <form action={resolveReport}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="status" value="dismissed" />
                    <SubmitButton className="btn btn-sm">기각</SubmitButton>
                  </form>
                </div>
              </div>
            );
          })}
          {reports.length === 0 && <p className="text-sm text-slate-500">처리할 신고가 없습니다.</p>}
        </div>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">최근 게시글</h2>
        <div className="card overflow-x-auto p-0">
          <table className="table">
            <thead>
              <tr><th>분류</th><th>제목</th><th>작성자</th><th>작성일</th><th className="text-right">관리</th></tr>
            </thead>
            <tbody>
              {posts.map((p) => (
                <tr key={p.id} className={p.is_hidden ? "bg-red-50/50" : ""}>
                  <td><span className="badge">{CATEGORY_LABEL[p.category]}</span></td>
                  <td>
                    <Link href={`/board/${p.id}`} className="link">{p.title}</Link>
                    {p.is_pinned && " 📌"}
                    {p.is_hidden && <span className="ml-1 text-xs text-red-500">(숨김)</span>}
                  </td>
                  <td>{p.author?.name ?? "-"}</td>
                  <td className="whitespace-nowrap text-slate-500">{fmtDateTime(p.created_at)}</td>
                  <td>
                    <div className="flex justify-end gap-1">
                      <Flag p={p} field="is_pinned" label={p.is_pinned ? "고정 해제" : "고정"} />
                      <Flag p={p} field="is_hidden" label={p.is_hidden ? "숨김 해제" : "숨기기"} />
                      <form action={adminDeletePost}>
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="back" value="/admin/posts" />
                        <SubmitButton className="btn-danger btn-sm" confirmText="이 글을 영구 삭제할까요? 되돌릴 수 없습니다.">삭제</SubmitButton>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
