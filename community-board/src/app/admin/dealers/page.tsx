import { connection } from "next/server";
import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, BadgeCheck, Building2, FileText, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getAdminAuthStatus } from "@/lib/admin";
import { DealerReviewActions } from "@/components/features/profile/dealer-review-actions";

export const metadata: Metadata = { title: "운영자 인증 마린딜러 심사함" };

function isSafeHttpUrl(raw: string | null): raw is string {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

async function DealerApplicationsList() {
  await connection();
  const { isAdmin } = await getAdminAuthStatus();

  if (!isAdmin) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center space-y-3">
        <p className="text-lg font-extrabold text-rose-800">관리자 전용 페이지입니다.</p>
        <p className="text-sm text-rose-700">
          인증 마린딜러 심사함은 운영자 권한이 확인된 계정만 조회할 수 있습니다.
        </p>
        <Link
          href="/profile"
          className="mt-2 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-navy px-5 text-sm font-bold text-white"
        >
          내 정보 페이지로 돌아가기
        </Link>
      </div>
    );
  }

  const candidates = await prisma.user.findMany({
    where: {
      OR: [
        { dealerStatus: { not: "NONE" } },
        { isVerifiedDealer: true },
      ],
    },
    select: {
      id: true,
      nickname: true,
      companyName: true,
      businessRegNo: true,
      dealerSpecialty: true,
      businessLicenseUrl: true,
      dealerStatus: true,
      isVerifiedDealer: true,
      activeRegion: true,
      phone: true,
    },
    orderBy: { dealerAppliedAt: "desc" },
  });

  if (candidates.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-300 bg-white p-10 text-center">
        <p className="text-lg font-bold text-slate-800">아직 접수된 인증딜러 신청 내역이 없습니다.</p>
        <p className="mt-1 text-base text-slate-600">
          내 정보(/profile) 화면에서 사업자 정보를 입력해 심사 신청을 테스트해 보실 수 있습니다.
        </p>
        <Link
          href="/profile"
          className="mt-4 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-navy px-6 text-base font-bold text-white"
        >
          내 정보 · 딜러 신청 화면으로 이동
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {candidates.map((u) => {
        const safeLicense = isSafeHttpUrl(u.businessLicenseUrl) ? u.businessLicenseUrl : null;
        return (
          <article
            key={u.id}
            className="rounded-2xl border border-slate-300 bg-white p-6 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xl font-extrabold text-navy">
                    {u.companyName || "(상호 미입력)"}
                  </span>
                  {u.isVerifiedDealer ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-navy px-2.5 py-1 text-xs font-extrabold text-white">
                      <BadgeCheck className="size-3.5 text-amber-300" />
                      인증 완료
                    </span>
                  ) : (
                    <span className="rounded-md bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-900">
                      상태: {u.dealerStatus}
                    </span>
                  )}
                </div>
                <p className="text-sm font-semibold text-slate-700">
                  신청 회원: {u.nickname} · 사업자번호: {u.businessRegNo || "미입력"} · 연락처: {u.phone || "미입력"}
                </p>
                <p className="text-sm text-slate-600">
                  전문 분야: {u.dealerSpecialty || "미입력"} · 주 활동 해역: {u.activeRegion || "미입력"}
                </p>
              </div>

              <DealerReviewActions
                targetUserId={u.id}
                isVerifiedDealer={u.isVerifiedDealer}
              />
            </div>

            {safeLicense ? (
              <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-3">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-slate-600">
                  <FileText className="size-4 text-navy" />
                  제출된 사업자등록증 증빙 사본
                </p>
                <a href={safeLicense} target="_blank" rel="noreferrer">
                  <img
                    src={safeLicense}
                    alt={`${u.companyName ?? "딜러"} 사업자등록증`}
                    className="max-h-64 w-auto rounded-lg border border-slate-300 bg-white object-contain"
                  />
                </a>
              </div>
            ) : (
              <p className="rounded-xl bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-600">
                첨부된 사업자등록증 이미지가 없습니다. 유선 또는 현장 확인 후 승인해 주세요.
              </p>
            )}
          </article>
        );
      })}
    </div>
  );
}

export default function AdminDealersPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6 space-y-5">
      <Link
        href="/profile"
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-base font-bold text-slate-800 hover:bg-slate-50"
      >
        <ArrowLeft className="size-4" aria-hidden />
        내 정보 페이지로 돌아가기
      </Link>

      <section className="rounded-2xl border border-navy/20 bg-navy p-6 text-white">
        <div className="flex items-center gap-2 text-amber-300 text-sm font-bold">
          <ShieldCheck className="size-4" />
          <span>운영자 검증 시스템</span>
        </div>
        <h1 className="mt-1 flex items-center gap-2 text-2xl font-extrabold">
          <Building2 className="size-6" />
          인증 마린딜러 신청 · 사업자 심사함
        </h1>
        <p className="mt-1 text-sm text-slate-200">
          사업자등록증 업태·종목 및 오프라인 마리나·정비소 실체를 확인한 뒤 승인하면 즉시 공식 배지가 부여됩니다.
        </p>
      </section>

      <Suspense fallback={<p className="py-12 text-center text-base text-slate-600">심사 목록 불러오는 중…</p>}>
        <DealerApplicationsList />
      </Suspense>
    </main>
  );
}
