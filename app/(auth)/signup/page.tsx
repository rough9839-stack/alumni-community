import Link from "next/link";
import { SignupForm } from "./SignupForm";

export default function SignupPage() {
  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <h1 className="mb-2 text-2xl font-bold">회원가입</h1>
      <p className="mb-6 text-sm text-slate-600">
        학적 정보는 동문 확인에 쓰이며, 관리자 승인 후 커뮤니티를 이용할 수 있습니다.
      </p>
      <SignupForm />
      <p className="mt-6 text-center text-sm text-slate-600">
        이미 계정이 있나요? <Link href="/login" className="link">로그인</Link>
      </p>
    </main>
  );
}
