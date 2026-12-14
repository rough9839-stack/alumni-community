import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { signOut } from "../(auth)/actions";

const MESSAGES = {
  pending: {
    title: "가입 승인 대기 중입니다",
    body: "관리자가 학적 정보를 확인한 뒤 승인하면 커뮤니티를 이용할 수 있습니다.",
  },
  suspended: {
    title: "이용이 정지된 계정입니다",
    body: "자세한 내용은 동창회 사무국에 문의해 주세요.",
  },
  rejected: {
    title: "가입이 승인되지 않았습니다",
    body: "학적 정보 확인이 어려워 승인되지 않았습니다. 사무국에 문의해 주세요.",
  },
} as const;

export default async function PendingPage() {
  const me = await getCurrentProfile();
  if (!me) redirect("/login");
  if (me.status === "active") redirect("/board");

  const m = MESSAGES[me.status];
  return (
    <main className="mx-auto max-w-md px-6 py-20 text-center">
      <h1 className="mb-3 text-2xl font-bold">{m.title}</h1>
      <p className="mb-2 text-slate-600">{m.body}</p>
      <p className="mb-8 text-sm text-slate-500">
        {me.name} · {me.admission_year ?? "-"}년 입학 · {me.department ?? "-"}
      </p>
      <form action={signOut}>
        <button className="btn">로그아웃</button>
      </form>
    </main>
  );
}
