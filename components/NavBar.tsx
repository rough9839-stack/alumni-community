import Link from "next/link";
import { signOut } from "@/app/(auth)/actions";
import type { Profile } from "@/lib/types";

const LINKS = [
  { href: "/board", label: "게시판" },
  { href: "/directory", label: "동문 명부" },
  { href: "/events", label: "행사" },
  { href: "/dues", label: "내 회비" },
  { href: "/profile", label: "내 정보" },
];

export function NavBar({ me }: { me: Profile }) {
  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-5 px-4 py-2 sm:flex-nowrap sm:py-3">
        <Link href="/board" className="py-1 font-bold text-indigo-700">동창회</Link>
        {/* 모바일: 둘째 줄에서 가로 스크롤 / 데스크톱: 한 줄 */}
        <nav className="scroll-row order-last -mx-4 w-full gap-4 px-4 py-2 text-sm text-slate-600 sm:order-none sm:mx-0 sm:w-auto sm:p-0">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-slate-900">{l.label}</Link>
          ))}
          {me.role === "admin" && (
            <Link href="/admin" className="font-medium text-rose-600 hover:text-rose-700">관리자</Link>
          )}
        </nav>
        <div className="ml-auto flex items-center gap-3 text-sm">
          <span className="text-slate-500">{me.name}님</span>
          <form action={signOut}>
            <button className="btn btn-sm">로그아웃</button>
          </form>
        </div>
      </div>
    </header>
  );
}
