import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type HeaderUserProfile = {
  id: string;
  email: string | null;
  nickname: string;
  isAdmin: boolean;
  isVerifiedDealer: boolean;
  companyName: string | null;
};

function isAllowedAdminEmail(email: string | null): boolean {
  if (!email) return false;
  const raw = process.env.ADMIN_EMAILS || process.env.ADMIN_EMAIL || "";
  const allowed = raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email.trim().toLowerCase());
}

export async function getCurrentUserProfile(): Promise<HeaderUserProfile | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return null;

    const email = user.email ?? null;
    const adminByEnv = isAllowedAdminEmail(email);

    const dbUser = await prisma.user.upsert({
      where: { id: user.id },
      create: {
        id: user.id,
        nickname: `선주${user.id.slice(0, 4)}`,
        isAdmin: adminByEnv,
      },
      update: adminByEnv ? { isAdmin: true } : {},
    });

    return {
      id: dbUser.id,
      email,
      nickname: dbUser.nickname,
      isAdmin: dbUser.isAdmin || adminByEnv,
      isVerifiedDealer: dbUser.isVerifiedDealer,
      companyName: dbUser.companyName,
    };
  } catch {
    return null;
  }
}
