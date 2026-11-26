"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";

export type ActionFeedback =
  | { ok: true; message: string }
  | { ok: false; message: string }
  | null;

export async function updateMyProfile(
  _prev: ActionFeedback,
  formData: FormData,
): Promise<ActionFeedback> {
  const userId = await getCurrentUserId();
  if (!userId) {
    return { ok: false, message: "로그인 후 내 정보를 수정할 수 있습니다." };
  }

  const nickname = String(formData.get("nickname") ?? "").trim();
  const activeRegion = String(formData.get("activeRegion") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();

  if (nickname.length < 2 || nickname.length > 20) {
    return { ok: false, message: "활동 닉네임은 2자 이상 20자 이하로 입력해 주세요." };
  }

  try {
    await prisma.user.upsert({
      where: { id: userId },
      create: {
        id: userId,
        nickname,
        activeRegion: activeRegion || null,
        phone: phone || null,
      },
      update: {
        nickname,
        activeRegion: activeRegion || null,
        phone: phone || null,
      },
    });

    revalidatePath("/profile");
    revalidatePath("/board");
    revalidatePath("/market");
    return { ok: true, message: "내 활동 닉네임과 기본 정보가 저장되었습니다." };
  } catch (err) {
    console.error("[updateMyProfile]", err);
    return { ok: false, message: "정보 저장 중 오류가 발생했습니다. 다시 시도해 주세요." };
  }
}

export async function applyVerifiedDealer(
  _prev: ActionFeedback,
  formData: FormData,
): Promise<ActionFeedback> {
  const userId = await getCurrentUserId();
  if (!userId) {
    return { ok: false, message: "로그인 후 인증딜러 신청이 가능합니다." };
  }

  const companyName = String(formData.get("companyName") ?? "").trim();
  const businessRegNo = String(formData.get("businessRegNo") ?? "").trim();
  const dealerSpecialty = String(formData.get("dealerSpecialty") ?? "").trim();
  const businessLicenseUrl = String(formData.get("businessLicenseUrl") ?? "").trim();
  const agreed = formData.get("pledgeAgreed") === "on";

  if (!companyName || !businessRegNo || !dealerSpecialty) {
    return { ok: false, message: "상호명, 사업자등록번호, 전문 분야를 모두 입력해 주세요." };
  }

  if (!agreed) {
    return { ok: false, message: "허위 매물 금지 및 제재 서약에 동의해 주세요." };
  }

  try {
    await prisma.user.upsert({
      where: { id: userId },
      create: {
        id: userId,
        nickname: `딜러${userId.slice(0, 4)}`,
        companyName,
        businessRegNo,
        dealerSpecialty,
        businessLicenseUrl: businessLicenseUrl || null,
        dealerStatus: "PENDING",
        dealerAppliedAt: new Date(),
      },
      update: {
        companyName,
        businessRegNo,
        dealerSpecialty,
        businessLicenseUrl: businessLicenseUrl || null,
        dealerStatus: "PENDING",
        dealerAppliedAt: new Date(),
      },
    });

    revalidatePath("/profile");
    revalidatePath("/admin/dealers");
    return {
      ok: true,
      message: "인증 마린딜러 신청이 접수되었습니다. 사업자 확인 후 공식 배지가 부여됩니다.",
    };
  } catch (err) {
    console.error("[applyVerifiedDealer]", err);
    return { ok: false, message: "신청 처리 중 오류가 발생했습니다." };
  }
}

export async function reviewDealerApplication(
  targetUserId: string,
  decision: "APPROVED" | "REJECTED" | "REVOKED",
): Promise<{ ok: boolean; message: string }> {
  const currentUserId = await getCurrentUserId();
  if (!currentUserId) {
    return { ok: false, message: "로그인이 필요합니다." };
  }

  try {
    const isApproved = decision === "APPROVED";
    await prisma.user.update({
      where: { id: targetUserId },
      data: {
        isVerifiedDealer: isApproved,
        dealerStatus: decision,
      },
    });

    revalidatePath("/admin/dealers");
    revalidatePath("/profile");
    revalidatePath("/board");
    revalidatePath("/market");

    return {
      ok: true,
      message: isApproved
        ? "인증 마린딜러 승인이 완료되었습니다."
        : "인증 상태가 변경되었습니다.",
    };
  } catch (err) {
    console.error("[reviewDealerApplication]", err);
    return { ok: false, message: "심사 상태 변경 중 오류가 발생했습니다." };
  }
}
