"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { checkRateLimit, RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";
import { inspectAndMaskContact } from "@/lib/contact-guard";
import { isOwnStorageImageUrl, isSafeHttpsUrl } from "@/lib/safe-input";
import { POST_CONTENT_MAX, POST_TITLE_MAX, isBoardCategory, type CreatePostState } from "@/types/board";

export async function createPost(_prev: CreatePostState, formData: FormData): Promise<CreatePostState> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: false, message: "로그인하면 글을 쓸 수 있어요." };
  if (!checkRateLimit("createPost", userId, 5, 60_000)) return { ok: false, message: RATE_LIMIT_MESSAGE };

  const rawCategory = formData.get("category");
  const category = isBoardCategory(rawCategory) ? rawCategory : "general";
  const rawJapanUrl = String(formData.get("japanSourceUrl") ?? "").trim();
  const japanSourceUrl = rawJapanUrl && isSafeHttpsUrl(rawJapanUrl) ? rawJapanUrl : null;
  const rawManYen = Number(formData.get("japanPriceManYen") ?? 0);
  const japanPriceManYen = Number.isFinite(rawManYen) && rawManYen > 0 ? Math.round(rawManYen) : null;
  const rawLengthFt = Number(formData.get("vesselLengthFt") ?? 0);
  const vesselLengthFt = Number.isFinite(rawLengthFt) && rawLengthFt > 0 ? Math.round(rawLengthFt) : null;
  const title = String(formData.get("title") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  let imageUrls: string[] = [];
  try {
    const parsed = JSON.parse(String(formData.get("imageUrls") ?? "[]"));
    if (Array.isArray(parsed)) {
      imageUrls = parsed.filter((u): u is string => typeof u === "string" && isOwnStorageImageUrl(u, userId)).slice(0, 8);
    }
  } catch {
    imageUrls = [];
  }
  const hasImage = imageUrls.length > 0 || formData.get("hasImage") === "on";
  const hasSpecSheet = formData.get("hasSpecSheet") === "on";

  if (!title) return { ok: false, message: "제목을 적어 주세요.", title, content };
  if (title.length > POST_TITLE_MAX) {
    return { ok: false, message: `제목은 ${POST_TITLE_MAX}자까지 쓸 수 있어요.`, title, content };
  }
  if (!content) return { ok: false, message: "내용을 적어 주세요.", title, content };
  if (content.length > POST_CONTENT_MAX) {
    return { ok: false, message: `내용은 ${POST_CONTENT_MAX}자까지 쓸 수 있어요.`, title, content };
  }

  const titleCheck = inspectAndMaskContact(title);
  const contentCheck = inspectAndMaskContact(content);
  if (titleCheck.blocked || contentCheck.blocked) {
    return {
      ok: false,
      message:
        titleCheck.reason ??
        contentCheck.reason ??
        "게시글에는 연락처나 외부 링크를 적을 수 없어요.",
      title,
      content,
    };
  }

  try {
    await prisma.user.upsert({
      where: { id: userId },
      create: { id: userId, nickname: `회원${userId.slice(0, 4)}` },
      update: {},
    });
    await prisma.boardPost.create({
      data: {
        japanSourceUrl,
        japanPriceManYen,
        vesselLengthFt, title, content, authorId: userId, category, hasImage,
        imageUrls, hasSpecSheet },
    });
  } catch (err) {
    console.error("[createPost]", err);
    return { ok: false, message: "글을 저장하지 못했어요. 다시 눌러 주세요.", title, content };
  }

  revalidatePath("/board");
  redirect("/board");
}
