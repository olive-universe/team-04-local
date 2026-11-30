/** 로그인 뒤 돌아갈 경로. 같은 사이트 안의 경로만 허용 (오픈 리다이렉트 방지). */
export function safeNextPath(raw: unknown, fallback = "/board"): string {
  if (typeof raw !== "string") return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return fallback;
  if (raw.length > 200) return fallback;
  return raw;
}

/**
 * 우리 Supabase Storage(marine-listings)에 이 사용자가 올린 사진 주소인지 확인.
 * 외부 이미지 주소나 남의 폴더 사진은 거부.
 */
export function isOwnStorageImageUrl(raw: string, userId: string): boolean {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base || raw.length > 500) return false;
  try {
    const url = new URL(raw);
    const origin = new URL(base).origin;
    if (url.origin !== origin) return false;
    return url.pathname.startsWith(`/storage/v1/object/public/marine-listings/${userId}/`);
  } catch {
    return false;
  }
}

/** 외부 참고 링크: https만, 길이 제한. */
export function isSafeHttpsUrl(raw: string): boolean {
  if (raw.length > 500) return false;
  try {
    return new URL(raw).protocol === "https:";
  } catch {
    return false;
  }
}
