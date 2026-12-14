import Link from "next/link";
import { notFound } from "next/navigation";
import { EventForm } from "@/components/EventForm";
import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { createClient } from "@/lib/supabase/server";
import type { EventRow, RsvpStatus } from "@/lib/types";
import { fmtDateTime, type SearchParams } from "@/lib/utils";
import { deleteEvent } from "../../actions";

type Attendee = {
  status: RsvpStatus;
  created_at: string;
  profile: { name: string; admission_year: number | null; department: string | null; phone: string | null; email: string } | null;
};

export default async function AdminEventPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: SearchParams;
}) {
  const id = Number((await params).id);
  const supabase = await createClient();
  const [{ data }, { data: rsvpData }] = await Promise.all([
    supabase.from("events").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("event_rsvps")
      .select("status, created_at, profile:profiles(name, admission_year, department, phone, email)")
      .eq("event_id", id)
      .order("created_at"),
  ]);
  const event = data as EventRow | null;
  if (!event) notFound();
  const rsvps = (rsvpData ?? []) as unknown as Attendee[];
  const goingList = rsvps.filter((r) => r.status === "going");
  const notGoing = rsvps.filter((r) => r.status === "not_going");

  return (
    <div>
      <Link href="/admin/events" className="link text-sm">← 행사 관리</Link>
      <h1 className="mb-4 mt-2 text-2xl font-bold">{event.title}</h1>
      <Flash params={await searchParams} />

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <EventForm event={event} />
          <form action={deleteEvent} className="mt-3">
            <input type="hidden" name="id" value={id} />
            <SubmitButton className="btn-danger btn-sm" confirmText="행사와 참석 신청 내역을 모두 삭제할까요?">행사 삭제</SubmitButton>
          </form>
        </div>

        <div className="card p-0">
          <h2 className="px-5 pt-4 font-semibold">
            참석자 {goingList.length}명{event.capacity ? ` / 정원 ${event.capacity}명` : ""}
            <span className="ml-2 text-sm font-normal text-slate-500">(불참 응답 {notGoing.length}명)</span>
          </h2>
          <table className="table mt-2">
            <thead>
              <tr><th>이름</th><th>입학/학과</th><th>연락처</th><th>신청일</th></tr>
            </thead>
            <tbody>
              {goingList.map((r, i) => (
                <tr key={i}>
                  <td>{r.profile?.name ?? "-"}</td>
                  <td className="text-slate-600">{r.profile?.admission_year ?? "-"} {r.profile?.department ?? ""}</td>
                  <td className="text-slate-600">{r.profile?.phone ?? r.profile?.email ?? "-"}</td>
                  <td className="whitespace-nowrap text-slate-500">{fmtDateTime(r.created_at)}</td>
                </tr>
              ))}
              {goingList.length === 0 && (
                <tr><td colSpan={4} className="py-6 text-center text-slate-500">아직 참석자가 없습니다.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
