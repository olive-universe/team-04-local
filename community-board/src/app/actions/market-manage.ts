"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { getAdminAuthStatus } from "@/lib/admin";

export type InquiryFeedback =
  | { ok: true; message: string }
  | { ok: false; message: string }
  | null;

const VALID_STATUSES = new Set(["AVAILABLE", "RESERVED", "SOLD"]);

export async function updateMarketListingStatus(
  listingId: string,
  nextStatus: string,
): Promise<{ ok: boolean; message: string }> {
  if (!VALID_STATUSES.has(nextStatus)) {
    return { ok: false, message: "올바르지 않은 매물 상태입니다." };
  }

  const userId = await getCurrentUserId();
  const { isAdmin } = await getAdminAuthStatus();

  const listing = await prisma.marketListing.findUnique({
    where: { id: listingId },
    select: { authorId: true },
  });

  if (!listing) {
    return { ok: false, message: "매물을 찾을 수 없습니다." };
  }

  if (!isAdmin && listing.authorId !== userId) {
    return { ok: false, message: "매물 등록자 본인 또는 관리자만 상태를 변경할 수 있습니다." };
  }

  await prisma.marketListing.update({
    where: { id: listingId },
    data: { status: nextStatus },
  });

  revalidatePath("/market");
  revalidatePath(`/market/${listingId}`);

  const label =
    nextStatus === "AVAILABLE"
      ? "판매중"
      : nextStatus === "RESERVED"
        ? "예약중"
        : "판매완료";

  return { ok: true, message: `매물 상태가 [${label}]으로 변경되었습니다.` };
}

export async function deleteMarketListing(
  listingId: string,
): Promise<{ ok: boolean; message: string }> {
  const userId = await getCurrentUserId();
  const { isAdmin } = await getAdminAuthStatus();

  const listing = await prisma.marketListing.findUnique({
    where: { id: listingId },
    select: { authorId: true },
  });

  if (!listing) {
    return { ok: false, message: "이미 삭제되었거나 존재하지 않는 매물입니다." };
  }

  if (!isAdmin && listing.authorId !== userId) {
    return { ok: false, message: "매물 등록자 본인 또는 관리자만 삭제할 수 있습니다." };
  }

  await prisma.marketListing.delete({
    where: { id: listingId },
  });

  revalidatePath("/market");
  return { ok: true, message: "매물이 삭제되었습니다." };
}

export async function submitMarketInquiry(
  _prev: InquiryFeedback,
  formData: FormData,
): Promise<InquiryFeedback> {
  const listingId = String(formData.get("listingId") ?? "").trim();
  const senderName = String(formData.get("senderName") ?? "").trim();
  const senderPhone = String(formData.get("senderPhone") ?? "").trim();
  const inquiryType = String(formData.get("inquiryType") ?? "시운전 · 실물 확인 문의").trim();
  const message = String(formData.get("message") ?? "").trim();

  if (!listingId) {
    return { ok: false, message: "매물 정보가 올바르지 않습니다." };
  }
  if (senderName.length < 2) {
    return { ok: false, message: "성함 또는 닉네임을 2자 이상 입력해 주세요." };
  }
  if (senderPhone.length < 8) {
    return { ok: false, message: "회신받으실 연락처(휴대폰 번호)를 정확히 입력해 주세요." };
  }
  if (message.length < 5) {
    return { ok: false, message: "문의 내용을 5자 이상 간단히 적어 주세요." };
  }

  const userId = await getCurrentUserId();

  try {
    await prisma.marketInquiry.create({
      data: {
        listingId,
        senderId: userId ?? null,
        senderName,
        senderPhone,
        inquiryType,
        message,
      },
    });

    revalidatePath(`/market/${listingId}`);
    return {
      ok: true,
      message: "판매자에게 시운전·구매 문의가 전달되었습니다. 입력하신 연락처로 회신됩니다.",
    };
  } catch (err) {
    console.error("[submitMarketInquiry]", err);
    return { ok: false, message: "문의 접수 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요." };
  }
}
