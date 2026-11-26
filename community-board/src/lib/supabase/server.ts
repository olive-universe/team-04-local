import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

/** 서버(Server Component · Server Action)용 Supabase 클라이언트. 로그인 세션은 쿠키에서 읽음 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (toSet) => {
          try {
            toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Server Component 안에서는 쿠키를 못 씀 — 세션 갱신은 Server Action·Route Handler에서 일어남
          }
        },
      },
    },
  );
}
