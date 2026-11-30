"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteComment } from "@/app/actions/board-manage";

/** 댓글 삭제 (작성자 본인 또는 운영자). 화면 안에서 한 번 더 확인함 */
export function CommentDeleteButton({ commentId, isOwner }: { commentId: string; isOwner: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);

  function remove() {
    startTransition(async () => {
      const res = await deleteComment(commentId);
      if (res.ok) {
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res.message);
        setConfirming(false);
      }
    });
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="inline-flex min-h-[36px] items-center gap-1 rounded-md px-2 text-sm font-semibold text-red-700 hover:bg-red-50"
      >
        <Trash2 className="size-4" aria-hidden />
        {isOwner ? "삭제" : "운영자 삭제"}
      </button>
    );
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-sm">
      <span className="font-bold text-red-800">이 댓글을 지울까요?</span>
      <button
        type="button"
        disabled={pending}
        onClick={remove}
        className="min-h-[32px] rounded-md bg-red-700 px-3 font-bold text-white disabled:opacity-50"
      >
        {pending ? "지우는 중…" : "지웁니다"}
      </button>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        className="min-h-[32px] rounded-md border border-slate-300 bg-white px-3 font-semibold text-slate-700"
      >
        취소
      </button>
    </span>
  );
}
