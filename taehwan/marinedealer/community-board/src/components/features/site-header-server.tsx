import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentUserProfile } from "@/lib/current-user-profile";
import { SiteHeader } from "@/components/features/site-header";

export async function SiteHeaderServer() {
  await connection();
  const user = await getCurrentUserProfile();
  return <Suspense fallback={<div className="h-16 border-b border-slate-200 bg-white" />}>
        <SiteHeader user={user} />
      </Suspense>;
}
