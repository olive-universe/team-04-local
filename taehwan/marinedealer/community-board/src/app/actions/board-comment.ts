"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { checkRateLimit, RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";
import { inspectAndMaskContact } from "@/lib/contact-guard";
import { COMMENT_MAX, type CommentState } from "@/types/board";

/**
 * 댓글 저장. 글 id는 bind로 받음: createComment.bind(null, postId)
 * Server Action은 화면 밖에서도 불릴 수 있으니 로그인·글자 수·글 존재를 여기서 다시 확인함.
 */
export async function createComment(postId: string, _prev: CommentState, formData: FormData): Promise<CommentState> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: false, message: "로그인하면 댓글을 쓸 수 있어요." };
  if (!checkRateLimit("createComment", userId, 10, 60_000)) return { ok: false, message: RATE_LIMIT_MESSAGE };

  const content = String(formData.get("content") ?? "").trim();
  if (!content) return { ok: false, message: "댓글 내용을 적어 주세요.", content };
  if (content.length > COMMENT_MAX) {
    return { ok: false, message: `댓글은 ${COMMENT_MAX}자까지 쓸 수 있어요.`, content };
  }
  if (typeof postId !== "string" || !postId) return { ok: false, message: "잘못된 요청이에요.", content };

  const contactCheck = inspectAndMaskContact(content);
  if (contactCheck.blocked) {
    return {
      ok: false,
      message: contactCheck.reason ?? "댓글에는 연락처나 외부 링크를 적을 수 없어요.",
      content,
    };
  }

  try {
    const saved = await prisma.$transaction(async (tx) => {
      const post = await tx.boardPost.findUnique({ where: { id: postId }, select: { id: true } });
      if (!post) return false;

      // 처음 글을 쓰는 사람이면 User 줄을 만듦 (Supabase Auth id 그대로)
      await tx.user.upsert({
        where: { id: userId },
        create: { id: userId, nickname: `회원${userId.slice(0, 4)}` },
        update: {},
      });
      await tx.comment.create({ data: { postId, authorId: userId, content } });
      await tx.boardPost.update({ where: { id: postId }, data: { commentCount: { increment: 1 } } });
      return true;
    });
    if (!saved) return { ok: false, message: "글을 찾을 수 없어요.", content };
  } catch (err) {
    console.error("[createComment]", err);
    return { ok: false, message: "댓글을 저장하지 못했어요. 다시 눌러 주세요.", content };
  }

  revalidatePath(`/board/${postId}`);
  revalidatePath("/board");
  return { ok: true, message: "댓글을 올렸어요." };
}

/** 글을 열었을 때 조회수 +1 (화면이 열린 뒤 한 번만 부름) */
export async function increaseViewCount(postId: string): Promise<void> {
  if (typeof postId !== "string" || !postId) return;
  try {
    await prisma.boardPost.update({ where: { id: postId }, data: { viewCount: { increment: 1 } } });
  } catch {
    // 글이 없거나 DB 오류여도 화면에는 영향 없음
  }
}
