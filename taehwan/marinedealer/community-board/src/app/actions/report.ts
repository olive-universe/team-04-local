"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { getAdminAuthStatus } from "@/lib/admin";
import { checkRateLimit, RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";
import {
  REPORT_DETAIL_MAX,
  isReportReason,
  isReportStatus,
  isReportTargetType,
  type ReportActionResult,
  type ReportTargetType,
} from "@/types/report";

/** 신고 대상이 실제로 있는지, 작성자가 누군지 확인 */
async function findTargetAuthor(
  targetType: ReportTargetType,
  targetId: string,
): Promise<{ authorId: string } | null> {
  if (targetType === "POST") {
    return prisma.boardPost.findUnique({ where: { id: targetId }, select: { authorId: true } });
  }
  if (targetType === "COMMENT") {
    return prisma.comment.findUnique({ where: { id: targetId }, select: { authorId: true } });
  }
  return prisma.marketListing.findUnique({ where: { id: targetId }, select: { authorId: true } });
}

/**
 * 이용자 신고 접수. 플랫폼은 사실 판단을 하지 않고, 운영자가 확인할 수 있게 접수만 함.
 * 신고 대상 id는 클라이언트가 보내므로 로그인·입력값·대상 존재를 서버에서 다시 확인함.
 */
export async function submitReport(
  targetType: string,
  targetId: string,
  reason: string,
  detail: string,
): Promise<ReportActionResult> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: false, message: "로그인하면 신고할 수 있어요." };

  if (!isReportTargetType(targetType) || typeof targetId !== "string" || !targetId || targetId.length > 64) {
    return { ok: false, message: "잘못된 신고 요청이에요." };
  }
  if (!isReportReason(reason)) {
    return { ok: false, message: "신고 사유를 골라 주세요." };
  }
  const cleanDetail = String(detail ?? "").trim();
  if (cleanDetail.length > REPORT_DETAIL_MAX) {
    return { ok: false, message: `자세한 내용은 ${REPORT_DETAIL_MAX}자까지 쓸 수 있어요.` };
  }
  if (!checkRateLimit("submitReport", userId, 5, 10 * 60_000)) {
    return { ok: false, message: RATE_LIMIT_MESSAGE };
  }

  try {
    const target = await findTargetAuthor(targetType, targetId);
    if (!target) return { ok: false, message: "신고할 대상을 찾을 수 없어요." };
    if (target.authorId === userId) return { ok: false, message: "내가 쓴 글은 신고할 수 없어요." };

    await prisma.user.upsert({
      where: { id: userId },
      create: { id: userId, nickname: `회원${userId.slice(0, 4)}` },
      update: {},
    });

    const existing = await prisma.report.findUnique({
      where: { reporterId_targetType_targetId: { reporterId: userId, targetType, targetId } },
      select: { id: true },
    });
    if (existing) return { ok: false, message: "이미 신고하셨어요. 운영자가 확인할 예정이에요." };

    await prisma.report.create({
      data: { reporterId: userId, targetType, targetId, reason, detail: cleanDetail || null },
    });
    revalidatePath("/admin/reports");
    return { ok: true, message: "신고가 접수되었어요. 운영자가 확인합니다." };
  } catch (err) {
    console.error("[submitReport]", err);
    return { ok: false, message: "신고를 접수하지 못했어요. 잠시 뒤 다시 시도해 주세요." };
  }
}

/** 운영자 전용: 접수된 신고를 '확인함' 또는 '기각'으로 표시 (글 삭제·숨김은 하지 않음) */
export async function reviewReport(reportId: string, status: string): Promise<ReportActionResult> {
  const { isAdmin } = await getAdminAuthStatus();
  if (!isAdmin) return { ok: false, message: "관리자 권한이 있는 계정만 처리할 수 있어요." };

  if (typeof reportId !== "string" || !reportId || !isReportStatus(status)) {
    return { ok: false, message: "잘못된 요청이에요." };
  }

  try {
    await prisma.report.update({ where: { id: reportId }, data: { status } });
    revalidatePath("/admin/reports");
    return { ok: true, message: "처리 상태를 바꿨어요." };
  } catch (err) {
    console.error("[reviewReport]", err);
    return { ok: false, message: "처리 상태를 바꾸지 못했어요." };
  }
}
