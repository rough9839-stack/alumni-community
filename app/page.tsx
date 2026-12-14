import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";

export default async function Home() {
  const me = await getCurrentProfile();
  if (me) redirect(me.status === "active" ? "/board" : "/pending");

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="text-3xl font-bold">동창회 커뮤니티</h1>
      <p className="text-slate-600">
        동문 소식, 모임, 경조사를 한곳에서. 가입 후 관리자 승인을 거쳐 이용할 수 있습니다.
      </p>
      <div className="flex gap-3">
        <Link href="/login" className="btn-primary px-5">로그인</Link>
        <Link href="/signup" className="btn px-5">회원가입</Link>
      </div>
    </main>
  );
}
