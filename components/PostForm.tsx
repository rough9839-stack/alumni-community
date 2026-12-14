import { CATEGORIES, CATEGORY_LABEL } from "@/lib/constants";
import type { Post } from "@/lib/types";
import { SubmitButton } from "./SubmitButton";

export function PostForm({
  action,
  isAdmin,
  post,
}: {
  action: (formData: FormData) => Promise<void>;
  isAdmin: boolean;
  post?: Pick<Post, "id" | "category" | "title" | "body">;
}) {
  const categories = CATEGORIES.filter((c) => c !== "notice" || isAdmin);
  return (
    <form action={action} className="card space-y-4">
      {post && <input type="hidden" name="id" value={post.id} />}
      <div>
        <label className="label" htmlFor="category">카테고리</label>
        <select id="category" name="category" defaultValue={post?.category ?? "free"} className="input max-w-xs">
          {categories.map((c) => (
            <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="title">제목</label>
        <input id="title" name="title" required maxLength={200} defaultValue={post?.title} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="body">내용</label>
        <textarea id="body" name="body" required rows={12} maxLength={20000} defaultValue={post?.body} className="input" />
      </div>
      <div className="flex justify-end">
        <SubmitButton pendingText="저장 중…">{post ? "수정" : "등록"}</SubmitButton>
      </div>
    </form>
  );
}
