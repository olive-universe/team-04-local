import { connection } from "next/server";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Anchor,
  ArrowLeft,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Compass,
  FileCheck2,
  Gauge,
  MapPin,
  MessageSquareText,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getAdminAuthStatus } from "@/lib/admin";
import { ReportButton } from "@/components/features/report-button";
import { SellerInquiryInbox, type SellerInquiryItem } from "@/components/features/market/seller-inquiry-inbox";
import { MyInquiries, type MyInquiryItem } from "@/components/features/market/my-inquiries";
import { DealNextSteps } from "@/components/features/market/deal-next-steps";
import { ListingOwnerPanel } from "@/components/features/market/listing-owner-panel";
import { ListingPhotoGallery } from "@/components/features/market/listing-photo-gallery";
import { MarketDetailTabs } from "@/components/features/market/market-detail-tabs";
import { JapanImportEscrowTimeline } from "@/components/features/market/japan-import-escrow-timeline";
import { SafeMarketInquiryBox } from "@/components/features/market/safe-market-inquiry-box";
import { AuthorBadges } from "@/components/features/author-badges";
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

/** 거래 단계 타임라인은 숨김. true로 바꾸면 다시 보임 */
const SHOW_STEP_TIMELINE = false;

const dateTimeFmt = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function isJapanListing(item: MarketListingCardItem): boolean {
  const combined = `${item.title ?? ""} ${item.marinaLocation ?? ""}`;
  return (
    combined.includes("[일본") ||
    combined.includes("일본") ||
    combined.includes("요코하마") ||
    combined.includes("후쿠오카") ||
    combined.includes("오사카") ||
    combined.includes("야마하 현지")
  );
}

function estimateJpyMan(priceManwon: number): number {
  if (!priceManwon || priceManwon <= 0) return 0;
  return Math.round((priceManwon * 100) / 910);
}

