import { connection } from "next/server";
import { DealerOnboardingBanner } from "@/components/features/market/dealer-onboarding-banner";
import { Suspense } from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { MarineMarketBrowser } from "@/components/features/market/marine-market-browser";
import {
  CURATED_SAMPLE_LISTINGS,
  isVesselType,
  type MarketListingCardItem,
} from "@/types/market";

export const metadata: Metadata = { title: "수상레저 매물장터" };

async function MarketContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const params = await searchParams;
  const rawType = Array.isArray(params.type) ? params.type[0] : params.type;
  const initialType = isVesselType(rawType) ? rawType : null;

  let dbItems: MarketListingCardItem[] = [];
  try {
    const rows = await prisma.marketListing.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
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

    dbItems = rows.map((r) => ({
      id: r.id,
      title: r.title,
      vesselType: r.vesselType,
      manufacturer: r.manufacturer,
      modelYear: r.modelYear,
      lengthFt: r.lengthFt,
      engineSpec: r.engineSpec,
      engineHours: r.engineHours,
      marinaLocation: r.marinaLocation,
      priceManwon: r.priceManwon,
      sellerType: r.sellerType,
      hasRegistryDoc: r.hasRegistryDoc,
      hasInspectionDoc: r.hasInspectionDoc,
      hasTrailer: r.hasTrailer,
      imageUrls: r.imageUrls,
      description: r.description,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
      author: r.author,
    }));
  } catch {
    dbItems = [];
  }

  return (
    <>
      <DealerOnboardingBanner />
      <MarineMarketBrowser listings={[...dbItems, ...CURATED_SAMPLE_LISTINGS]} initialType={initialType} />
    </>
  );;
}

export default function MarketPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6">
      <Suspense fallback={<p className="py-12 text-center text-base text-slate-600">매물 정보를 불러오는 중…</p>}>
        <MarketContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
