import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { AdminStats } from "@/lib/types";
import { fmtWon } from "@/lib/utils";

export default async function AdminDashboard() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_stats");
  if (error) throw new Error("통계를 불러오지 못했습니다: " + error.message);
  const s = data as AdminStats;

  const active = s.members.active ?? 0;
  const maxYear = Math.max(1, ...s.by_year.map((y) => y.count));

  const tiles: { label: string; value: string | number; href?: string; warn?: boolean }[] = [
    { label: "정회원", value: active, href: "/admin/members?status=active" },
    { label: "승인 대기", value: s.members.pending ?? 0, href: "/admin/members?status=pending", warn: !!s.members.pending },
    { label: "미처리 신고", value: s.open_reports, href: "/admin/posts", warn: s.open_reports > 0 },
    { label: "신규 가입 (30일)", value: s.new_members_30d },
    { label: "새 글 / 댓글 (7일)", value: `${s.posts_7d} / ${s.comments_7d}` },
    { label: "예정 행사", value: s.upcoming_events, href: "/admin/events" },
    {
      label: `${s.dues_year}년 회비 납부`,
      value: `${s.dues_paid_count}명 (${active ? Math.round((s.dues_paid_count / active) * 100) : 0}%)`,
      href: "/admin/dues",
    },
    { label: `${s.dues_year}년 회비 총액`, value: fmtWon(s.dues_paid_amount) },
  ];

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">대시보드</h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => {
          const body = (
            <>
              <p className="text-xs text-slate-500">{t.label}</p>
              <p className={`mt-1 text-2xl font-bold ${t.warn ? "text-rose-600" : ""}`}>{t.value}</p>
            </>
          );
          return t.href ? (
            <Link key={t.label} href={t.href} className="card hover:border-indigo-300">{body}</Link>
          ) : (
            <div key={t.label} className="card">{body}</div>
          );
        })}
      </div>

      <section className="card mt-6">
        <h2 className="mb-3 font-semibold">입학년도별 정회원</h2>
        {s.by_year.length === 0 ? (
          <p className="text-sm text-slate-500">데이터가 없습니다.</p>
        ) : (
          <ul className="space-y-1">
            {s.by_year.map((y) => (
              <li key={y.year} className="flex items-center gap-3 text-sm">
                <span className="w-12 shrink-0 text-slate-500">{y.year}</span>
                <span className="h-4 rounded bg-indigo-500" style={{ width: `${(y.count / maxYear) * 100}%`, minWidth: 4 }} />
                <span className="shrink-0 tabular-nums">{y.count}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
