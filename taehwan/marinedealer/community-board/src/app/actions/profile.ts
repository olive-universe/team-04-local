"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { getAdminAuthStatus } from "@/lib/admin";
import { checkRateLimit, RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";
import { inspectAndMaskContact, maskPhoneNumber } from "@/lib/contact-guard";

export type ActionFeedback =
  | { ok: true; message: string }
  | { ok: false; message: string }
  | null;

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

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
  const rawPhone = String(formData.get("phone") ?? "").trim();

  if (nickname.length < 2 || nickname.length > 20) {
    return { ok: false, message: "활동 닉네임은 2자 이상 20자 이하로 입력해 주세요." };
  }

  if (activeRegion.length > 40) {
    return { ok: false, message: "주 활동 지역은 40자 이하로 입력해 주세요." };
  }

  const nickCheck = inspectAndMaskContact(nickname);
  const regionCheck = inspectAndMaskContact(activeRegion);
  if (nickCheck.blocked || regionCheck.blocked) {
    return {
      ok: false,
      message: "닉네임이나 활동 지역에는 연락처, 메신저 ID, 외부 링크를 넣을 수 없습니다.",
    };
  }

  const phoneDigits = rawPhone.replace(/\D/g, "");
  const safePhone =
    phoneDigits.length >= 8 && phoneDigits.length <= 13
      ? maskPhoneNumber(rawPhone)
      : null;

  try {
    // 권한 상승 방지를 위해 허용된 프로필 필드만 명시적으로 갱신
    await prisma.user.upsert({
      where: { id: userId },
      create: {
        id: userId,
        nickname,
        activeRegion: activeRegion || null,
        phone: safePhone,
      },
      update: {
        nickname,
        activeRegion: activeRegion || null,
        phone: safePhone,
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
  if (!checkRateLimit("applyVerifiedDealer", userId, 3, 60 * 60_000)) {
    return { ok: false, message: RATE_LIMIT_MESSAGE };
  }

  const companyName = String(formData.get("companyName") ?? "").trim();
  const businessRegNo = String(formData.get("businessRegNo") ?? "").trim();
  const dealerSpecialty = String(formData.get("dealerSpecialty") ?? "").trim();
  const rawLicenseUrl = String(formData.get("businessLicenseUrl") ?? "").trim();
  const agreed = formData.get("pledgeAgreed") === "on";

  if (!companyName || !businessRegNo || !dealerSpecialty) {
    return { ok: false, message: "상호명, 사업자등록번호, 전문 분야를 모두 입력해 주세요." };
  }

  if (companyName.length > 80 || businessRegNo.length > 30 || dealerSpecialty.length > 120) {
    return { ok: false, message: "입력 항목 길이가 허용 범위를 초과했습니다." };
  }

  if (!agreed) {
    return { ok: false, message: "허위 매물 금지 및 제재 서약에 동의해 주세요." };
  }

  const safeLicenseUrl =
    rawLicenseUrl && rawLicenseUrl.length <= 500 && isSafeHttpUrl(rawLicenseUrl)
      ? rawLicenseUrl
      : null;

  if (rawLicenseUrl && !safeLicenseUrl) {
    return { ok: false, message: "사업자등록증 URL은 올바른 http(s) 주소여야 합니다." };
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
        businessLicenseUrl: safeLicenseUrl,
        dealerStatus: "PENDING",
        dealerAppliedAt: new Date(),
        isVerifiedDealer: false,
      },
      update: {
        companyName,
        businessRegNo,
        dealerSpecialty,
        businessLicenseUrl: safeLicenseUrl,
        dealerStatus: "PENDING",
        dealerAppliedAt: new Date(),
        isVerifiedDealer: false,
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
  const { isAdmin } = await getAdminAuthStatus();
  if (!isAdmin) {
    return { ok: false, message: "관리자 권한이 있는 계정만 딜러 심사를 처리할 수 있습니다." };
  }

  if (decision !== "APPROVED" && decision !== "REJECTED" && decision !== "REVOKED") {
    return { ok: false, message: "올바르지 않은 심사 결과입니다." };
  }

  if (typeof targetUserId !== "string" || !targetUserId) {
    return { ok: false, message: "대상 회원 정보가 올바르지 않습니다." };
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
