"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { getAdminAuthStatus } from "@/lib/admin";
import { checkRateLimit, RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";
import { inspectAndMaskContact } from "@/lib/contact-guard";
import { removeStorageImages } from "@/lib/storage-cleanup";
import { POST_CONTENT_MAX, POST_TITLE_MAX } from "@/types/board";

type Result = { ok: boolean; message: string };

/** 게시글 수정: 작성자 본인만. 작성할 때와 같은 길이·연락처 규칙을 다시 적용함 */
export async function updatePost(postId: string, input: { title: string; content: string }): Promise<Result> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: false, message: "로그인이 필요해요." };
  if (typeof postId !== "string" || !postId || postId.length > 64 || !input) {
    return { ok: false, message: "잘못된 요청이에요." };
  }
  if (!checkRateLimit("updatePost", userId, 10, 10 * 60_000)) return { ok: false, message: RATE_LIMIT_MESSAGE };

  const title = String(input.title ?? "").trim();
  const content = String(input.content ?? "").trim();
  if (!title) return { ok: false, message: "제목을 적어 주세요." };
  if (title.length > POST_TITLE_MAX) return { ok: false, message: `제목은 ${POST_TITLE_MAX}자까지 쓸 수 있어요.` };
  if (!content) return { ok: false, message: "내용을 적어 주세요." };
  if (content.length > POST_CONTENT_MAX) {
    return { ok: false, message: `내용은 ${POST_CONTENT_MAX}자까지 쓸 수 있어요.` };
  }
  const blocked = [inspectAndMaskContact(title), inspectAndMaskContact(content)].find((c) => c.blocked);
  if (blocked) return { ok: false, message: blocked.reason ?? "연락처나 외부 링크는 적을 수 없어요." };

  const post = await prisma.boardPost.findUnique({ where: { id: postId }, select: { authorId: true } });
  if (!post) return { ok: false, message: "글을 찾을 수 없어요." };
  if (post.authorId !== userId) return { ok: false, message: "내가 쓴 글만 고칠 수 있어요." };

  try {
    await prisma.boardPost.update({ where: { id: postId }, data: { title, content } });
  } catch (err) {
    console.error("[updatePost]", err);
    return { ok: false, message: "글을 고치지 못했어요. 다시 눌러 주세요." };
  }
  revalidatePath(`/board/${postId}`);
  revalidatePath("/board");
  return { ok: true, message: "글을 고쳤어요." };
}

/** 게시글 삭제: 작성자 본인 또는 운영자. 댓글·추천은 DB가 함께 지우고, 사진은 저장소에서 지움 */
export async function deletePost(postId: string): Promise<Result> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: false, message: "로그인이 필요해요." };
  if (typeof postId !== "string" || !postId || postId.length > 64) {
    return { ok: false, message: "잘못된 요청이에요." };
  }
  if (!checkRateLimit("deletePost", userId, 10, 10 * 60_000)) return { ok: false, message: RATE_LIMIT_MESSAGE };

  const post = await prisma.boardPost.findUnique({
    where: { id: postId },
    select: { authorId: true, imageUrls: true },
  });
  if (!post) return { ok: false, message: "이미 지워졌거나 없는 글이에요." };

  const { isAdmin } = await getAdminAuthStatus();
  if (!isAdmin && post.authorId !== userId) {
    return { ok: false, message: "내가 쓴 글만 지울 수 있어요." };
  }

  try {
    await prisma.boardPost.delete({ where: { id: postId } });
  } catch (err) {
    console.error("[deletePost]", err);
    return { ok: false, message: "글을 지우지 못했어요. 다시 눌러 주세요." };
  }
  await removeStorageImages(post.imageUrls);

  revalidatePath("/board");
  return { ok: true, message: "글을 지웠어요." };
}

/** 댓글 삭제: 작성자 본인 또는 운영자. 글의 댓글 수도 함께 줄임 */
export async function deleteComment(commentId: string): Promise<Result> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: false, message: "로그인이 필요해요." };
  if (typeof commentId !== "string" || !commentId || commentId.length > 64) {
    return { ok: false, message: "잘못된 요청이에요." };
  }
  if (!checkRateLimit("deleteComment", userId, 20, 10 * 60_000)) return { ok: false, message: RATE_LIMIT_MESSAGE };

  const comment = await prisma.comment.findUnique({
    where: { id: commentId },
    select: { authorId: true, postId: true },
  });
  if (!comment) return { ok: false, message: "이미 지워졌거나 없는 댓글이에요." };

  const { isAdmin } = await getAdminAuthStatus();
  if (!isAdmin && comment.authorId !== userId) {
    return { ok: false, message: "내가 쓴 댓글만 지울 수 있어요." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const removed = await tx.comment.deleteMany({ where: { id: commentId } });
      if (removed.count > 0) {
        await tx.boardPost.update({
          where: { id: comment.postId },
          data: { commentCount: { decrement: 1 } },
        });
      }
    });
  } catch (err) {
    console.error("[deleteComment]", err);
    return { ok: false, message: "댓글을 지우지 못했어요. 다시 눌러 주세요." };
  }

  revalidatePath(`/board/${comment.postId}`);
  revalidatePath("/board");
  return { ok: true, message: "댓글을 지웠어요." };
}
