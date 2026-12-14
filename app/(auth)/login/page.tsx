import Link from "next/link";
import { Flash } from "@/components/Flash";
import { sp, type SearchParams } from "@/lib/utils";
import { LoginForm } from "./LoginForm";

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  return (
    <main className="mx-auto max-w-sm px-6 py-16">
      <h1 className="mb-6 text-2xl font-bold">로그인</h1>
      <Flash params={params} />
      <LoginForm next={sp(params.next) ?? "/board"} />
      <p className="mt-6 text-center text-sm text-slate-600">
        처음이신가요? <Link href="/signup" className="link">회원가입</Link>
      </p>
    </main>
  );
}
