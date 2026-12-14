import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { DirectoryEntry } from "@/lib/types";
import { cleanSearch, sp, type SearchParams } from "@/lib/utils";

export default async function DirectoryPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = cleanSearch(sp(params.q));
  const dept = cleanSearch(sp(params.dept));
  const region = cleanSearch(sp(params.region));
  const year = Number(sp(params.year)) || undefined;

  const supabase = await createClient();
  let query = supabase
    .from("member_directory")
    .select("*")
    .order("admission_year", { ascending: true })
    .order("name")
    .limit(200);
  if (q) query = query.or(`name.ilike.%${q}%,company.ilike.%${q}%,job_title.ilike.%${q}%`);
  if (dept) query = query.ilike("department", `%${dept}%`);
  if (region) query = query.ilike("region", `%${region}%`);
  if (year) query = query.eq("admission_year", year);

  const { data } = await query;
  const members = (data ?? []) as DirectoryEntry[];

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">동문 명부</h1>
      <form className="card mb-4 grid gap-2 sm:grid-cols-5">
        <input name="q" defaultValue={q} placeholder="이름·회사·직함" className="input sm:col-span-2" />
        <input name="year" defaultValue={year ?? ""} placeholder="입학년도" inputMode="numeric" className="input" />
        <input name="dept" defaultValue={dept} placeholder="학과" className="input" />
        <input name="region" defaultValue={region} placeholder="지역" className="input" />
        <div className="flex gap-2 sm:col-span-5">
          <button className="btn-primary">검색</button>
          <Link href="/directory" className="btn">초기화</Link>
          <span className="ml-auto self-center text-sm text-slate-500">{members.length}명</span>
        </div>
      </form>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {members.map((m) => (
          <Link key={m.id} href={`/members/${m.id}`} className="card block hover:border-indigo-300">
            <div className="flex items-baseline gap-2">
              <span className="font-semibold">{m.name}</span>
              <span className="text-sm text-slate-500">{m.admission_year ?? "-"}년 입학</span>
            </div>
            <p className="text-sm text-slate-600">{m.department ?? ""}</p>
            {(m.company || m.job_title) && (
              <p className="mt-1 text-sm text-slate-500">{[m.company, m.job_title].filter(Boolean).join(" · ")}</p>
            )}
            {m.region && <p className="text-xs text-slate-400">{m.region}</p>}
          </Link>
        ))}
        {members.length === 0 && <p className="text-sm text-slate-500">조건에 맞는 동문이 없습니다.</p>}
      </div>
    </div>
  );
}
