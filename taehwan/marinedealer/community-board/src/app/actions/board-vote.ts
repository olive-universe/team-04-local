"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { checkRateLimit, RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";
import { POPULAR_NET_SCORE, type MyVote, type VoteResult, type VoteValue } from "@/types/board";

/**
 * 추천(1) / 비추천(-1).
 * 같은 버튼을 다시 누르면 취소, 반대 버튼을 누르면 바꿈.
 * 한 사람당 한 글에 한 표 — DB의 @@unique([postId, userId])가 마지막으로 막아 줌.
 */
export async function voteOnPost(postId: string, value: VoteValue): Promise<VoteResult> {
  // Server Action은 화면 밖에서 POST로도 불릴 수 있으니 안에서 로그인·입력을 다시 확인
  const userId = await getCurrentUserId();
  if (!userId) return { ok: false, reason: "unauthorized", message: "로그인하면 추천할 수 있어요." };
  if (typeof postId !== "string" || (value !== 1 && value !== -1)) {
    return { ok: false, reason: "error", message: "잘못된 요청이에요." };
  }
  if (!checkRateLimit("voteOnPost", userId, 30, 60_000)) {
    return { ok: false, reason: "error", message: RATE_LIMIT_MESSAGE };
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const post = await tx.boardPost.findUnique({ where: { id: postId }, select: { id: true } });
      if (!post) return { ok: false, reason: "not_found", message: "글을 찾을 수 없어요." } as const;

      // 처음 투표하는 사람이면 User 줄을 만듦 (Supabase Auth id 그대로)
      await tx.user.upsert({
        where: { id: userId },
        create: { id: userId, nickname: `회원${userId.slice(0, 4)}` },
        update: {},
      });

      const existing = await tx.postVote.findUnique({
        where: { postId_userId: { postId, userId } },
      });

      let up = 0;
      let down = 0;
      let myVote: MyVote;

      if (existing?.value === value) {
        // 같은 버튼 → 취소
        await tx.postVote.delete({ where: { id: existing.id } });
        if (value === 1) up = -1;
        else down = -1;
        myVote = 0;
      } else if (existing) {
        // 반대 버튼 → 바꿈
        await tx.postVote.update({ where: { id: existing.id }, data: { value } });
        up = value === 1 ? 1 : -1;
        down = value === -1 ? 1 : -1;
        myVote = value;
      } else {
        await tx.postVote.create({ data: { postId, userId, value } });
        if (value === 1) up = 1;
        else down = 1;
        myVote = value;
      }

      const updated = await tx.boardPost.update({
        where: { id: postId },
        data: {
          upvotes: { increment: up },
          downvotes: { increment: down },
          netScore: { increment: up - down },
        },
        select: { upvotes: true, downvotes: true, netScore: true, isPopular: true },
      });

      // 순추천이 기준을 넘으면 인기글로 올림 (한 번 올라가면 내리지 않음)
      let isPopular = updated.isPopular;
      if (!isPopular && updated.netScore >= POPULAR_NET_SCORE) {
        await tx.boardPost.update({ where: { id: postId }, data: { isPopular: true } });
        isPopular = true;
      }

      return { ok: true, counts: { ...updated, isPopular }, myVote } as const;
    });
  } catch (err) {
    console.error("[voteOnPost]", err);
    return { ok: false, reason: "error", message: "추천을 저장하지 못했어요. 다시 눌러 주세요." };
  }
}
