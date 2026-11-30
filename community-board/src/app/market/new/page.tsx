import { connection } from "next/server";
import { BrokerDisclaimer } from "@/components/features/market/broker-disclaimer";
import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, FileText } from "lucide-react";
import { getCurrentUserId } from "@/lib/auth";
import { NewListingForm } from "@/components/features/market/new-listing-form";

export const metadata: Metadata = { title: "내 배 팔기 · 매물 등록" };

async function ListingFormWrapper() {
  await connection();
  const userId = await getCurrentUserId();
  return <NewListingForm loggedIn={Boolean(userId)} />;
}

export default function NewMarketListingPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/market"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-base font-bold text-slate-800 hover:bg-slate-50"
        >
          <ArrowLeft className="size-4" aria-hidden />
          매물장터로 돌아가기
        </Link>

        <Link
          href="/support#registry"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-navy/30 bg-[#FAF9F6] px-4 text-sm font-bold text-navy hover:bg-slate-100"
        >
          <FileText className="size-4 text-amber-600" aria-hidden />
          등록 전 선박원부·서류 안내 보기
        </Link>
      </div>

      <div>
        <h1 className="text-2xl font-extrabold text-navy">내 배 팔기 · 수상레저 매물 등록</h1>
        <p className="mt-1 text-base text-slate-700">
          실물 사진과 연식, 피트(ft), 엔진 가동시간, 서류 보유 여부를 차례대로 입력해 주세요.
        </p>
      </div>

      <Suspense fallback={<p className="py-10 text-center text-base text-slate-600">등록 화면 준비 중…</p>}>
        <ListingFormWrapper />
      </Suspense>
          <BrokerDisclaimer />
    </main>
  );
}
