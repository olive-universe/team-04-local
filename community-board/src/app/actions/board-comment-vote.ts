"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";

export type CommentVoteResult =
  | { ok: true; upvotes: number; votedByMe: boolean }
  | { ok: false; message: string };

export async function toggleCommentVote(commentId: string, postId: string): Promise<CommentVoteResult> {
  const userId = await getCurrentUserId();
  if (!userId) {
    return { ok: false, message: "로그인하면 유익한 답변을 추천할 수 있어요." };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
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

    revalidatePath(`/board/${postId}`);
    return { ok: true, ...result };
  } catch (err) {
    console.error("[toggleCommentVote]", err);
    return { ok: false, message: "추천을 처리하지 못했어요. 다시 눌러 주세요." };
  }
}
