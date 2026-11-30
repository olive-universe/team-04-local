"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { getAdminAuthStatus } from "@/lib/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { validateListingInput } from "@/lib/listing-validation";
import { checkRateLimit, RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";
import { inspectAndMaskContact, maskPhoneNumber } from "@/lib/contact-guard";

export type InquiryFeedback =
  | { ok: true; message: string }
  | { ok: false; message: string }
  | null;

const VALID_STATUSES = new Set(["AVAILABLE", "RESERVED", "SOLD"]);

const ALLOWED_TRANSITIONS: Record<string, Set<string>> = {
  AVAILABLE: new Set(["AVAILABLE", "RESERVED", "SOLD"]),
  RESERVED: new Set(["AVAILABLE", "RESERVED", "SOLD"]),
  SOLD: new Set(["SOLD"]),
};

export async function updateMarketListingStatus(
  listingId: string,
  nextStatus: string,
): Promise<{ ok: boolean; message: string }> {
  if (!listingId || !VALID_STATUSES.has(nextStatus)) {
    return { ok: false, message: "올바르지 않은 매물 상태입니다." };
  }

  const userId = await getCurrentUserId();
  const { isAdmin } = await getAdminAuthStatus();

  if (!userId && !isAdmin) {
    return { ok: false, message: "로그인이 필요한 작업입니다." };
  }

  const listing = await prisma.marketListing.findUnique({
    where: { id: listingId },
    select: { authorId: true, status: true },
  });

  if (!listing) {
    return { ok: false, message: "매물을 찾을 수 없습니다." };
  }

  if (!isAdmin && (!userId || listing.authorId !== userId)) {
    return { ok: false, message: "매물 등록자 본인 또는 관리자만 상태를 변경할 수 있습니다." };
  }

  const allowedNext = ALLOWED_TRANSITIONS[listing.status];
  if (!isAdmin && allowedNext && !allowedNext.has(nextStatus)) {
    return {
      ok: false,
      message: "판매 완료된 매물의 상태는 변경할 수 없습니다. 관리자에게 문의해 주세요.",
    };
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

  if (!userId && !isAdmin) {
    return { ok: false, message: "로그인이 필요한 작업입니다." };
  }

  const listing = await prisma.marketListing.findUnique({
    where: { id: listingId },
    select: { authorId: true, imageUrls: true },
  });

  if (!listing) {
    return { ok: false, message: "이미 삭제되었거나 존재하지 않는 매물입니다." };
  }

  if (!isAdmin && (!userId || listing.authorId !== userId)) {
    return { ok: false, message: "매물 등록자 본인 또는 관리자만 삭제할 수 있습니다." };
  }

  await prisma.marketListing.delete({
    where: { id: listingId },
  });

  await removeListingImages(listing.imageUrls);

  revalidatePath("/market");
  return { ok: true, message: "매물이 삭제되었습니다." };
}

const PUBLIC_IMAGE_PREFIX = "/storage/v1/object/public/marine-listings/";

/**
 * 삭제한 매물의 사진을 저장소에서도 지움 (실패해도 삭제 자체는 그대로 성공 처리).
 * 우리 저장소 주소만 대상으로 하며, 본인 폴더가 아닌 파일은 저장소 정책이 막음.
 */
async function removeListingImages(imageUrls: string[]): Promise<void> {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base || imageUrls.length === 0) return;
  try {
    const origin = new URL(base).origin;
    const paths = imageUrls.flatMap((raw) => {
      try {
        const url = new URL(raw);
        if (url.origin !== origin || !url.pathname.startsWith(PUBLIC_IMAGE_PREFIX)) return [];
        return [decodeURIComponent(url.pathname.slice(PUBLIC_IMAGE_PREFIX.length))];
      } catch {
        return [];
      }
    });
    if (paths.length === 0) return;
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.storage.from("marine-listings").remove(paths);
    if (error) console.error("[removeListingImages]", error.message);
  } catch (err) {
    console.error("[removeListingImages]", err);
  }
}

export type UpdateListingInput = {
  title: string;
  description: string;
  priceManwon: number;
  engineHours: number;
  marinaLocation: string;
};

/** 매물 수정. 등록자 본인 또는 관리자만, 판매완료 매물은 관리자만 고칠 수 있음 */
export async function updateMarketListing(
  listingId: string,
  input: UpdateListingInput,
): Promise<{ ok: boolean; message: string }> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: false, message: "로그인이 필요한 작업입니다." };

  if (typeof listingId !== "string" || !listingId || listingId.length > 64 || !input) {
    return { ok: false, message: "올바르지 않은 요청입니다." };
  }
  if (!checkRateLimit("updateMarketListing", userId, 10, 10 * 60_000)) {
    return { ok: false, message: RATE_LIMIT_MESSAGE };
  }

  const title = String(input.title ?? "").trim();
  const description = String(input.description ?? "").trim();
  const marinaLocation = String(input.marinaLocation ?? "").trim();
  const priceManwon = Number(input.priceManwon);
  const engineHours = Number(input.engineHours);

  if (!title || !description || !marinaLocation) {
    return { ok: false, message: "제목, 계류 지역, 상세 설명을 모두 입력해 주세요." };
  }

  const inputError = validateListingInput({ title, description, engineHours, priceManwon, marinaLocation });
  if (inputError) return { ok: false, message: inputError };

  const listing = await prisma.marketListing.findUnique({
    where: { id: listingId },
    select: { authorId: true, status: true },
  });
  if (!listing) return { ok: false, message: "매물을 찾을 수 없습니다." };

  const { isAdmin } = await getAdminAuthStatus();
  if (!isAdmin && listing.authorId !== userId) {
    return { ok: false, message: "매물 등록자 본인 또는 관리자만 수정할 수 있습니다." };
  }
  if (!isAdmin && listing.status === "SOLD") {
    return { ok: false, message: "판매 완료된 매물은 수정할 수 없습니다. 관리자에게 문의해 주세요." };
  }

  try {
    await prisma.marketListing.update({
      where: { id: listingId },
      data: {
        title,
        description,
        marinaLocation,
        priceManwon: Math.round(priceManwon),
        engineHours: Math.round(engineHours),
      },
    });
  } catch (err) {
    console.error("[updateMarketListing]", err);
    return { ok: false, message: "매물 수정 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요." };
  }

  revalidatePath("/market");
  revalidatePath(`/market/${listingId}`);
  return { ok: true, message: "매물 정보를 수정했습니다." };
}

