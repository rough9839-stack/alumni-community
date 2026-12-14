import Link from "next/link";
import { NavBar } from "@/components/NavBar";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = await requireAdmin();
  const supabase = await createClient();
  const [{ count: pending }, { count: reports }] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("reports").select("id", { count: "exact", head: true }).eq("status", "open"),
  ]);

  const Badge = ({ n }: { n: number | null }) =>
    n ? <span className="ml-auto rounded-full bg-rose-500 px-1.5 text-xs text-white">{n}</span> : null;

  return (
    <>
      <NavBar me={me} />
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 md:flex-row">
        <aside className="shrink-0 md:w-44">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-rose-600">관리자</p>
          <nav className="scroll-row text-sm md:flex-col md:overflow-visible">
            <Link href="/admin" className="flex items-center rounded-lg px-3 py-2 hover:bg-white">대시보드</Link>
            <Link href="/admin/members" className="flex items-center rounded-lg px-3 py-2 hover:bg-white">
              회원 관리 <Badge n={pending} />
            </Link>
            <Link href="/admin/posts" className="flex items-center rounded-lg px-3 py-2 hover:bg-white">
              게시물·신고 <Badge n={reports} />
            </Link>
            <Link href="/admin/events" className="flex items-center rounded-lg px-3 py-2 hover:bg-white">행사 관리</Link>
            <Link href="/admin/dues" className="flex items-center rounded-lg px-3 py-2 hover:bg-white">회비 관리</Link>
          </nav>
        </aside>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </>
  );
}
