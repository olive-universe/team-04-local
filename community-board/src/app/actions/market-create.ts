"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { isVesselType, LISTING_MAX_IMAGES, type CreateListingState } from "@/types/market";

export async function createMarketListing(
  _prev: CreateListingState,
  formData: FormData,
): Promise<CreateListingState> {
  const userId = await getCurrentUserId();
  if (!userId) {
    return { ok: false, message: "로그인하신 뒤 매물을 등록하실 수 있습니다." };
  }

  const rawType = formData.get("vesselType");
  const vesselType = isVesselType(rawType) ? rawType : "powerboat";
  const sellerType = formData.get("sellerType") === "dealer" ? "dealer" : "private";
  const title = String(formData.get("title") ?? "").trim();
  const manufacturer = String(formData.get("manufacturer") ?? "").trim();
  const modelYear = Number(formData.get("modelYear") ?? 2020);
  const lengthFt = Number(formData.get("lengthFt") ?? 24);
  const engineSpec = String(formData.get("engineSpec") ?? "").trim();
  const engineHours = Math.max(0, Number(formData.get("engineHours") ?? 0));
  const marinaLocation = String(formData.get("marinaLocation") ?? "").trim();
  const priceManwon = Math.max(0, Number(formData.get("priceManwon") ?? 0));
  const description = String(formData.get("description") ?? "").trim();
  const hasRegistryDoc = formData.get("hasRegistryDoc") === "on";
  const hasInspectionDoc = formData.get("hasInspectionDoc") === "on";
  const hasTrailer = formData.get("hasTrailer") === "on";

  let imageUrls: string[] = [];
  const rawImages = String(formData.get("imageUrls") ?? "[]");
  try {
    const parsed = JSON.parse(rawImages);
    if (Array.isArray(parsed)) {
      imageUrls = parsed
        .filter((u): u is string => typeof u === "string" && u.startsWith("http"))
        .slice(0, LISTING_MAX_IMAGES);
    }
  } catch {
    imageUrls = [];
  }

  if (!title || !manufacturer || !engineSpec || !marinaLocation || !description) {
    return { ok: false, message: "선박명, 제조사, 엔진 제원, 계류 지역, 상세 설명을 모두 입력해 주세요." };
  }

  let createdId = "";
  try {
    await prisma.user.upsert({
      where: { id: userId },
      create: { id: userId, nickname: `선주${userId.slice(0, 4)}` },
      update: {},
    });

    const created = await prisma.marketListing.create({
      data: {
        title,
        vesselType,
        manufacturer,
        modelYear: Number.isFinite(modelYear) ? modelYear : 2020,
        lengthFt: Number.isFinite(lengthFt) ? lengthFt : 24,
        engineSpec,
        engineHours: Number.isFinite(engineHours) ? engineHours : 0,
        marinaLocation,
        priceManwon: Number.isFinite(priceManwon) ? priceManwon : 0,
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
