import { Flash } from "@/components/Flash";
import { PostForm } from "@/components/PostForm";
import { requireMember } from "@/lib/auth";
import type { SearchParams } from "@/lib/utils";
import { createPost } from "../../actions";

export default async function NewPostPage({ searchParams }: { searchParams: SearchParams }) {
  const me = await requireMember();
  const params = await searchParams;
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-4 text-2xl font-bold">글쓰기</h1>
      <Flash params={params} />
      <PostForm action={createPost} isAdmin={me.role === "admin"} />
    </div>
  );
}
