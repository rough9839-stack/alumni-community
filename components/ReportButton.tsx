import { reportContent } from "@/app/(member)/actions";
import { SubmitButton } from "./SubmitButton";

/** 신고 폼 (details로 접었다 펼침) */
export function ReportButton({ back, postId, commentId }: { back: string; postId?: number; commentId?: number }) {
  return (
    <details className="inline-block text-xs">
      <summary className="cursor-pointer list-none text-slate-400 hover:text-red-500">신고</summary>
      <form action={reportContent} className="mt-2 flex gap-1">
        <input type="hidden" name="back" value={back} />
        {postId && <input type="hidden" name="post_id" value={postId} />}
        {commentId && <input type="hidden" name="comment_id" value={commentId} />}
        <input name="reason" required maxLength={500} placeholder="신고 사유" className="input py-1 text-xs" />
        <SubmitButton className="btn-danger btn-sm">접수</SubmitButton>
      </form>
    </details>
  );
}
