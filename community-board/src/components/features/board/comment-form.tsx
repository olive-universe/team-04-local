"use client";

import { useActionState } from "react";
import Link from "next/link";
import { createComment } from "@/app/actions/board-comment";
import { COMMENT_MAX, type CommentState } from "@/types/board";

export function CommentForm({ postId, loggedIn }: { postId: string; loggedIn: boolean }) {
  const [state, formAction, pending] = useActionState<CommentState, FormData>(
    createComment.bind(null, postId),
    null,
  );

  if (!loggedIn) {
    return (
      <p className="rounded-xl border border-slate-200 bg-white px-4 py-4 text-base text-slate-700">
        답변이나 댓글을 남기시려면{" "}
        <Link href="/login" className="font-bold text-navy underline">
          로그인
        </Link>
        해 주세요.
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
      <label htmlFor="comment" className="block text-base font-bold text-navy">
        답변 / 댓글 남기기
      </label>
      <textarea
        id="comment"
        name="content"
        required
        rows={4}
        maxLength={COMMENT_MAX}
        placeholder="경험이나 정비·거래 조언을 편하게 적어 주세요."
        defaultValue={state && !state.ok ? state.content : undefined}
        className="w-full rounded-lg border border-slate-300 bg-white p-3.5 text-base leading-relaxed text-slate-900"
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p
          role={state?.ok === false ? "alert" : "status"}
          className={`text-sm font-semibold ${state?.ok ? "text-green-700" : "text-red-600"}`}
        >
          {state?.message}
        </p>
        <button
          type="submit"
          disabled={pending}
          className="min-h-[48px] rounded-lg bg-navy px-6 text-base font-bold text-white disabled:opacity-50"
        >
          {pending ? "저장 중…" : "댓글 등록하기"}
        </button>
      </div>
    </form>
  );
}
