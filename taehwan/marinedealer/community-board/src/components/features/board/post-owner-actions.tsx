"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deletePost, updatePost } from "@/app/actions/board-manage";
import { inspectAndMaskContact } from "@/lib/contact-guard";
import { POST_CONTENT_MAX, POST_TITLE_MAX } from "@/types/board";

type Props = {
  postId: string;
  initialTitle: string;
  initialContent: string;
  /** 본인 글이면 수정·삭제, 운영자가 남의 글을 볼 때는 삭제만 */
  isOwner: boolean;
  isAdmin: boolean;
};

/** 게시글 수정·삭제. 삭제는 화면 안에서 한 번 더 확인함 */
export function PostOwnerActions({ postId, initialTitle, initialContent, isOwner, isAdmin }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [title, setTitle] = useState(initialTitle);
  const [content, setContent] = useState(initialContent);

  const issue = [title, content].map((v) => inspectAndMaskContact(v)).find((c) => c.blocked);

  function save() {
    startTransition(async () => {
      const res = await updatePost(postId, { title, content });
      if (res.ok) {
        toast.success(res.message);
        setEditing(false);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  }

  function remove() {
    startTransition(async () => {
      const res = await deletePost(postId);
      if (res.ok) {
        toast.success(res.message);
        router.push("/board");
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  }

  if (!isOwner && !isAdmin) return null;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {isOwner && !editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-md px-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
          >
            <Pencil className="size-4" aria-hidden />
            수정
          </button>
        )}
        {!confirming && (
          <button
            type="button"
            disabled={pending}
            onClick={() => setConfirming(true)}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-md px-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            <Trash2 className="size-4" aria-hidden />
            {isOwner ? "삭제" : "운영자 삭제"}
          </button>
        )}
      </div>

      {confirming && (
        <div className="space-y-2 rounded-xl border border-red-200 bg-red-50 p-3">
          <p className="text-sm font-bold text-red-800">
            이 글을 지울까요? 달린 댓글과 추천, 올린 사진도 함께 지워지고 되돌릴 수 없어요.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={remove}
              className="min-h-[40px] rounded-lg bg-red-700 px-4 text-sm font-bold text-white disabled:opacity-50"
            >
              {pending ? "지우는 중…" : "네, 지웁니다"}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700"
            >
              취소
            </button>
          </div>
        </div>
      )}

      {editing && (
        <div className="space-y-3 rounded-xl border border-slate-300 bg-white p-4">
          <label className="block text-sm font-bold text-navy">
            제목
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={POST_TITLE_MAX}
              className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-base font-normal text-slate-900"
            />
          </label>
          <label className="block text-sm font-bold text-navy">
            내용
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              maxLength={POST_CONTENT_MAX}
              rows={8}
              className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-base font-normal text-slate-900"
            />
          </label>
          {issue && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700">
              {issue.reason}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setTitle(initialTitle);
                setContent(initialContent);
              }}
              className="min-h-[44px] rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              취소
            </button>
            <button
              type="button"
              disabled={pending || Boolean(issue) || !title.trim() || !content.trim()}
              onClick={save}
              className="min-h-[44px] rounded-lg bg-navy px-5 text-sm font-bold text-white disabled:opacity-50"
            >
              {pending ? "저장 중…" : "수정 저장"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
