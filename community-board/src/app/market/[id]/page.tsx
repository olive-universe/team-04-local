import { BrokerDisclaimer } from "@/components/features/market/broker-disclaimer";
import { JapanImportCard } from "@/components/features/board/japan-import-calculator";
import { getCurrentUserProfile } from "@/lib/current-user-profile";
import { ListingManageAndInquiry } from "@/components/features/market/listing-manage-and-inquiry";
import { AuthorBadges } from "@/components/features/author-badges";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Anchor,
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  FileCheck2,
  MessageSquareText,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ListingPhotoGallery } from "@/components/features/market/listing-photo-gallery";
import {
  CURATED_SAMPLE_LISTINGS,
  formatManwon,
  vesselTypeLabel,
  type MarketListingCardItem,
} from "@/types/market";

const dateFmt = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

async function ListingDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let item: MarketListingCardItem | null =
    CURATED_SAMPLE_LISTINGS.find((sample) => sample.id === id) ?? null;

  if (!item) {
    const dbRow = await prisma.marketListing.findUnique({
      where: { id },
      include: {
        author: {
          select: {
            nickname: true,
            isAdmin: true,
            isVerifiedDealer: true,
            companyName: true,
            dealerSpecialty: true,
          },
        },
      },
    });

    if (dbRow) {
      item = {
        id: dbRow.id,
        title: dbRow.title,
        vesselType: dbRow.vesselType,
        manufacturer: dbRow.manufacturer,
        modelYear: dbRow.modelYear,
        lengthFt: dbRow.lengthFt,
        engineSpec: dbRow.engineSpec,
        engineHours: dbRow.engineHours,
        marinaLocation: dbRow.marinaLocation,
        priceManwon: dbRow.priceManwon,
        sellerType: dbRow.sellerType,
        hasRegistryDoc: dbRow.hasRegistryDoc,
        hasInspectionDoc: dbRow.hasInspectionDoc,
        hasTrailer: dbRow.hasTrailer,
        imageUrls: dbRow.imageUrls,
        description: dbRow.description,
        status: dbRow.status,
        createdAt: dateFmt.format(dbRow.createdAt),
        author: dbRow.author,
      };
    }
  } else {
    item = { ...item, createdAt: dateFmt.format(new Date(item.createdAt)) };
  }

  if (!item) notFound();

  const specs = [
    { label: "선박 종류", value: vesselTypeLabel(item.vesselType) },
    { label: "제조사 (조선소)", value: item.manufacturer },
    { label: "진수 연식", value: `${item.modelYear}년식` },
    { label: "선체 길이", value: `${item.lengthFt} ft (피트)` },
    { label: "엔진 사양", value: item.engineSpec },
    { label: "엔진 가동시간", value: `${item.engineHours.toLocaleString("ko-KR")} 시간` },
    { label: "계류 · 보관 위치", value: item.marinaLocation },
    { label: "트레일러 포함 여부", value: item.hasTrailer ? "트레일러 포함" : "미포함 (선체 단독)" },
  ];

  return (
    <div className="space-y-6">
      {/* 상단 요약 헤더 & 가격 카드 */}
      <section className="rounded-2xl border border-slate-300 bg-white p-6 sm:p-8">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-navy px-3 py-1 text-sm font-bold text-white">
            {vesselTypeLabel(item.vesselType)}
          </span>
          {item.author.isVerifiedDealer ? (
            <span className="inline-flex items-center gap-1 rounded-md border border-navy/25 bg-slate-100 px-3 py-1 text-sm font-extrabold text-navy">
              <BadgeCheck className="size-4 text-navy" aria-hidden />
              {item.author.companyName || "인증 마린딜러"} 검증 매물
            </span>
          ) : (
            <span className="rounded-md border border-slate-300 bg-ivory px-3 py-1 text-sm font-bold text-slate-800">
              개인 선주 직거래
            </span>
          )}
          <span className="text-sm text-slate-500">등록일 {item.createdAt}</span>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <h1 className="max-w-3xl text-2xl font-extrabold leading-snug text-navy sm:text-3xl">
            {item.title}
          </h1>
          <div className="rounded-xl bg-navy px-5 py-3 text-right text-white">
            <p className="text-xs font-semibold text-slate-300">희망 매매 가격</p>
            <p className="text-2xl font-extrabold tabular-nums text-amber-300 sm:text-3xl">
              {formatManwon(item.priceManwon)}
            </p>
          </div>
        </div>

        {/* 실물 사진 대형 갤러리 */}
        <div className="mt-6">
          <ListingPhotoGallery
            title={item.title}
            imageUrls={item.imageUrls}
            fallbackText={`${item.manufacturer} · ${item.modelYear}년식 · ${item.lengthFt}ft`}
          />
        </div>
      </section>

      {/* 선박 제원표 & 서류 검증 상태 */}
      <section className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-2xl border border-slate-300 bg-white p-6">
          <h2 className="mb-4 text-xl font-extrabold text-navy">선박 핵심 제원표</h2>
          <dl className="divide-y divide-slate-200 border-y border-slate-200">
            {specs.map((row) => (
              <div key={row.label} className="grid grid-cols-[140px_1fr] gap-3 py-3 text-base">
                <dt className="font-bold text-slate-600">{row.label}</dt>
                <dd className="font-extrabold text-slate-950">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="space-y-6">
          {/* 서류 검증 상태 */}
          <div className="rounded-2xl border border-slate-300 bg-white p-6 space-y-4">
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-navy">
              <ShieldCheck className="size-6 text-brass" aria-hidden />
              법적 서류 보유 현황
            </h2>

            <ul className="space-y-3 text-base">
              <li className="flex items-center justify-between rounded-xl border border-slate-200 bg-ivory p-3.5">
                <span className="font-bold text-slate-800">동력수상레저기구 등록원부</span>
                {item.hasRegistryDoc ? (
                  <span className="inline-flex items-center gap-1 font-extrabold text-emerald-800">
                    <CheckCircle2 className="size-5 text-emerald-700" />
                    보유 확인
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-bold text-slate-500">
                    <XCircle className="size-5" />
                    미확인
                  </span>
                )}
              </li>

              <li className="flex items-center justify-between rounded-xl border border-slate-200 bg-ivory p-3.5">
                <span className="font-bold text-slate-800">선박검사증서 유효 여부</span>
                {item.hasInspectionDoc ? (
                  <span className="inline-flex items-center gap-1 font-extrabold text-emerald-800">
                    <CheckCircle2 className="size-5 text-emerald-700" />
                    증서 보유
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-bold text-slate-500">
                    <XCircle className="size-5" />
                    미확인
                  </span>
                )}
              </li>
            </ul>

            <Link
              href="/support#registry"
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-navy hover:bg-slate-50"
            >
              <FileCheck2 className="size-4 text-brass" aria-hidden />
              <span>잔금 전 등록원부 · 압류 확인 방법 보기</span>
            </Link>
          </div>

          {/* 판매자 · 인증딜러 정보 */}
          <div className="rounded-2xl border border-navy/25 bg-ivory p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-xl bg-navy text-white">
                <Anchor className="size-6 text-amber-300" aria-hidden />
              </div>
              <div>
                <p className="text-lg font-extrabold text-navy"><AuthorBadges author={item.author} /></p>
                <p className="text-sm font-semibold text-slate-700">
                  {item.author.isVerifiedDealer
                    ? `${item.author.companyName || "인증 마린딜러"} · ${item.author.dealerSpecialty || "수상레저 전문"}`
                    : "개인 선주 회원"}
                </p>
              </div>
            </div>

            <div className="grid gap-2.5">
              <Link
                href="/board?c=prepurchase"
                className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-navy px-4 text-base font-bold text-white hover:opacity-95"
              >
                <MessageSquareText className="size-5" aria-hidden />
                <span>동급 선박 시세 · 검수 의견 묻기</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 판매자 상세 설명 */}
      <section className="rounded-2xl border border-slate-300 bg-white p-6 sm:p-8">
        <h2 className="mb-4 text-xl font-extrabold text-navy">선체 상태 및 정비 이력 상세 설명</h2>
        <div className="whitespace-pre-wrap break-words text-base leading-relaxed text-slate-900 sm:text-lg">
          {item.description}
        </div>
      </section>
    </div>
  );
}

export default function MarketListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6">
      <Link
        href="/market"
        className="mb-4 inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-base font-bold text-slate-800 hover:bg-slate-50"
      >
        <ArrowLeft className="size-4" aria-hidden />
        <span>매물장터 목록으로 돌아가기</span>
      </Link>

      <Suspense fallback={<p className="py-16 text-center text-base text-slate-600">매물 상세 정보를 불러오는 중…</p>}>
        <ListingDetailContent params={params} />
      </Suspense>
          <ListingManageAndInquiry
        listingId={listing.id}
        status={listing.status}
        canManage={canManage}
        defaultSenderName={currentUser?.nickname ?? ""}
        inquiries={inquiries}
      />
    
      {(() => {
        const rawText = `${typeof listing !== "undefined" ? (listing?.title ?? "") + " " + (listing?.location ?? "") + " " + (listing?.description ?? "") : ""}`;
        const isJapan = /\[일본배 매물\]|일본\s*현지|직수입/i.test(rawText);
        const yenMatch = rawText.match(/(\d{2,5})\s*만\s*엔/);
        const ftMatch = rawText.match(/(\d{2})\s*(?:ft|피트)/i);
        return (
          <>
            {isJapan && (
              <JapanImportCard
                priceManYen={yenMatch ? Number(yenMatch[1]) : 350}
                lengthFt={ftMatch ? Number(ftMatch[1]) : 26}
              />
            )}
            <BrokerDisclaimer isJapanImport={isJapan} />
          </>
        );
      })()}

    </main>
  );
}
