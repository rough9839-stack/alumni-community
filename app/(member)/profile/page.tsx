import { Flash } from "@/components/Flash";
import { SubmitButton } from "@/components/SubmitButton";
import { requireMember } from "@/lib/auth";
import type { SearchParams } from "@/lib/utils";
import { updateProfile } from "../actions";

export default async function ProfilePage({ searchParams }: { searchParams: SearchParams }) {
  const me = await requireMember();
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-4 text-2xl font-bold">내 정보</h1>
      <Flash params={await searchParams} />

      <div className="card mb-4 text-sm">
        <p className="mb-2 font-medium">학적 정보</p>
        <p className="text-slate-600">
          {me.admission_year ?? "-"}년 입학 · {me.department ?? "-"} · 학번 {me.student_id ?? "-"}
        </p>
        <p className="mt-1 text-xs text-slate-400">학적 정보 변경은 관리자에게 문의하세요.</p>
      </div>

      <form action={updateProfile} className="card space-y-4">
        <div>
          <label className="label" htmlFor="name">이름</label>
          <input id="name" name="name" required defaultValue={me.name} className="input" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="company">회사</label>
            <input id="company" name="company" defaultValue={me.company ?? ""} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="job_title">직함</label>
            <input id="job_title" name="job_title" defaultValue={me.job_title ?? ""} className="input" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="region">지역</label>
            <input id="region" name="region" placeholder="서울 강남구" defaultValue={me.region ?? ""} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="phone">연락처</label>
            <input id="phone" name="phone" defaultValue={me.phone ?? ""} className="input" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="bio">소개</label>
          <textarea id="bio" name="bio" rows={4} maxLength={1000} defaultValue={me.bio ?? ""} className="input" />
        </div>
        <fieldset className="space-y-2 rounded-lg bg-slate-50 p-3 text-sm">
          <legend className="text-sm font-medium text-slate-700">동문 명부 공개 설정</legend>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="phone_public" defaultChecked={me.phone_public} /> 연락처 공개
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="email_public" defaultChecked={me.email_public} /> 이메일({me.email}) 공개
          </label>
        </fieldset>
        <div className="flex justify-end">
          <SubmitButton pendingText="저장 중…">저장</SubmitButton>
        </div>
      </form>
    </div>
  );
}
