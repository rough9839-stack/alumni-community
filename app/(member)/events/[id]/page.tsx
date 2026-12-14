import Link from "next/link";
import { notFound } from "next/navigation";
import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { EventRow, RsvpStatus } from "@/lib/types";
import { fmtDateTime, type SearchParams } from "@/lib/utils";
import { setRsvp } from "../../actions";

export default async function EventPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: SearchParams;
}) {
  const me = await requireMember();
  const id = Number((await params).id);
  const supabase = await createClient();

  const [{ data }, { data: rsvps }] = await Promise.all([
    supabase.from("events").select("*").eq("id", id).maybeSingle(),
    supabase.from("event_rsvps").select("user_id, status").eq("event_id", id),
  ]);
  const event = data as EventRow | null;
  if (!event) notFound();

  const list = (rsvps ?? []) as { user_id: string; status: RsvpStatus }[];
  const goingCount = list.filter((r) => r.status === "going").length;
  const mine = list.find((r) => r.user_id === me.id)?.status;
  const isPast = new Date(event.starts_at).getTime() < Date.now();
  const full = !!event.capacity && goingCount >= event.capacity;

  const RsvpForm = ({ status, label, primary }: { status: string; label: string; primary?: boolean }) => (
    <form action={setRsvp}>
      <input type="hidden" name="event_id" value={id} />
      <input type="hidden" name="status" value={status} />
      <SubmitButton className={primary ? "btn-primary" : "btn"}>{label}</SubmitButton>
    </form>
  );

  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/events" className="link text-sm">← 행사 목록</Link>
      <div className="mt-3"><Flash params={await searchParams} /></div>
      <div className="card">
        <h1 className="text-xl font-bold">{event.title}</h1>
        <dl className="mt-3 grid grid-cols-[5rem_1fr] gap-y-1 text-sm">
          <dt className="text-slate-500">일시</dt>
          <dd>{fmtDateTime(event.starts_at)}{event.ends_at && ` ~ ${fmtDateTime(event.ends_at)}`}</dd>
          <dt className="text-slate-500">장소</dt>
          <dd>{event.location ?? "-"}</dd>
          <dt className="text-slate-500">참석</dt>
          <dd>{goingCount}명{event.capacity ? ` / 정원 ${event.capacity}명` : ""}</dd>
        </dl>
        {event.description && (
          <p className="mt-4 whitespace-pre-wrap border-t border-slate-100 pt-4 text-sm leading-relaxed">{event.description}</p>
        )}

        <div className="mt-6 border-t border-slate-100 pt-4">
          {isPast ? (
            <p className="text-sm text-slate-500">종료된 행사입니다.</p>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-2 text-sm">
                내 응답:{" "}
                <b>{mine === "going" ? "참석" : mine === "not_going" ? "불참" : "미응답"}</b>
              </span>
              {mine !== "going" && !full && <RsvpForm status="going" label="참석" primary />}
              {mine !== "going" && full && <span className="badge bg-red-100 text-red-700">정원 마감</span>}
              {mine !== "not_going" && <RsvpForm status="not_going" label="불참" />}
              {mine && <RsvpForm status="cancel" label="응답 취소" />}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