const REPLY_MIN = 2;
const REPLY_MAX = 2000;

/**
 * 판매자(매물 등록자) 또는 관리자의 문의 답변. 연락처는 주고받지 않고 플랫폼 안에서만 답함.
 * 답변은 문의 1건당 한 번만 달 수 있음.
 */
export async function replyToInquiry(
  inquiryId: string,
  text: string,
): Promise<{ ok: boolean; message: string }> {
  const userId = await getCurrentUserId();
  if (!userId) return { ok: false, message: "로그인이 필요한 작업입니다." };

  if (typeof inquiryId !== "string" || !inquiryId || inquiryId.length > 64) {
    return { ok: false, message: "올바르지 않은 문의입니다." };
  }
  const reply = String(text ?? "").trim();
  if (reply.length < REPLY_MIN || reply.length > REPLY_MAX) {
    return { ok: false, message: `답변은 ${REPLY_MIN}~${REPLY_MAX}자 사이로 입력해 주세요.` };
  }
  if (!checkRateLimit("replyToInquiry", userId, 20, 10 * 60_000)) {
    return { ok: false, message: RATE_LIMIT_MESSAGE };
  }

  const check = inspectAndMaskContact(reply);
  if (check.blocked) {
    return { ok: false, message: check.reason ?? "외부 연락처 또는 외부 링크는 입력할 수 없습니다." };
  }

  const inquiry = await prisma.marketInquiry.findUnique({
    where: { id: inquiryId },
    select: { id: true, listingId: true, reply: true, listing: { select: { authorId: true } } },
  });
  if (!inquiry) return { ok: false, message: "문의를 찾을 수 없습니다." };

  const { isAdmin } = await getAdminAuthStatus();
  if (!isAdmin && inquiry.listing.authorId !== userId) {
    return { ok: false, message: "매물 등록자 본인 또는 관리자만 답변할 수 있습니다." };
  }
  if (inquiry.reply) {
    return { ok: false, message: "이미 답변한 문의입니다." };
  }

  try {
    // 동시에 두 번 눌러도 한 번만 들어가도록 reply가 비어 있을 때만 갱신
    const updated = await prisma.marketInquiry.updateMany({
      where: { id: inquiryId, reply: null },
      data: { reply, repliedAt: new Date(), isResolved: true },
    });
    if (updated.count === 0) return { ok: false, message: "이미 답변한 문의입니다." };
  } catch (err) {
    console.error("[replyToInquiry]", err);
    return { ok: false, message: "답변 저장 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요." };
  }

  revalidatePath(`/market/${inquiry.listingId}`);
  return { ok: true, message: "답변을 보냈습니다." };
}

