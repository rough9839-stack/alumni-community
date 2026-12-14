import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { EventRow } from "@/lib/types";
import { fmtDateTime } from "@/lib/utils";

export default async function EventsPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("events").select("*").order("starts_at", { ascending: false }).limit(100);
  const events = (data ?? []) as EventRow[];

  const ids = events.map((e) => e.id);
  const { data: rsvps } = ids.length
    ? await supabase.from("event_rsvps").select("event_id").eq("status", "going").in("event_id", ids)
    : { data: [] as { event_id: number }[] };
  const going = new Map<number, number>();
  (rsvps ?? []).forEach((r) => going.set(r.event_id, (going.get(r.event_id) ?? 0) + 1));

  const now = Date.now();
  const upcoming = events.filter((e) => new Date(e.starts_at).getTime() >= now).reverse();
  const past = events.filter((e) => new Date(e.starts_at).getTime() < now);

  const Item = ({ e }: { e: EventRow }) => (
    <Link href={`/events/${e.id}`} className="card block hover:border-indigo-300">
      <p className="font-semibold">{e.title}</p>
      <p className="text-sm text-slate-600">{fmtDateTime(e.starts_at)}{e.location && ` · ${e.location}`}</p>
      <p className="mt-1 text-xs text-slate-500">
        참석 {going.get(e.id) ?? 0}명{e.capacity ? ` / 정원 ${e.capacity}명` : ""}
      </p>
    </Link>
  );

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">행사·모임</h1>
      <h2 className="mb-2 font-semibold">다가오는 행사</h2>
      <div className="mb-8 grid gap-3 sm:grid-cols-2">
        {upcoming.map((e) => <Item key={e.id} e={e} />)}
        {upcoming.length === 0 && <p className="text-sm text-slate-500">예정된 행사가 없습니다.</p>}
      </div>
      <h2 className="mb-2 font-semibold text-slate-500">지난 행사</h2>
      <div className="grid gap-3 opacity-70 sm:grid-cols-2">
        {past.map((e) => <Item key={e.id} e={e} />)}
      </div>
    </div>
  );
}
