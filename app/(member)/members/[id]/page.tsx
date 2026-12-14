import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { DirectoryEntry } from "@/lib/types";

export default async function MemberPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("member_directory").select("*").eq("id", id).maybeSingle();
  const m = data as DirectoryEntry | null;
  if (!m) notFound();

  const rows: [string, string | null][] = [
    ["입학년도", m.admission_year ? `${m.admission_year}년` : null],
    ["학과", m.department],
    ["회사", m.company],
    ["직함", m.job_title],
    ["지역", m.region],
    ["연락처", m.phone],
    ["이메일", m.email],
  ];

  return (
    <div className="mx-auto max-w-xl">
      <Link href="/directory" className="link text-sm">← 동문 명부</Link>
      <div className="card mt-3">
        <h1 className="text-xl font-bold">
          {m.name}
          {m.role === "admin" && <span className="badge ml-2 bg-rose-100 text-rose-700">운영진</span>}
        </h1>
        <dl className="mt-4 grid grid-cols-[6rem_1fr] gap-y-2 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-slate-500">{k}</dt>
              <dd>{v ?? <span className="text-slate-400">비공개 / 미입력</span>}</dd>
            </div>
          ))}
        </dl>
        {m.bio && <p className="mt-4 whitespace-pre-wrap border-t border-slate-100 pt-4 text-sm">{m.bio}</p>}
      </div>
    </div>
  );
}
