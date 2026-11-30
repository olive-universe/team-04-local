import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";

export async function getAdminAuthStatus() {
  const userId = await getCurrentUserId();
  if (!userId) return { isAdmin: false, userId: null };
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { isAdmin: true },
  });
  return { isAdmin: Boolean(user?.isAdmin), userId };
}
