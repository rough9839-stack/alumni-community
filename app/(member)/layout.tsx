import { NavBar } from "@/components/NavBar";
import { requireMember } from "@/lib/auth";

export default async function MemberLayout({ children }: { children: React.ReactNode }) {
  const me = await requireMember();
  return (
    <>
      <NavBar me={me} />
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </>
  );
}
