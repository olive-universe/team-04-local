"use client";

import { useState, useTransition } from "react";
import { ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { toggleCommentVote } from "@/app/actions/board-comment-vote";

type Props = {
  commentId: string;
  postId: string;
  initialUpvotes: number;
  initialVoted: boolean;
};

export function CommentVoteButton({ commentId, postId, initialUpvotes, initialVoted }: Props) {
  const [upvotes, setUpvotes] = useState(initialUpvotes);
  const [voted, setVoted] = useState(initialVoted);
  const [isPending, startTransition] = useTransition();

  function handleVote() {
    startTransition(async () => {
      const prevUpvotes = upvotes;
      const prevVoted = voted;
      setVoted(!prevVoted);
      setUpvotes(prevVoted ? Math.max(0, prevUpvotes - 1) : prevUpvotes + 1);

      const res = await toggleCommentVote(commentId, postId);
      if (res.ok) {
        setUpvotes(res.upvotes);
        setVoted(res.votedByMe);
      } else {
        setUpvotes(prevUpvotes);
        setVoted(prevVoted);
        toast.error(res.message);
      }
    });
  }

  return (
    <button
      type="button"
      onClick={handleVote}
      disabled={isPending}
      aria-pressed={voted}
      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-bold tabular-nums transition-colors ${
        voted
          ? "border-navy bg-navy text-white"
          : "border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
      }`}
    >
      <ThumbsUp className="size-4" aria-hidden />
      <span>도움됨 {upvotes}</span>
    </button>
  );
}
