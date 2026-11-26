"use client";
import { AuthorBadges } from "@/components/features/author-badges";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Anchor,
  ArrowRight,
  BadgeCheck,
  Camera,
  CheckCircle2,
  Compass,
  Gauge,
  MapPin,
  PlusCircle,
  ShieldCheck,
} from "lucide-react";
import { useFontScale } from "@/components/features/board/font-scale-provider";
import {
  formatManwon,
  VESSEL_TYPES,
  vesselTypeLabel,
  type MarketListingCardItem,
} from "@/types/market";

type Props = {
  listings: MarketListingCardItem[];
  initialType?: string | null;
};

export function MarineMarketBrowser({ listings, initialType = null }: Props) {
  const { isLarge } = useFontScale();
  const [selectedType, setSelectedType] = useState<string>(initialType || "ALL");
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [onlyDocsReady, setOnlyDocsReady] = useState(false);
  const [regionFilter, setRegionFilter] = useState<string>("ALL");

  const filtered = useMemo(() => {
    return listings.filter((item) => {
      if (selectedType !== "ALL" && item.vesselType !== selectedType) return false;
      if (onlyVerified && !item.author.isVerifiedDealer) return false;
      if (onlyDocsReady && (!item.hasRegistryDoc || !item.hasInspectionDoc)) return false;
      if (regionFilter !== "ALL" && !item.marinaLocation.includes(regionFilter)) return false;
      return true;
    });
  }, [listings, selectedType, onlyVerified, onlyDocsReady, regionFilter]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-navy/20 bg-navy p-6 text-white sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <p className="inline-flex items-center gap-1.5 rounded-md bg-white/10 px-3 py-1 text-xs font-bold tracking-wide text-amber-200">
              <ShieldCheck className="size-4" aria-hidden />
              허위 매물 차단 · 선박등록원부 및 검사증서 이력 공개
            </p>
            <h1 className="text-2xl font-extrabold leading-tight sm:text-3xl">
              검증된 수상레저 매물장터
            </h1>
            <p className={`leading-relaxed text-slate-200 ${isLarge ? "text-lg" : "text-base"}`}>
              실물 사진, 엔진 가동시간(hr), 계류 마리나, 서류 구비 여부를 투명하게 공개합니다.
              매물을 누르시면 큰 사진과 상세 제원표를 바로 보실 수 있습니다.
            </p>
          </div>

          <Link
            href="/market/new"
            className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-xl bg-brass px-6 text-base font-extrabold text-white shadow-sm transition-opacity hover:opacity-95"
          >
            <PlusCircle className="size-5" aria-hidden />
            <span>내 배 팔기 / 매물 등록</span>
          </Link>
        </div>
      </section>

      <section aria-label="매물 조건 선택" className="rounded-2xl border border-slate-300 bg-white p-5">
        <div className="mb-4">
          <h2 className="mb-2.5 text-sm font-extrabold text-slate-600">1. 선박 종류 선택</h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedType("ALL")}
              aria-pressed={selectedType === "ALL"}
              className={`min-h-[48px] rounded-xl border px-4 font-bold transition-colors ${
                isLarge ? "text-lg" : "text-base"
              } ${
                selectedType === "ALL"
                  ? "border-navy bg-navy text-white"
                  : "border-slate-300 bg-ivory text-slate-800 hover:border-navy"
              }`}
            >
              전체 선종
            </button>
            {VESSEL_TYPES.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelectedType(v.id)}
                aria-pressed={selectedType === v.id}
                className={`min-h-[48px] rounded-xl border px-4 font-bold transition-colors ${
                  isLarge ? "text-lg" : "text-base"
                } ${
                  selectedType === v.id
                    ? "border-navy bg-navy text-white"
                    : "border-slate-300 bg-ivory text-slate-800 hover:border-navy"
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 border-t border-slate-200 pt-4 sm:grid-cols-2">
          <div>
            <h2 className="mb-2 text-sm font-extrabold text-slate-600">2. 신뢰 · 서류 조건</h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setOnlyVerified((prev) => !prev)}
                aria-pressed={onlyVerified}
                className={`inline-flex min-h-[46px] items-center gap-1.5 rounded-xl border px-4 text-sm font-bold transition-colors ${
                  onlyVerified
                    ? "border-navy bg-navy text-white"
                    : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                }`}
              >
                <BadgeCheck className="size-4" aria-hidden />
                <span>인증딜러 매물만</span>
              </button>

              <button
                type="button"
                onClick={() => setOnlyDocsReady((prev) => !prev)}
                aria-pressed={onlyDocsReady}
                className={`inline-flex min-h-[46px] items-center gap-1.5 rounded-xl border px-4 text-sm font-bold transition-colors ${
                  onlyDocsReady
                    ? "border-navy bg-navy text-white"
                    : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                }`}
              >
                <CheckCircle2 className="size-4" aria-hidden />
                <span>등록원부·검사증서 완비</span>
              </button>
            </div>
          </div>

          <div>
            <h2 className="mb-2 text-sm font-extrabold text-slate-600">3. 계류 해역 선택</h2>
            <div className="flex flex-wrap gap-2">
              {[
                ["ALL", "전국 해역"],
                ["부산", "부산 · 동남권"],
                ["경남", "통영 · 경남"],
                ["경기", "화성 · 수도권"],
                ["제주", "제주"],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRegionFilter(key)}
                  aria-pressed={regionFilter === key}
                  className={`min-h-[46px] rounded-xl border px-3.5 text-sm font-bold transition-colors ${
                    regionFilter === key
                      ? "border-slate-800 bg-slate-800 text-white"
                      : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="flex items-center justify-between">
        <p className={`font-bold text-navy ${isLarge ? "text-xl" : "text-lg"}`}>
          확인 가능한 매물 총 <span className="tabular-nums text-brass">{filtered.length}척</span>
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-300 bg-white py-16 text-center">
          <p className={`font-bold text-slate-700 ${isLarge ? "text-xl" : "text-lg"}`}>
            선택하신 조건에 맞는 매물이 아직 없습니다.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedType("ALL");
              setOnlyVerified(false);
              setOnlyDocsReady(false);
              setRegionFilter("ALL");
            }}
            className="mt-4 min-h-[48px] rounded-xl bg-navy px-6 text-base font-bold text-white"
          >
            전체 매물 다시 보기
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const coverImage = item.imageUrls[0];
            return (
              <article
                key={item.id}
                className="overflow-hidden rounded-2xl border border-slate-300 bg-white transition-colors hover:border-navy"
              >
                <div className="grid md:grid-cols-[300px_1fr]">
                  {/* 좌측 대표 실물 사진 + 가격 박스 */}
                  <Link href={`/market/${item.id}`} className="group flex flex-col justify-between bg-navy text-white">
                    {coverImage ? (
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900">
                        <img
                          src={coverImage}
                          alt={item.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <span className="absolute left-3 top-3 rounded-md bg-navy/90 px-2.5 py-1 text-xs font-bold text-amber-200">
                          {vesselTypeLabel(item.vesselType)}
                        </span>
                        {item.imageUrls.length > 1 && (
                          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-md bg-black/75 px-2.5 py-1 text-xs font-bold text-white">
                            <Camera className="size-3.5" aria-hidden />
                            사진 {item.imageUrls.length}장
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="p-5 space-y-1.5">
                        <span className="inline-block rounded-md bg-white/15 px-2.5 py-1 text-xs font-bold text-amber-200">
                          {vesselTypeLabel(item.vesselType)}
                        </span>
                        <p className="text-xl font-extrabold">{item.manufacturer}</p>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 border-t border-white/15 px-5 py-3.5">
                      <div>
                        <p className="text-xs text-slate-300">
                          {item.modelYear}년식 · {item.lengthFt}ft
                        </p>
                        <p className="text-xl font-extrabold tabular-nums text-amber-300">
                          {formatManwon(item.priceManwon)}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold text-white group-hover:bg-white/20">
                        상세보기
                        <ArrowRight className="size-3.5" />
                      </span>
                    </div>
                  </Link>

                  {/* 우측 상세 스펙 및 서류 검증 상태 */}
                  <div className="flex flex-col justify-between p-5 sm:p-6">
                    <div>
                      <div className="mb-2.5 flex flex-wrap items-center gap-2">
                        {item.isSample && (
                          <span className="rounded-md border border-slate-300 bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                            기준 시세 예시 매물
                          </span>
                        )}
                        {item.author.isVerifiedDealer ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-navy px-2.5 py-1 text-xs font-bold text-white">
                            <BadgeCheck className="size-3.5 text-amber-300" aria-hidden />
                            {item.author.companyName || "인증 마린딜러"} 검증 매물
                          </span>
                        ) : (
                          <span className="rounded-md border border-slate-300 bg-ivory px-2.5 py-1 text-xs font-bold text-slate-800">
                            개인 선주 직거래
                          </span>
                        )}

                        {item.hasRegistryDoc && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-900">
                            <CheckCircle2 className="size-3.5 text-emerald-700" aria-hidden />
                            등록원부 확인
                          </span>
                        )}
                        {item.hasInspectionDoc && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-900">
                            <CheckCircle2 className="size-3.5 text-emerald-700" aria-hidden />
                            선박검사증서 보유
                          </span>
                        )}
                        {item.hasTrailer && (
                          <span className="rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-800">
                            트레일러 포함
                          </span>
                        )}
                      </div>

                      <Link href={`/market/${item.id}`} className="group block">
                        <h3
                          className={`font-extrabold leading-snug text-navy group-hover:underline ${
                            isLarge ? "text-xl sm:text-2xl" : "text-lg sm:text-xl"
                          }`}
                        >
                          {item.title}
                        </h3>
                      </Link>

                      <dl className="mt-3 grid gap-2 rounded-xl border border-slate-200 bg-ivory p-3.5 sm:grid-cols-3">
                        <div className="flex items-center gap-2">
                          <Compass className="size-4 shrink-0 text-navy" aria-hidden />
                          <div>
                            <dt className="text-xs font-semibold text-slate-500">엔진 사양</dt>
                            <dd className="text-sm font-bold text-slate-900">{item.engineSpec}</dd>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Gauge className="size-4 shrink-0 text-navy" aria-hidden />
                          <div>
                            <dt className="text-xs font-semibold text-slate-500">운항 시간</dt>
                            <dd className="text-sm font-bold tabular-nums text-slate-900">
                              {item.engineHours.toLocaleString("ko-KR")} 시간
                            </dd>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="size-4 shrink-0 text-navy" aria-hidden />
                          <div>
                            <dt className="text-xs font-semibold text-slate-500">계류 위치</dt>
                            <dd className="text-sm font-bold text-slate-900">{item.marinaLocation}</dd>
                          </div>
                        </div>
                      </dl>

                      <p
                        className={`mt-3 line-clamp-2 leading-relaxed text-slate-700 ${
                          isLarge ? "text-lg" : "text-base"
                        }`}
                      >
                        {item.description}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3">
                      <div className="flex items-center gap-2 text-sm text-slate-700">
                        <Anchor className="size-4 text-brass" aria-hidden />
                        <span className="font-bold text-navy"><AuthorBadges author={item.author} /></span>
                        {item.author.dealerSpecialty && (
                          <span className="text-slate-500">· {item.author.dealerSpecialty}</span>
                        )}
                      </div>

                      <Link
                        href={`/market/${item.id}`}
                        className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-navy px-5 text-sm font-bold text-white hover:opacity-95"
                      >
                        <span>큰 사진 · 상세 제원표 보기</span>
                        <ArrowRight className="size-4" aria-hidden />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
