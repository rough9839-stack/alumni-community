import Link from "next/link";
import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { requireAdmin } from "@/lib/auth";
import { STATUS_LABEL } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import type { MemberStatus, Profile } from "@/lib/types";
import { cleanSearch, fmtDate, sp, type SearchParams } from "@/lib/utils";
import { approveMembers, setMemberRole, setMemberStatus, updateMemberAcademic } from "../actions";

const TABS: MemberStatus[] = ["pending", "active", "suspended", "rejected"];

export default async function AdminMembersPage({ searchParams }: { searchParams: SearchParams }) {
  const me = await requireAdmin();
  const params = await searchParams;
  const status = (TABS.includes(sp(params.status) as MemberStatus) ? sp(params.status) : "pending") as MemberStatus;
  const q = cleanSearch(sp(params.q));
  const back = `/admin/members?status=${status}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

  const supabase = await createClient();
  let query = supabase
    .from("profiles")
    .select("*")
    .eq("status", status)
    .order(status === "pending" ? "created_at" : "admission_year", { ascending: true })
    .limit(300);
  if (q) query = query.or(`name.ilike.%${q}%,email.ilike.%${q}%,student_id.ilike.%${q}%,department.ilike.%${q}%`);
  const { data } = await query;
  const members = (data ?? []) as Profile[];

  const StatusBtn = ({ m, to, label, danger }: { m: Profile; to: MemberStatus; label: string; danger?: boolean }) => (
    <form action={setMemberStatus}>
      <input type="hidden" name="id" value={m.id} />
      <input type="hidden" name="status" value={to} />
      <input type="hidden" name="back" value={back} />
      <SubmitButton
        className={`${danger ? "btn-danger" : to === "active" ? "btn-primary" : "btn"} btn-sm`}
        confirmText={danger ? `${m.name}님을 '${STATUS_LABEL[to]}' 처리할까요?` : undefined}
      >
        {label}
      </SubmitButton>
    </form>
  );

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">회원 관리</h1>
      <Flash params={params} />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {TABS.map((t) => (
          <Link
            key={t}
            href={`/admin/members?status=${t}`}
            className={`btn btn-sm ${t === status ? "border-indigo-500 text-indigo-700" : ""}`}
          >
            {STATUS_LABEL[t]}
          </Link>
        ))}
        <form className="ml-auto flex gap-2">
          <input type="hidden" name="status" value={status} />
          <input name="q" defaultValue={q} placeholder="이름·이메일·학번·학과" className="input py-1" />
          <button className="btn btn-sm">검색</button>
        </form>
      </div>

      {status === "pending" && members.length > 0 && (
        <form id="bulk" action={approveMembers} className="mb-3">
          <SubmitButton className="btn-primary btn-sm">선택한 회원 일괄 승인</SubmitButton>
        </form>
      )}

      <div className="card overflow-x-auto p-0">
        <table className="table">
          <thead>
            <tr>
              {status === "pending" && <th />}
              <th>이름</th>
              <th>입학년도 / 학번 / 학과</th>
              <th>이메일</th>
              <th>가입일</th>
              <th>권한</th>
              <th className="text-right">처리</th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id}>
                {status === "pending" && (
                  <td><input type="checkbox" name="ids" value={m.id} form="bulk" /></td>
                )}
                <td className="font-medium">{m.name}</td>
                <td>
                  <details>
                    <summary className="cursor-pointer">
                      {m.admission_year ?? "-"} / {m.student_id ?? "-"} / {m.department ?? "-"}
                    </summary>
                    <form action={updateMemberAcademic} className="mt-2 flex flex-wrap gap-1">
                      <input type="hidden" name="id" value={m.id} />
                      <input type="hidden" name="back" value={back} />
                      <input name="admission_year" defaultValue={m.admission_year ?? ""} placeholder="입학년도" className="input w-20 py-1 text-xs" />
                      <input name="student_id" defaultValue={m.student_id ?? ""} placeholder="학번" className="input w-24 py-1 text-xs" />
                      <input name="department" defaultValue={m.department ?? ""} placeholder="학과" className="input w-28 py-1 text-xs" />
                      <SubmitButton className="btn btn-sm">저장</SubmitButton>
                    </form>
                  </details>
                </td>
                <td className="text-slate-600">{m.email}</td>
                <td className="whitespace-nowrap text-slate-500">{fmtDate(m.created_at)}</td>
                <td>
                  {m.id === me.id ? (
                    <span className="badge bg-rose-100 text-rose-700">관리자(본인)</span>
                  ) : (
                    <form action={setMemberRole}>
                      <input type="hidden" name="id" value={m.id} />
                      <input type="hidden" name="role" value={m.role === "admin" ? "member" : "admin"} />
                      <input type="hidden" name="back" value={back} />
                      <SubmitButton
                        className={`btn btn-sm ${m.role === "admin" ? "border-rose-300 text-rose-700" : ""}`}
                        confirmText={m.role === "admin" ? `${m.name}님의 관리자 권한을 해제할까요?` : `${m.name}님을 관리자로 지정할까요?`}
                      >
                        {m.role === "admin" ? "관리자 ✕" : "관리자 지정"}
                      </SubmitButton>
                    </form>
                  )}
                </td>
                <td>
                  {m.id !== me.id && (
                    <div className="flex justify-end gap-1">
                      {status === "pending" && (
                        <>
                          <StatusBtn m={m} to="active" label="승인" />
                          <StatusBtn m={m} to="rejected" label="거절" danger />
                        </>
                      )}
                      {status === "active" && <StatusBtn m={m} to="suspended" label="정지" danger />}
                      {(status === "suspended" || status === "rejected") && <StatusBtn m={m} to="active" label="활성화" />}
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {members.length === 0 && (
              <tr><td colSpan={7} className="py-8 text-center text-slate-500">해당하는 회원이 없습니다.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
