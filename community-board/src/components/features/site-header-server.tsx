import { connection } from "next/server";
import { getCurrentUserProfile } from "@/lib/current-user-profile";
import { SiteHeader } from "@/components/features/site-header";

export async function SiteHeaderServer() {
  await connection();
  const user = await getCurrentUserProfile();
  return <SiteHeader user={user} />;
}