export async function submitMarketInquiry(
  _prev: InquiryFeedback,
  formData: FormData,
): Promise<InquiryFeedback> {
  const userId = await getCurrentUserId();
  if (!userId) {
    return { ok: false, message: "1:1 문의를 보내려면 먼저 로그인해 주세요." };
  }
  if (!checkRateLimit("submitMarketInquiry", userId, 5, 10 * 60_000)) {
    return { ok: false, message: RATE_LIMIT_MESSAGE };
  }

  const listingId = String(formData.get("listingId") ?? "").trim();
  const senderName = String(formData.get("senderName") ?? "").trim();
  const rawPhone = String(formData.get("senderPhone") ?? "").trim();
  const inquiryType = String(formData.get("inquiryType") ?? "시운전 · 실물 확인 문의").trim();
  const message = String(formData.get("message") ?? "").trim();

  if (!listingId) {
    return { ok: false, message: "매물 정보가 올바르지 않습니다." };
  }
  if (senderName.length < 2 || senderName.length > 40) {
    return { ok: false, message: "성함 또는 닉네임을 2~40자 사이로 입력해 주세요." };
  }

  const digitsOnlyPhone = rawPhone.replace(/\D/g, "");
  if (digitsOnlyPhone.length < 8 || digitsOnlyPhone.length > 13) {
    return { ok: false, message: "회신받으실 연락처(휴대폰 번호)를 정확히 입력해 주세요." };
  }

  if (message.length < 5 || message.length > 2000) {
    return { ok: false, message: "문의 내용을 5~2000자 사이로 입력해 주세요." };
  }

  const msgCheck = inspectAndMaskContact(message);
  if (msgCheck.blocked) {
    return {
      ok: false,
      message: msgCheck.reason ?? "외부 연락처 또는 외부 링크는 입력할 수 없습니다.",
    };
  }

  const nameCheck = inspectAndMaskContact(senderName);
  if (nameCheck.blocked) {
    return {
      ok: false,
      message: "작성자 이름에는 연락처나 외부 링크를 포함할 수 없습니다.",
    };
  }

  const typeCheck = inspectAndMaskContact(inquiryType);
  if (typeCheck.blocked) {
    return {
      ok: false,
      message: "문의 유형에 외부 연락처나 링크를 포함할 수 없습니다.",
    };
  }

  const listing = await prisma.marketListing.findUnique({
    where: { id: listingId },
    select: { id: true },
  });

  if (!listing) {
    return { ok: false, message: "존재하지 않거나 삭제된 매물입니다." };
  }

  const maskedPhone = maskPhoneNumber(rawPhone);

  try {
    await prisma.marketInquiry.create({
      data: {
        listingId,
        senderId: userId,
        senderName,
        senderPhone: maskedPhone,
        inquiryType: inquiryType || "시운전 · 실물 확인 문의",
        message,
      },
    });

    revalidatePath(`/market/${listingId}`);
    return {
      ok: true,
      message: "판매자에게 시운전·구매 문의가 안전하게 전달되었습니다.",
    };
  } catch (err) {
    console.error("[submitMarketInquiry]", err);
    return { ok: false, message: "문의 접수 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요." };
  }
}
