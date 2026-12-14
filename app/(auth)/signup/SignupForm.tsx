"use client";

import { useActionState } from "react";
import { signup, type AuthState } from "../actions";

export function SignupForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(signup, {});

  if (state.message) {
    return <div className="card text-sm text-emerald-700">{state.message}</div>;
  }

  return (
    <form action={action} className="card space-y-4">
      <div>
        <label className="label" htmlFor="name">이름 *</label>
        <input id="name" name="name" required className="input" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="admission_year">입학년도 *</label>
          <input id="admission_year" name="admission_year" inputMode="numeric" placeholder="2015" required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="student_id">학번</label>
          <input id="student_id" name="student_id" placeholder="20151234" className="input" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="department">학과 *</label>
        <input id="department" name="department" required className="input" />
      </div>
      <div>
        <label className="label" htmlFor="email">이메일 *</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="password">비밀번호 * (8자 이상)</label>
        <input id="password" name="password" type="password" minLength={8} required autoComplete="new-password" className="input" />
      </div>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "가입 중…" : "가입 신청"}
      </button>
    </form>
  );
}
