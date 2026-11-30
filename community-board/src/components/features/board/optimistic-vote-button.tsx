"use client";

import { useOptimistic, useTransition } from "react";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { voteOnPost } from "@/app/actions/board-vote";
import type { MyVote, VoteCounts, VoteValue } from "@/types/board";

type VoteState = VoteCounts & { myVote: MyVote };

type Props = {
  postId: string;
  counts: VoteCounts;
  myVote: MyVote;
  onSettled?: (postId: string, counts: VoteCounts, myVote: MyVote) => void;
};

function applyVote(state: VoteState, value: VoteValue): VoteState {
  let { upvotes, downvotes } = state;
  let myVote: MyVote;
  if (state.myVote === value) {
    if (value === 1) upvotes -= 1;
    else downvotes -= 1;
    myVote = 0;
  } else {
    if (state.myVote === 1) upvotes -= 1;
    if (state.myVote === -1) downvotes -= 1;
    if (value === 1) upvotes += 1;
    else downvotes += 1;
    myVote = value;
  }
  return { ...state, upvotes, downvotes, netScore: upvotes - downvotes, myVote };
}

/** 비추천 버튼은 숨김(추천 수 조작이 쉽고 신뢰 흐름과 맞지 않음, 2026-11-30 기능 줄이기). true로 바꾸면 다시 보임 */
const SHOW_DOWNVOTE = false;

export function OptimisticVoteButton({ postId, counts, myVote, onSettled }: Props) {
  const base: VoteState = { ...counts, myVote };
  const [optimistic, addOptimistic] = useOptimistic(base, applyVote);
  const [isPending, startTransition] = useTransition();

  function vote(value: VoteValue) {
    startTransition(async () => {
      addOptimistic(value);
      const result = await voteOnPost(postId, value);
      if (result.ok) {
        onSettled?.(postId, result.counts, result.myVote);
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <div className="flex items-center gap-2" aria-busy={isPending}>
      <button
        type="button"
        onClick={() => vote(1)}
        aria-pressed={optimistic.myVote === 1}
        className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-bold tabular-nums transition-colors ${
          optimistic.myVote === 1
            ? "border-navy bg-navy text-white"
            : "border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
        }`}
      >
        <ThumbsUp className="size-4" aria-hidden />
        <span>추천 {optimistic.upvotes}</span>
      </button>
      {SHOW_DOWNVOTE && (
        <button
          type="button"
          onClick={() => vote(-1)}
          aria-pressed={optimistic.myVote === -1}
          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-semibold tabular-nums transition-colors ${
            optimistic.myVote === -1
              ? "border-slate-800 bg-slate-800 text-white"
              : "border-slate-300 bg-white text-slate-600 hover:bg-slate-100"
          }`}
        >
          <ThumbsDown className="size-4" aria-hidden />
          <span>비추천 {optimistic.downvotes}</span>
        </button>
      )}
    </div>
  );
}