async function ListingDetailContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;

  const { isAdmin, userId } = await getAdminAuthStatus();
  let dbAuthorId: string | null = null;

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
      dbAuthorId = dbRow.authorId;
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

  // 문의함: 매물 등록자·관리자는 받은 문의 전체, 로그인한 구매자는 내가 보낸 문의만 서버에서 읽음
  let sellerInquiries: SellerInquiryItem[] = [];
  let myInquiries: MyInquiryItem[] = [];
  const canManage = dbAuthorId !== null && Boolean(userId) && (isAdmin || userId === dbAuthorId);
  if (dbAuthorId !== null && userId) {
    if (canManage) {
      const rows = await prisma.marketInquiry.findMany({
        where: { listingId: item.id },
        orderBy: { createdAt: "desc" },
        take: 100,
      });
      sellerInquiries = rows.map((q) => ({
        id: q.id,
        senderName: q.senderName,
        senderPhoneMasked: q.senderPhone,
        inquiryType: q.inquiryType,
        message: q.message,
        createdAtLabel: dateTimeFmt.format(q.createdAt),
        reply: q.reply,
        repliedAtLabel: q.repliedAt ? dateTimeFmt.format(q.repliedAt) : null,
      }));
    }
    const mine = await prisma.marketInquiry.findMany({
      where: { listingId: item.id, senderId: userId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    myInquiries = mine.map((q) => ({
      id: q.id,
      inquiryType: q.inquiryType,
      message: q.message,
      createdAtLabel: dateTimeFmt.format(q.createdAt),
      reply: q.reply,
      repliedAtLabel: q.repliedAt ? dateTimeFmt.format(q.repliedAt) : null,
    }));
  }

  const isJapan = isJapanListing(item);
  const jpyMan = isJapan ? estimateJpyMan(item.priceManwon) : 0;
  const isVerifiedDealer =
    Boolean(item.author?.isVerifiedDealer) || item.sellerType === "DEALER";

  const quickHighlights = [
    {
      label: "연식 · 전장",
      value: `${item.modelYear}년식 · ${item.lengthFt}ft`,
      sub: item.manufacturer || "제조사 확인 중",
      icon: Calendar,
    },
    {
      label: "엔진 사양",
      value: item.engineSpec || "사양 문의",
      sub: isJapan ? "일본 현지 점검 대상" : "국내 운용 사양",
      icon: Compass,
    },
    {
      label: "엔진 가동시간",
      value: `${item.engineHours.toLocaleString("ko-KR")} hr`,
      sub: item.hasTrailer ? "트레일러 포함" : "선체 단독 기준",
      icon: Gauge,
    },
    {
      label: "계류 · 보관 위치",
      value: item.marinaLocation || "계류지 문의",
      sub: isJapan ? "현지 검수 · 수출 선적" : "국내 계류 · 시운전 가능",
      icon: MapPin,
    },
  ];

  const specs = [
    { label: "선박 종류", value: vesselTypeLabel(item.vesselType) },
    { label: "제조사 (조선소)", value: item.manufacturer },
    { label: "진수 연식", value: `${item.modelYear}년식` },
    { label: "선체 길이", value: `${item.lengthFt} ft (피트)` },
    { label: "엔진 사양", value: item.engineSpec },
    { label: "엔진 가동시간", value: `${item.engineHours.toLocaleString("ko-KR")} 시간` },
    { label: "계류 · 보관 위치", value: item.marinaLocation },
    {
      label: "트레일러 포함 여부",
      value: item.hasTrailer ? "트레일러 포함" : "미포함 (선체 단독)",
    },
  ];

  return (
    <div className="space-y-6">
      {/* 상단 요약 헤더 · 가격 카드 · 4칸 핵심 스펙 */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        {/* 상단 배지 행 */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-navy px-3 py-1 text-xs font-extrabold text-white">
              {vesselTypeLabel(item.vesselType)}
            </span>
            {isJapan ? (
              <span className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-extrabold text-white">
                🇯🇵 일본 직수입 오더
              </span>
            ) : (
              <span className="rounded-lg bg-slate-800 px-3 py-1 text-xs font-extrabold text-white">
                🇰🇷 국내 즉시출항
              </span>
            )}
            {isVerifiedDealer ? (
              <span className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-extrabold text-indigo-800">
                <BadgeCheck className="size-4 text-indigo-700" aria-hidden />
                {item.author?.companyName || "인증 마린딜러"} 검증 매물
              </span>
            ) : (
              <span className="rounded-lg border border-slate-200 bg-ivory px-3 py-1 text-xs font-bold text-slate-700">
                개인 선주 직거래
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">등록일 {item.createdAt}</span>
            {dbAuthorId !== null && (
              <ReportButton
                targetType="LISTING"
                targetId={item.id}
                loggedIn={Boolean(userId)}
                isOwn={userId === dbAuthorId}
              />
            )}
          </div>
        </div>

        {/* 제목 & 가격 강조 카드 */}
        <div className="mt-4 flex flex-col justify-between gap-5 border-b border-slate-200 pb-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl space-y-2">
            <h1 className="text-2xl font-black leading-snug tracking-tight text-slate-950 sm:text-3xl">
              {item.title}
            </h1>
            <p className="text-xs font-medium text-slate-500 sm:text-sm">
              {item.manufacturer} · {item.modelYear}년식 · {item.lengthFt}ft · {item.marinaLocation}
            </p>
          </div>

          <div className="shrink-0 rounded-2xl bg-navy px-5 py-4 text-left text-white shadow-xs sm:min-w-[240px] lg:text-right">
            <p className="text-[11px] font-bold tracking-wide text-slate-300">
              {isJapan ? "일본 현지 기준가 (관세·물류 별도)" : "희망 매매 가격"}
            </p>
            <p className="mt-0.5 text-2xl font-black tabular-nums text-amber-300 sm:text-3xl">
              {formatManwon(item.priceManwon)}
            </p>
            {isJapan && jpyMan > 0 && (
              <p className="mt-1 text-[11px] font-bold text-amber-200/90">
                추정 현지 출품가 약 ¥{jpyMan.toLocaleString()}만 엔 (예시 환율 가정: 100엔=910원)
              </p>
            )}
          </div>
        </div>

        {/* 4칸 핵심 스펙 요약 그리드 */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {quickHighlights.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 transition hover:border-blue-200 hover:bg-blue-50/30"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-500">
                  <span>{card.label}</span>
                  <Icon className="size-4 text-slate-400" aria-hidden />
                </div>
                <p className="mt-1.5 truncate text-sm font-extrabold text-slate-900">
                  {card.value}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-slate-500">{card.sub}</p>
              </div>
            );
          })}
        </div>

        {/* 실물 사진 대형 갤러리 */}
        <div className="mt-6">
          <ListingPhotoGallery
            title={item.title}
            imageUrls={item.imageUrls}
            credit={item.imageCredit}
            fallbackText={`${item.manufacturer} · ${item.modelYear}년식 · ${item.lengthFt}ft`}
          />
        </div>
      </section>

      {/* 선박 제원표 & 서류 검증 상태 */}
      <section className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="mb-4 text-lg font-extrabold text-navy sm:text-xl">선박 핵심 제원표</h2>
          <dl className="divide-y divide-slate-200 border-y border-slate-200">
            {specs.map((row) => (
              <div key={row.label} className="grid grid-cols-[135px_1fr] gap-3 py-3 text-sm sm:text-base">
                <dt className="font-bold text-slate-600">{row.label}</dt>
                <dd className="font-extrabold text-slate-950">{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="space-y-6">
          {/* 서류 검증 상태 */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-navy sm:text-xl">
              <ShieldCheck className="size-5 text-brass" aria-hidden />
              서류 보유 여부 (판매자 기재)
            </h2>
            <p className="text-sm text-slate-600">
              판매자가 등록할 때 체크한 내용입니다. 마린딜러는 서류를 확인하지 않으니 계약 전에 직접 확인하세요.
            </p>

            <ul className="space-y-3 text-sm sm:text-base">
              <li className="flex items-center justify-between rounded-xl border border-slate-200 bg-ivory p-3.5">
                <span className="font-bold text-slate-800">동력수상레저기구 등록원부</span>
                {item.hasRegistryDoc ? (
                  <span className="inline-flex items-center gap-1 font-extrabold text-emerald-800">
                    <CheckCircle2 className="size-5 text-emerald-700" />
                    보유한다고 기재
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-bold text-slate-500">
                    <XCircle className="size-5" />
                    미기재
                  </span>
                )}
              </li>

              <li className="flex items-center justify-between rounded-xl border border-slate-200 bg-ivory p-3.5">
                <span className="font-bold text-slate-800">선박검사증서</span>
                {item.hasInspectionDoc ? (
                  <span className="inline-flex items-center gap-1 font-extrabold text-emerald-800">
                    <CheckCircle2 className="size-5 text-emerald-700" />
                    보유한다고 기재
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-bold text-slate-500">
                    <XCircle className="size-5" />
                    미기재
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
          <div className="space-y-4 rounded-2xl border border-navy/25 bg-ivory p-6 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-xl bg-navy text-white">
                <Anchor className="size-6 text-amber-300" aria-hidden />
              </div>
              <div>
                <p className="text-base font-extrabold text-navy sm:text-lg">
                  <AuthorBadges author={item.author} />
                </p>
                <p className="text-xs font-semibold text-slate-700 sm:text-sm">
                  {item.author?.isVerifiedDealer
                    ? `${item.author.companyName || "인증 마린딜러"} · ${item.author.dealerSpecialty || "수상레저 전문"}`
                    : "개인 선주 회원"}
                </p>
              </div>
            </div>

            <div className="grid gap-2.5">
              <Link
                href="/board?c=prepurchase"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-navy px-4 text-sm font-bold text-white hover:opacity-95 sm:text-base"
              >
                <MessageSquareText className="size-5" aria-hidden />
                <span>동급 선박 시세 · 검수 의견 묻기</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 판매자 상세 설명 */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="mb-4 text-lg font-extrabold text-navy sm:text-xl">
          선체 상태 및 정비 이력 상세 설명
        </h2>
        <div className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-900 sm:text-base">
          {item.description}
        </div>
      </section>

      {/* 직수입 원가 계산기 · 실사 리포트 · 정비 장부 탭 */}
      <MarketDetailTabs
        listingId={item.id}
        title={item.title}
        priceManwon={item.priceManwon}
        marinaLocation={item.marinaLocation}
        engineSpec={item.engineSpec}
        engineHours={item.engineHours}
      />

      {/* 거래 단계 타임라인: 거래 안내 카드·체크리스트·/guide와 내용이 겹쳐 숨김(2026-11-30 기능 줄이기) */}
      {SHOW_STEP_TIMELINE && (
        <JapanImportEscrowTimeline
          title={item.title}
          marinaLocation={item.marinaLocation}
          priceManwon={item.priceManwon}
        />
      )}

      {/* 판매자·운영자: 받은 문의와 답변 / 구매자: 내가 보낸 문의와 받은 답변 */}
      {canManage && (
        <ListingOwnerPanel
          listingId={item.id}
          status={item.status ?? "AVAILABLE"}
          isAdmin={isAdmin}
          initial={{
            title: item.title,
            description: item.description,
            priceManwon: item.priceManwon,
            engineHours: item.engineHours,
            marinaLocation: item.marinaLocation,
          }}
        />
      )}
      {canManage && <SellerInquiryInbox inquiries={sellerInquiries} />}
      <MyInquiries inquiries={myInquiries} />
      <DealNextSteps />

      {/* 플랫폼 내 1:1 안전 문의함 */}
      <SafeMarketInquiryBox
        listingId={item.id}
        listingTitle={item.title}
        dealerName={item.author?.nickname}
      />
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
        className="mb-4 inline-flex min-h-[46px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-50"
      >
        <ArrowLeft className="size-4" aria-hidden />
        <span>매물장터 목록으로 돌아가기</span>
      </Link>

      <Suspense
        fallback={
          <p className="py-16 text-center text-base text-slate-600">
            매물 상세 정보를 불러오는 중…
          </p>
        }
      >
        <ListingDetailContent params={params} />
      </Suspense>

      {/* 선박 거래·직수입 법적 고지 및 필수 확인사항 */}
      <section className="mt-10 rounded-xl border border-slate-200 bg-slate-50 p-5 text-xs leading-relaxed text-slate-600">
        <div className="mb-2 flex items-center justify-between border-b border-slate-200 pb-2">
          <p className="font-bold text-slate-800">
            선박 거래·직수입 법적 고지 및 구매 전 필수 확인사항
          </p>
          <span className="text-[11px] text-slate-400">전자상거래법 제20조 준수 고지</span>
        </div>
        <ul className="list-disc space-y-1.5 pl-4">
          <li>
            <strong>통신판매중개자 지위 고지:</strong> 본 플랫폼은 선박 매물 광고 등록 시스템만을 제공하는 통신판매중개자이며 통신판매의 당사자가 아닙니다. 판매자가 직접 등록한 매물 정보, 제원, 거래 조건 및 계약 이행에 대한 모든 법적 책임은 판매자에게 있습니다.
          </li>
          <li>
            <strong>등록원부 및 권리관계 직접 확인:</strong> 계약 및 대금 지급 전 선박 유형에 따라 <strong>수상레저기구 등록원부·어선원부·선박등기부등본·선박안전검사증서</strong>를 직접 열람하여 <strong>근저당·압류 설정 여부, 어업허가 포함 여부, 침수·수리 이력</strong>을 반드시 확인하시기 바랍니다.
          </li>
          <li>
            <strong>선체식별번호(HIN) 및 엔진 실물 대조:</strong> 선체 외판에 각인된 <strong>선체식별번호(HIN)</strong> 및 엔진 제조번호가 등록서류와 일치하는지 실물 확인 후 거래하시기 바랍니다.
          </li>
          <li>
            <strong>일본 현지 계류(직수입) 매물 유의사항:</strong> 해외 계류 매물의 표시 금액은 현지 기준가이며, <strong>해상운송비·관세·부가가치세·통관수수료 및 국내 안전검사 비용</strong>이 별도 발생할 수 있습니다. 수입신고 명의자(납세의무자)와 국내 안전검사 불합격 시 처리 기준을 계약서 특약으로 반드시 명시하세요.
          </li>
          <li>
            <strong>계류 선석(마리나·어항) 승계 별도:</strong> 선박 소유권 이전과 마리나·어항 계류 선석 이용권은 별개이므로, 인수 전 해당 마리나 관리주체의 선석 승계 가능 여부를 별도로 확인하시기 바랍니다.
          </li>
        </ul>
      </section>
    </main>
  );
}
