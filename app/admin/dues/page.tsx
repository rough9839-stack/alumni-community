import Link from "next/link";
import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { createClient } from "@/lib/supabase/server";
import type { Dues, Profile } from "@/lib/types";
import { cleanSearch, currentKstYear, fmtDate, fmtWon, sp, type SearchParams } from "@/lib/utils";
import { deleteDues, recordDues } from "../actions";

const DEFAULT_AMOUNT = 50000;

export default async function AdminDuesPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const thisYear = currentKstYear();
  const year = Number(sp(params.year)) || thisYear;
  const q = cleanSearch(sp(params.q));
  const filter = sp(params.filter); // unpaid | paid | undefined

  const supabase = await createClient();
  let mq = supabase
    .from("profiles")
    .select("id, name, admission_year, department")
    .eq("status", "active")
    .order("admission_year")
    .order("name")
    .limit(1000);
  if (q) mq = mq.or(`name.ilike.%${q}%,department.ilike.%${q}%`);

  const [{ data: memberData }, { data: duesData }] = await Promise.all([
    mq,
    supabase.from("dues").select("*").eq("year", year),
  ]);
  const members = (memberData ?? []) as Pick<Profile, "id" | "name" | "admission_year" | "department">[];
  const dues = new Map(((duesData ?? []) as Dues[]).map((d) => [d.user_id, d]));

  const total = [...dues.values()].reduce((s, d) => s + d.amount, 0);
  const shown = members.filter((m) =>
    filter === "paid" ? dues.has(m.id) : filter === "unpaid" ? !dues.has(m.id) : true,
  );
  const link = (o: Record<string, string | number | undefined>) => {
    const u = new URLSearchParams();
    Object.entries({ year, q: q || undefined, filter, ...o }).forEach(([k, v]) => v !== undefined && u.set(k, String(v)));
    return `/admin/dues?${u}`;
  };

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">회비 관리</h1>
      <Flash params={params} />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {[thisYear - 2, thisYear - 1, thisYear, thisYear + 1].map((y) => (
          <Link key={y} href={link({ year: y })} className={`btn btn-sm ${y === year ? "border-indigo-500 text-indigo-700" : ""}`}>
            {y}년
          </Link>
        ))}
        <span className="mx-2 h-5 w-px bg-slate-300" />
        <Link href={link({ filter: undefined })} className={`btn btn-sm ${!filter ? "border-indigo-500" : ""}`}>전체</Link>
        <Link href={link({ filter: "paid" })} className={`btn btn-sm ${filter === "paid" ? "border-indigo-500" : ""}`}>납부</Link>
        <Link href={link({ filter: "unpaid" })} className={`btn btn-sm ${filter === "unpaid" ? "border-indigo-500" : ""}`}>미납</Link>
        <form className="ml-auto flex gap-2">
          <input type="hidden" name="year" value={year} />
          {filter && <input type="hidden" name="filter" value={filter} />}
          <input name="q" defaultValue={q} placeholder="이름·학과" className="input py-1" />
          <button className="btn btn-sm">검색</button>
        </form>
      </div>

      <div className="card mb-4 flex flex-wrap gap-6 text-sm">
        <span>정회원 <b>{members.length}</b>명</span>
        <span>납부 <b className="text-emerald-600">{dues.size}</b>명</span>
        <span>미납 <b className="text-rose-600">{Math.max(0, members.length - dues.size)}</b>명</span>
        <span>총액 <b>{fmtWon(total)}</b></span>
      </div>

      <div className="card overflow-x-auto p-0">
        <table className="table">
          <thead>
            <tr><th>이름</th><th>입학/학과</th><th>{year}년 납부</th><th className="text-right">기록</th></tr>
          </thead>
          <tbody>
            {shown.map((m) => {
              const d = dues.get(m.id);
              return (
                <tr key={m.id}>
                  <td className="font-medium">{m.name}</td>
                  <td className="text-slate-600">{m.admission_year ?? "-"} {m.department ?? ""}</td>
                  <td>
                    {d ? (
                      <span className="text-emerald-700">
                        {fmtWon(d.amount)} · {fmtDate(d.paid_at)}
                        {d.memo && <span className="ml-1 text-slate-400">({d.memo})</span>}
                      </span>
                    ) : (
                      <span className="text-rose-500">미납</span>
                    )}
                  </td>
                  <td>
                    {d ? (
                      <form action={deleteDues} className="flex justify-end">
                        <input type="hidden" name="id" value={d.id} />
                        <input type="hidden" name="year" value={year} />
                        <SubmitButton className="btn btn-sm" confirmText={`${m.name}님의 ${year}년 납부 기록을 삭제할까요?`}>기록 삭제</SubmitButton>
                      </form>
                    ) : (
                      <form action={recordDues} className="flex justify-end gap-1">
                        <input type="hidden" name="user_id" value={m.id} />
                        <input type="hidden" name="year" value={year} />
                        <input name="amount" type="number" min={0} step={1000} defaultValue={DEFAULT_AMOUNT} className="input w-28 py-1 text-xs" />
                        <input name="paid_at" type="date" className="input w-36 py-1 text-xs" />
                        <input name="memo" placeholder="메모" className="input w-24 py-1 text-xs" />
                        <SubmitButton className="btn-primary btn-sm">납부</SubmitButton>
                      </form>
                    )}
                  </td>
                </tr>
              );
            })}
            {shown.length === 0 && (
              <tr><td colSpan={4} className="py-8 text-center text-slate-500">해당하는 회원이 없습니다.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
