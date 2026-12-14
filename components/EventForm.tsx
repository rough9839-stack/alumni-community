import { saveEvent } from "@/app/admin/actions";
import type { EventRow } from "@/lib/types";
import { toKstInput } from "@/lib/utils";
import { SubmitButton } from "./SubmitButton";

export function EventForm({ event }: { event?: EventRow }) {
  return (
    <form action={saveEvent} className="card space-y-3">
      {event && <input type="hidden" name="id" value={event.id} />}
      <div>
        <label className="label" htmlFor="title">행사명 *</label>
        <input id="title" name="title" required defaultValue={event?.title} className="input" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="starts_at">시작 일시 *</label>
          <input id="starts_at" name="starts_at" type="datetime-local" required defaultValue={toKstInput(event?.starts_at ?? null)} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="ends_at">종료 일시</label>
          <input id="ends_at" name="ends_at" type="datetime-local" defaultValue={toKstInput(event?.ends_at ?? null)} className="input" />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
        <div>
          <label className="label" htmlFor="location">장소</label>
          <input id="location" name="location" defaultValue={event?.location ?? ""} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="capacity">정원</label>
          <input id="capacity" name="capacity" type="number" min={1} placeholder="제한 없음" defaultValue={event?.capacity ?? ""} className="input" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="description">내용</label>
        <textarea id="description" name="description" rows={5} defaultValue={event?.description ?? ""} className="input" />
      </div>
      <div className="flex justify-end">
        <SubmitButton pendingText="저장 중…">{event ? "수정" : "행사 등록"}</SubmitButton>
      </div>
    </form>
  );
}
