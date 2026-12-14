import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Dues } from "@/lib/types";
import { currentKstYear, fmtDate, fmtWon } from "@/lib/utils";

export default async function MyDuesPage() {
  const me = await requireMember();
  const supabase = await createClient();
  const { data } = await supabase.from("dues").select("*").eq("user_id", me.id).order("year", { ascending: false });
  const dues = (data ?? []) as Dues[];
  const thisYear = currentKstYear();
  const paidThisYear = dues.some((d) => d.year === thisYear);

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-4 text-2xl font-bold">내 회비 납부 현황</h1>
      <div className={`card mb-4 ${paidThisYear ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50"}`}>
        <p className="font-medium">
          {thisYear}년 연회비: {paidThisYear ? "납부 완료 ✅" : "미납"}
        </p>
        {!paidThisYear && <p className="mt-1 text-sm text-slate-600">납부 후 사무국에서 확인하면 기록됩니다.</p>}
      </div>
      <div className="card p-0">
        <table className="table">
          <thead>
            <tr><th>연도</th><th>금액</th><th>납부일</th><th>메모</th></tr>
          </thead>
          <tbody>
            {dues.map((d) => (
              <tr key={d.id}>
                <td>{d.year}</td>
                <td>{fmtWon(d.amount)}</td>
                <td>{fmtDate(d.paid_at)}</td>
                <td className="text-slate-500">{d.memo}</td>
              </tr>
            ))}
            {dues.length === 0 && (
              <tr><td colSpan={4} className="py-6 text-center text-slate-500">납부 기록이 없습니다.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
