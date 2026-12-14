import Link from "next/link";
import { Flash } from "@/components/Flash";
import { authorLabel, getAuthors } from "@/lib/authors";
import { CATEGORIES, CATEGORY_LABEL, PAGE_SIZE } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import type { PostCategory } from "@/lib/types";
import { cleanSearch, fmtDate, sp, type SearchParams } from "@/lib/utils";

type Row = {
  id: number;
  title: string;
  category: PostCategory;
  is_pinned: boolean;
  is_hidden: boolean;
  created_at: string;
  author_id: string;
  comments: { count: number }[];
};

export default async function BoardPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const category = sp(params.category) as PostCategory | undefined;
  const q = cleanSearch(sp(params.q));
  const page = Math.max(1, Number(sp(params.page)) || 1);

  const supabase = await createClient();
  let query = supabase
    .from("posts")
    .select("id, title, category, is_pinned, is_hidden, created_at, author_id, comments(count)", { count: "exact" })
    .order("is_pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (category && CATEGORIES.includes(category)) query = query.eq("category", category);
  if (q) query = query.ilike("title", `%${q}%`);

  const { data, count } = await query;
  const posts = (data ?? []) as Row[];
  const authors = await getAuthors(supabase, posts.map((p) => p.author_id));
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  const href = (o: Record<string, string | number | undefined>) => {
    const u = new URLSearchParams();
    const merged = { category, q: q || undefined, page: undefined, ...o };
    Object.entries(merged).forEach(([k, v]) => v !== undefined && v !== "" && u.set(k, String(v)));
    const s = u.toString();
    return s ? `/board?${s}` : "/board";
  };

  return (
    <div>
      <div className="mb-3 flex items-center">
        <h1 className="text-2xl font-bold">게시판</h1>
        <Link href="/board/new" className="btn-primary ml-auto">글쓰기</Link>
      </div>
      <div className="scroll-row mb-4 gap-2">
        <Link href={href({ category: undefined })} className={`badge ${!category ? "bg-indigo-100 text-indigo-700" : ""}`}>전체</Link>
        {CATEGORIES.map((c) => (
          <Link key={c} href={href({ category: c })} className={`badge ${category === c ? "bg-indigo-100 text-indigo-700" : ""}`}>
            {CATEGORY_LABEL[c]}
          </Link>
        ))}
      </div>

      <Flash params={params} />

      <form className="mb-4 flex gap-2">
        {category && <input type="hidden" name="category" value={category} />}
        <input name="q" defaultValue={q} placeholder="제목 검색" className="input max-w-xs" />
        <button className="btn">검색</button>
      </form>

      <div className="card p-0">
        {posts.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">게시글이 없습니다.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {posts.map((p) => (
              <li key={p.id} className={p.is_pinned ? "bg-amber-50/60" : ""}>
                <Link href={`/board/${p.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 hover:bg-slate-50 sm:flex-nowrap sm:px-5">
                  <span className="badge shrink-0">{CATEGORY_LABEL[p.category]}</span>
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {p.is_pinned && "📌 "}
                    {p.title}
                    {p.comments[0]?.count ? <span className="ml-1 text-indigo-600">[{p.comments[0].count}]</span> : null}
                    {p.is_hidden && <span className="ml-2 text-xs text-red-500">(숨김)</span>}
                  </span>
                  <span className="w-full shrink-0 text-xs text-slate-500 sm:ml-auto sm:w-auto">
                    {authorLabel(authors.get(p.author_id))} · {fmtDate(p.created_at)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex justify-center gap-1">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
            <Link key={n} href={href({ page: n })} className={`btn btn-sm ${n === page ? "border-indigo-500 text-indigo-700" : ""}`}>
              {n}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
