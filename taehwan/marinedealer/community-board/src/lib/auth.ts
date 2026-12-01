import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * 지금 로그인한 사람의 id. 로그인 안 했으면 null.
 * Supabase Auth의 user.id를 Prisma User.id로 그대로 씀.
 * getSession()이 아니라 getUser()를 써서 토큰을 Supabase 서버에서 다시 확인함.
 */
export async function getCurrentUserId(): Promise<string | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user.id;
}
