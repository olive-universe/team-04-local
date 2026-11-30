"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { checkRateLimit, RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";
import { isOwnStorageImageUrl } from "@/lib/safe-input";
import { inspectAndMaskContact } from "@/lib/contact-guard";
import { isVesselType, LISTING_MAX_IMAGES, type CreateListingState } from "@/types/market";

export async function createMarketListing(
  _prev: CreateListingState,
  formData: FormData,
): Promise<CreateListingState> {
  const userId = await getCurrentUserId();
  if (!userId) {
    return { ok: false, message: "로그인하신 뒤 매물을 등록하실 수 있습니다." };
  }
  if (!checkRateLimit("createMarketListing", userId, 5, 10 * 60_000)) {
    return { ok: false, message: RATE_LIMIT_MESSAGE };
  }

  const rawType = formData.get("vesselType");
  const vesselType = isVesselType(rawType) ? rawType : "powerboat";
  const requestedDealer = formData.get("sellerType") === "dealer";
  const title = String(formData.get("title") ?? "").trim();
  const manufacturer = String(formData.get("manufacturer") ?? "").trim();
  const modelYear = Number(formData.get("modelYear") ?? 2020);
  const lengthFt = Number(formData.get("lengthFt") ?? 24);
  const engineSpec = String(formData.get("engineSpec") ?? "").trim();
  const engineHours = Number(formData.get("engineHours") ?? 0);
  const marinaLocation = String(formData.get("marinaLocation") ?? "").trim();
  const priceManwon = Number(formData.get("priceManwon") ?? 0);
  const description = String(formData.get("description") ?? "").trim();
  const hasRegistryDoc = formData.get("hasRegistryDoc") === "on";
  const hasInspectionDoc = formData.get("hasInspectionDoc") === "on";
  const hasTrailer = formData.get("hasTrailer") === "on";

  if (!title || !manufacturer || !engineSpec || !marinaLocation || !description) {
    return { ok: false, message: "선박명, 제조사, 엔진 제원, 계류 지역, 상세 설명을 모두 입력해 주세요." };
  }

  if (title.length > 120 || description.length > 5000) {
    return { ok: false, message: "제목 또는 상세 설명 길이가 허용 범위를 초과했습니다." };
  }

  if (
    !Number.isFinite(modelYear) ||
    modelYear < 1950 ||
    modelYear > 2027 ||
    !Number.isFinite(lengthFt) ||
    lengthFt < 8 ||
    lengthFt > 150 ||
    !Number.isFinite(engineHours) ||
    engineHours < 0 ||
    engineHours > 100000 ||
    !Number.isFinite(priceManwon) ||
    priceManwon <= 0 ||
    priceManwon > 500000
  ) {
    return { ok: false, message: "연식, 길이, 가동시간 또는 희망가 입력값을 다시 확인해 주세요." };
  }

  const titleCheck = inspectAndMaskContact(title);
  const descCheck = inspectAndMaskContact(description);
  if (titleCheck.blocked || descCheck.blocked) {
    return {
      ok: false,
      message:
        titleCheck.reason ??
        descCheck.reason ??
        "매물 제목 및 설명에는 직거래 연락처나 외부 링크를 포함할 수 없습니다.",
    };
  }

  let imageUrls: string[] = [];
  const rawImages = String(formData.get("imageUrls") ?? "[]");
  try {
    const parsed = JSON.parse(rawImages);
    if (Array.isArray(parsed)) {
      imageUrls = parsed
        .filter((u): u is string => typeof u === "string" && isOwnStorageImageUrl(u, userId))
        .slice(0, LISTING_MAX_IMAGES);
    }
  } catch {
    imageUrls = [];
  }

  let createdId = "";
  try {
    const user = await prisma.user.upsert({
      where: { id: userId },
      create: { id: userId, nickname: `선주${userId.slice(0, 4)}` },
      update: {},
      select: { isVerifiedDealer: true, dealerStatus: true },
    });

    const verifiedDealer =
      requestedDealer && (user.isVerifiedDealer || user.dealerStatus === "APPROVED");
    const sellerType = verifiedDealer ? "dealer" : "private";

    const created = await prisma.marketListing.create({
      data: {
        title,
        vesselType,
        manufacturer,
        modelYear: Math.round(modelYear),
        lengthFt: Math.round(lengthFt),
        engineSpec,
        engineHours: Math.round(engineHours),
        marinaLocation,
        priceManwon: Math.round(priceManwon),
        sellerType,
        hasRegistryDoc,
        hasInspectionDoc,
        hasTrailer,
        imageUrls,
        description,
        authorId: userId,
      },
      select: { id: true },
    });
    createdId = created.id;
  } catch (err) {
    console.error("[createMarketListing]", err);
    return { ok: false, message: "매물 등록 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요." };
  }

  revalidatePath("/market");
  redirect(`/market/${createdId}`);
}
