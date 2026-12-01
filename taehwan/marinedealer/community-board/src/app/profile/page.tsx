import { connection } from "next/server";
import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { ProfileManager } from "@/components/features/profile/profile-manager";

export const metadata: Metadata = { title: "내 정보 · 인증 마린딜러 설정" };

async function ProfileContent() {
  await connection();
  const userId = await getCurrentUserId();

  if (!userId) {
    return (
      <div className="space-y-4 rounded-2xl border border-slate-300 bg-white p-8 text-center">
        <h1 className="text-2xl font-extrabold text-navy">로그인 후 내 정보를 관리할 수 있습니다</h1>
        <p className="text-base text-slate-700">
          활동 닉네임 변경 및 인증 마린딜러 신청은 회원 로그인 후 이용 가능합니다.
        </p>
        <Link
          href="/login"
          className="inline-flex min-h-[52px] items-center justify-center rounded-xl bg-navy px-8 text-base font-bold text-white"
        >
          로그인 / 회원가입 하러 가기
        </Link>
      </div>
    );
  }

  const user = await prisma.user.upsert({
    where: { id: userId },
    create: {
      id: userId,
      nickname: `선주${userId.slice(0, 4)}`,
    },
    update: {},
  });

  return (
    <ProfileManager
      profile={{
        id: user.id,
        nickname: user.nickname,
        activeRegion: user.activeRegion,
        phone: user.phone,
        isVerifiedDealer: user.isVerifiedDealer,
        dealerStatus: user.dealerStatus,
        companyName: user.companyName,
        businessRegNo: user.businessRegNo,
        dealerSpecialty: user.dealerSpecialty,
        businessLicenseUrl: user.businessLicenseUrl,
      }}
    />
  );
}

export default function ProfilePage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6">
      <Suspense fallback={<p className="py-12 text-center text-base text-slate-600">내 정보를 불러오는 중…</p>}>
        <ProfileContent />
      </Suspense>
    </main>
  );
}
