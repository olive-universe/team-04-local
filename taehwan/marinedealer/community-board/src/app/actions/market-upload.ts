"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentUserId } from "@/lib/auth";
import { checkRateLimit, RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";

const BUCKET_NAME = "marine-listings";
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 압축 후 최대 5MB
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function matchesImageSignature(buf: Buffer, mime: string): boolean {
  if (mime === "image/jpeg") {
    return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === "image/png") {
    return (
      buf.length >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }
  if (mime === "image/webp") {
    return (
      buf.length >= 12 &&
      buf.toString("ascii", 0, 4) === "RIFF" &&
      buf.toString("ascii", 8, 12) === "WEBP"
    );
  }
  return false;
}

export type UploadImageResult =
  | { ok: true; url: string }
  | { ok: false; message: string };

export async function uploadMarketListingImage(formData: FormData): Promise<UploadImageResult> {
  const userId = await getCurrentUserId();
  if (!userId) {
    return { ok: false, message: "로그인하신 뒤 사진을 올릴 수 있습니다." };
  }
  if (!checkRateLimit("uploadMarketListingImage", userId, 20, 10 * 60_000)) {
    return { ok: false, message: RATE_LIMIT_MESSAGE };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: "업로드할 사진 파일을 선택해 주세요." };
  }

  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return { ok: false, message: "JPG, PNG, WEBP 이미지 파일만 올릴 수 있습니다." };
  }

  if (file.size > MAX_FILE_BYTES) {
    return { ok: false, message: "사진 용량이 너무 큽니다. 5MB 이하 사진으로 다시 시도해 주세요." };
  }

  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const safePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  try {
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (!matchesImageSignature(buffer, file.type)) {
      return { ok: false, message: "손상되었거나 위장된 이미지 파일입니다." };
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(safePath, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (error) {
      console.error("[uploadMarketListingImage]", error);
      if (error.message.toLowerCase().includes("bucket")) {
        return {
          ok: false,
          message: "Supabase Storage에 'marine-listings' 버킷이 아직 생성되지 않았습니다. 안내된 SQL을 먼저 실행해 주세요.",
        };
      }
      return { ok: false, message: `사진 업로드 실패: ${error.message}` };
    }

    const { data: publicData } = supabase.storage.from(BUCKET_NAME).getPublicUrl(safePath);
    return { ok: true, url: publicData.publicUrl };
  } catch (err) {
    console.error("[uploadMarketListingImage:catch]", err);
    return { ok: false, message: "사진 전송 중 오류가 발생했습니다. 다시 시도해 주세요." };
  }
}
