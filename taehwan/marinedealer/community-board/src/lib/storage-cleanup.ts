import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const PUBLIC_IMAGE_PREFIX = "/storage/v1/object/public/marine-listings/";

/**
 * 삭제한 매물·게시글의 사진을 저장소에서도 지움 (실패해도 삭제 자체는 그대로 성공 처리).
 * 우리 저장소 주소만 대상으로 하며, 본인 폴더가 아닌 파일은 저장소 정책이 막음.
 */
export async function removeStorageImages(imageUrls: string[]): Promise<void> {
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
    if (error) console.error("[removeStorageImages]", error.message);
  } catch (err) {
    console.error("[removeStorageImages]", err);
  }
}
