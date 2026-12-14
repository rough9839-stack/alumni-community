import Link from "next/link";
import { EventForm } from "@/components/EventForm";
import { Flash } from "@/components/Flash";
import { createClient } from "@/lib/supabase/server";
import type { EventRow } from "@/lib/types";
import { fmtDateTime, type SearchParams } from "@/lib/utils";

export default async function AdminEventsPage({ searchParams }: { searchParams: SearchParams }) {
  const supabase = await createClient();
  const { data } = await supabase.from("events").select("*").order("starts_at", { ascending: false }).limit(100);
  const events = (data ?? []) as EventRow[];

  const ids = events.map((e) => e.id);
  const { data: rsvps } = ids.length
    ? await supabase.from("event_rsvps").select("event_id").eq("status", "going").in("event_id", ids)
    : { data: [] as { event_id: number }[] };
  const going = new Map<number, number>();
  (rsvps ?? []).forEach((r) => going.set(r.event_id, (going.get(r.event_id) ?? 0) + 1));

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">행사 관리</h1>
      <Flash params={await searchParams} />
      <details className="mb-6">
        <summary className="btn-primary cursor-pointer list-none">+ 새 행사 등록</summary>
        <div className="mt-3"><EventForm /></div>
      </details>

      <div className="card overflow-x-auto p-0">
        <table className="table">
          <thead>
            <tr><th>행사명</th><th>일시</th><th>장소</th><th>참석 / 정원</th></tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id}>
                <td><Link href={`/admin/events/${e.id}`} className="link">{e.title}</Link></td>
                <td className="whitespace-nowrap">{fmtDateTime(e.starts_at)}</td>
                <td>{e.location ?? "-"}</td>
                <td>{going.get(e.id) ?? 0} / {e.capacity ?? "∞"}</td>
              </tr>
            ))}
            {events.length === 0 && (
              <tr><td colSpan={4} className="py-8 text-center text-slate-500">등록된 행사가 없습니다.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
