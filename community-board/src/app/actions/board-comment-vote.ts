"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { checkRateLimit, RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";

export type CommentVoteResult =
  | { ok: true; upvotes: number; votedByMe: boolean }
  | { ok: false; message: string };

export async function toggleCommentVote(commentId: string, postId: string): Promise<CommentVoteResult> {
  const userId = await getCurrentUserId();
  if (!userId) {
    return { ok: false, message: "로그인하면 유익한 답변을 추천할 수 있어요." };
  }
  if (typeof commentId !== "string" || !commentId || typeof postId !== "string" || !postId) {
    return { ok: false, message: "잘못된 요청이에요." };
  }
  if (!checkRateLimit("toggleCommentVote", userId, 30, 60_000)) {
    return { ok: false, message: RATE_LIMIT_MESSAGE };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const comment = await tx.comment.findUnique({ where: { id: commentId }, select: { postId: true } });
      if (!comment || comment.postId !== postId) return null;

      await tx.user.upsert({
        where: { id: userId },
        create: { id: userId, nickname: `회원${userId.slice(0, 4)}` },
        update: {},
      });

      const existing = await tx.commentVote.findUnique({
        where: { commentId_userId: { commentId, userId } },
      });

      if (existing) {
        await tx.commentVote.delete({ where: { id: existing.id } });
        const updated = await tx.comment.update({
          where: { id: commentId },
          data: { upvotes: { decrement: 1 } },
          select: { upvotes: true },
        });
        return { upvotes: Math.max(0, updated.upvotes), votedByMe: false };
      } else {
        await tx.commentVote.create({ data: { commentId, userId } });
        const updated = await tx.comment.update({
          where: { id: commentId },
          data: { upvotes: { increment: 1 } },
          select: { upvotes: true },
        });
        return { upvotes: updated.upvotes, votedByMe: true };
      }
    });

    if (!result) return { ok: false, message: "댓글을 찾을 수 없어요." };

    revalidatePath(`/board/${postId}`);
    return { ok: true, ...result };
  } catch (err) {
    console.error("[toggleCommentVote]", err);
    return { ok: false, message: "추천을 처리하지 못했어요. 다시 눌러 주세요." };
  }
}
