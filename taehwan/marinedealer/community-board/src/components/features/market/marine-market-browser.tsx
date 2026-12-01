"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import type { MarketListingCardItem } from "@/types/market";

interface MarineMarketBrowserProps {
  listings: MarketListingCardItem[];
  initialType?: string | null;
}

type SourceScope = "all" | "japan" | "domestic";
type SortOption = "latest" | "price_asc" | "price_desc" | "hours_asc";

const VESSEL_LABELS: Record<string, string> = {
  ALL: "전체 선종",
  POWERBOAT: "파워보트·피싱",
  FISHING_BOAT: "피싱보트",
  YACHT: "요트·크루저",
  CRUISER: "크루저",
  JET_SKI: "제트스키·PWC",
  PWC: "제트스키·PWC",
  OUTBOARD: "선외기·엔진",
  DINGHY: "고무보트·콤비",
};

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

function formatManwon(manwon: number): string {
  if (!manwon || manwon <= 0) return "가격 문의";
  const eok = Math.floor(manwon / 10000);
  const rest = manwon % 10000;
  if (eok > 0 && rest > 0) return `${eok}억 ${rest.toLocaleString()}만원`;
  if (eok > 0) return `${eok}억원`;
  return `${manwon.toLocaleString()}만원`;
}

// 기준 환율 100엔 = 910원 기준 추정 엔화 출품가(만 엔)
function estimateJpyMan(priceManwon: number): number {
  if (!priceManwon || priceManwon <= 0) return 0;
  return Math.round((priceManwon * 100) / 910);
}

// 일본 직수입 시 관세·부가세·해상운송·KOMSA 포함 추정 총원가(만원)
function estimateImportTotalManwon(item: MarketListingCardItem): number {
  if (!isJapanListing(item)) return item.priceManwon;
  const base = item.priceManwon;
  const logisticsAndKomsa = item.lengthFt >= 28 ? 680 : 490;
  const taxAndClearance = Math.round(base * 0.11);
  return base + logisticsAndKomsa + taxAndClearance;
}

/** 매물 비교 담기는 숨김(핵심 흐름이 아님, 2026-11-30 기능 줄이기). true로 바꾸면 다시 보임 */
const SHOW_COMPARE = false;

export function MarineMarketBrowser({
  listings,
  initialType = null,
}: MarineMarketBrowserProps) {
  const [scope, setScope] = useState<SourceScope>("all");
  const [selectedType, setSelectedType] = useState<string>(initialType || "ALL");
  const [keyword, setKeyword] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("latest");

  // 실무 필수 옵션 필터 토글
  const [onlyRegistry, setOnlyRegistry] = useState(false);
  const [onlyInspection, setOnlyInspection] = useState(false);
  const [onlyTrailer, setOnlyTrailer] = useState(false);
  const [onlyVerifiedDealer, setOnlyVerifiedDealer] = useState(false);

  // 최대 2척 나란히 비교 상태
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);

  const availableTypes = useMemo(() => {
    const set = new Set<string>();
    listings.forEach((item) => {
      if (item.vesselType) set.add(item.vesselType);
    });
    return ["ALL", ...Array.from(set)];
  }, [listings]);

  const counts = useMemo(() => {
    let japan = 0;
    let domestic = 0;
    listings.forEach((item) => {
      if (isJapanListing(item)) japan++;
      else domestic++;
    });
    return { all: listings.length, japan, domestic };
  }, [listings]);

  const filteredListings = useMemo(() => {
    const q = keyword.trim().toLowerCase();

    const filtered = listings.filter((item) => {
      const jp = isJapanListing(item);
      if (scope === "japan" && !jp) return false;
      if (scope === "domestic" && jp) return false;

      if (selectedType !== "ALL" && item.vesselType !== selectedType) return false;

      if (onlyRegistry && !item.hasRegistryDoc) return false;
      if (onlyInspection && !item.hasInspectionDoc) return false;
      if (onlyTrailer && !item.hasTrailer) return false;
      if (onlyVerifiedDealer && !item.author?.isVerifiedDealer && item.sellerType !== "DEALER") {
        return false;
      }

      if (q) {
        const hay = [
          item.title,
          item.manufacturer,
          item.engineSpec,
          item.marinaLocation,
          item.author?.companyName,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "price_asc") return (a.priceManwon || 0) - (b.priceManwon || 0);
      if (sortBy === "price_desc") return (b.priceManwon || 0) - (a.priceManwon || 0);
      if (sortBy === "hours_asc") return (a.engineHours ?? 99999) - (b.engineHours ?? 99999);
      return 0;
    });
  }, [
    listings,
    scope,
    selectedType,
    keyword,
    sortBy,
    onlyRegistry,
    onlyInspection,
    onlyTrailer,
    onlyVerifiedDealer,
  ]);

  const activeFilterCount =
    (scope !== "all" ? 1 : 0) +
    (selectedType !== "ALL" ? 1 : 0) +
    (onlyRegistry ? 1 : 0) +
    (onlyInspection ? 1 : 0) +
    (onlyTrailer ? 1 : 0) +
    (onlyVerifiedDealer ? 1 : 0) +
    (keyword.trim() ? 1 : 0);

  const resetAllFilters = () => {
    setScope("all");
    setSelectedType("ALL");
    setKeyword("");
    setSortBy("latest");
    setOnlyRegistry(false);
    setOnlyInspection(false);
    setOnlyTrailer(false);
    setOnlyVerifiedDealer(false);
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const comparedItems = useMemo(
    () =>
      compareIds
        .map((id) => listings.find((item) => item.id === id))
        .filter((x): x is MarketListingCardItem => Boolean(x)),
    [compareIds, listings]
  );

  return (
    <div className="mt-6 space-y-5">
      {/* 1. 상단 2단 통합 필터 컨트롤 패널 */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        {/* 1행: 소싱 구분 탭 + 검색 + 정렬 */}
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setScope("all")}
              className={`rounded-lg px-3.5 py-2 text-xs font-extrabold transition ${
                scope === "all"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              전체 매물 ({counts.all})
            </button>
            <button
              type="button"
              onClick={() => setScope("japan")}
              className={`rounded-lg px-3.5 py-2 text-xs font-extrabold transition ${
                scope === "japan"
                  ? "bg-blue-600 text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              🇯🇵 일본 직수입 오더 ({counts.japan})
            </button>
            <button
              type="button"
              onClick={() => setScope("domestic")}
              className={`rounded-lg px-3.5 py-2 text-xs font-extrabold transition ${
                scope === "domestic"
                  ? "bg-slate-900 text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              🇰🇷 국내 즉시출항 ({counts.domestic})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="제조사(야마하·얀마), 모델명, 마리나 검색"
              className="w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2 text-xs text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white sm:w-64"
            />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="정렬 기준"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 outline-none focus:border-blue-500"
            >
              <option value="latest">최신 등록순</option>
              <option value="price_asc">낮은 가격순</option>
              <option value="price_desc">높은 가격순</option>
              <option value="hours_asc">엔진시간 적은순</option>
            </select>
            <Link
              href="/market/new"
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-slate-800"
            >
              + 매물 등록
            </Link>
          </div>
        </div>

        {/* 2행: 선종 카테고리 + 실무 서류/트레일러 옵션 칩 */}
        <div className="mt-4 flex flex-col justify-between gap-3 border-t border-slate-100 pt-3.5 lg:flex-row lg:items-center">
          {/* 선종 칩 */}
          <div className="flex flex-wrap items-center gap-1.5">
            {availableTypes.map((typeKey) => {
              const active = selectedType === typeKey;
              return (
                <button
                  key={typeKey}
                  type="button"
                  onClick={() => setSelectedType(typeKey)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    active
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                  }`}
                >
                  {VESSEL_LABELS[typeKey] ?? typeKey}
                </button>
              );
            })}
          </div>

          {/* 실무 필수 서류·옵션 필터 바 */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setOnlyRegistry((v) => !v)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                onlyRegistry
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
              }`}
            >
              {onlyRegistry ? "✓ " : ""}선박등록필증
            </button>
            <button
              type="button"
              onClick={() => setOnlyInspection((v) => !v)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                onlyInspection
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
              }`}
            >
              {onlyInspection ? "✓ " : ""}안전검사증서
            </button>
            <button
              type="button"
              onClick={() => setOnlyTrailer((v) => !v)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                onlyTrailer
                  ? "border-blue-600 bg-blue-50 text-blue-800"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
              }`}
            >
              {onlyTrailer ? "✓ " : ""}트레일러 포함
            </button>
            <button
              type="button"
              onClick={() => setOnlyVerifiedDealer((v) => !v)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                onlyVerifiedDealer
                  ? "border-indigo-600 bg-indigo-50 text-indigo-800"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
              }`}
            >
              {onlyVerifiedDealer ? "✓ " : ""}인증 딜러 매물
            </button>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="ml-1 text-[11px] font-bold text-rose-600 hover:underline"
              >
                초기화 ({activeFilterCount})
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 결과 요약 바 */}
      <div className="flex items-center justify-between px-1 text-xs text-slate-500">
        <span>
          검색 결과 <strong className="font-extrabold text-slate-900">{filteredListings.length}</strong>척
          {scope === "japan" && " · 일본 현지 계류 매물 (통관·운송 등 별도 비용이 들 수 있음)"}
        </span>
        <span className="hidden text-[11px] text-slate-400 sm:inline">
          예시 환율 가정: 100엔 = 910원 (실제 환율과 다름 · 관세·물류비는 상세 계산기에서 조정)
        </span>
      </div>

      {/* 2. 매물 카드 그리드 */}
      {filteredListings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <p className="text-sm font-extrabold text-slate-800">
            선택하신 조건에 일치하는 선박 매물이 없습니다.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            서류·트레일러 필터를 해제하거나 전체 소싱 탭으로 전환해 보세요.
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
          >
            모든 필터 초기화
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filteredListings.map((item) => {
            const jp = isJapanListing(item);
            const jpyMan = estimateJpyMan(item.priceManwon);
            const thumb = item.imageUrls?.[0];
            const isSelectedForCompare = compareIds.includes(item.id);
            const isVerifiedDealer =
              Boolean(item.author?.isVerifiedDealer) || item.sellerType === "DEALER";

            return (
              <article
                key={item.id}
                className={`group flex flex-col overflow-hidden rounded-2xl border bg-white transition-all hover:-translate-y-0.5 hover:shadow-md ${
                  isSelectedForCompare
                    ? "border-blue-500 ring-2 ring-blue-100"
                    : "border-slate-200/90"
                }`}
              >
                {/* 상단 이미지 영역 */}
                <Link
                  href={`/market/${item.id}`}
                  className="relative block aspect-[16/10] w-full overflow-hidden bg-slate-100"
                >
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={item.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-103"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400">
                      <span className="text-xs font-extrabold tracking-wider">MARINE VESSEL</span>
                      <span className="mt-1 text-[11px]">{item.manufacturer || "등록 사진 준비 중"}</span>
                    </div>
                  )}

                  {/* 예시 사진 표시: 실제 매물 사진이 아님 */}
                  {thumb && item.imageCredit && (
                    <span className="absolute bottom-3 left-3 rounded-lg bg-amber-100/95 px-2.5 py-1 text-[11px] font-extrabold text-amber-900 shadow-xs">
                      예시 사진
                    </span>
                  )}

                  {/* 좌상단 소싱 구분 배지 */}
                  <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                    {jp ? (
                      <span className="rounded-lg bg-blue-600/95 px-2.5 py-1 text-[11px] font-extrabold text-white shadow-xs backdrop-blur-xs">
                        🇯🇵 일본 직수입 오더
                      </span>
                    ) : (
                      <span className="rounded-lg bg-slate-900/90 px-2.5 py-1 text-[11px] font-extrabold text-white shadow-xs backdrop-blur-xs">
                        🇰🇷 국내 즉시출항
                      </span>
                    )}
                    {item.status && item.status !== "AVAILABLE" && item.status !== "SALE" && (
                      <span className="rounded-lg bg-amber-500 px-2 py-1 text-[10px] font-extrabold text-white">
                        {item.status}
                      </span>
                    )}
                  </div>

                  {/* 우상단 인증 딜러 배지 */}
                  {isVerifiedDealer && (
                    <span className="absolute top-3 right-3 rounded-lg bg-white/95 px-2.5 py-1 text-[10px] font-extrabold text-indigo-700 shadow-xs">
                      ✓ {item.author?.companyName || "인증 마린딜러"}
                    </span>
                  )}

                  {/* 좌하단 일본 직수입 엔화 환산 배지 */}
                  {jp && jpyMan > 0 && (
                    <div className="absolute bottom-2.5 left-3 rounded-lg bg-slate-950/85 px-2.5 py-1 text-[11px] font-bold text-amber-300 backdrop-blur-xs">
                      현지 추정가 약 ¥{jpyMan.toLocaleString()}만 엔
                    </div>
                  )}
                </Link>

                {/* 본문 영역 */}
                <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-500">
                      <span>
                        {item.manufacturer || "제조사 미기재"} ·{" "}
                        {VESSEL_LABELS[item.vesselType] ?? item.vesselType}
                      </span>
                      <span className="truncate text-slate-400">
                        {item.marinaLocation || "계류지 문의"}
                      </span>
                    </div>

                    <Link href={`/market/${item.id}`}>
                      <h3 className="mt-1.5 line-clamp-1 text-base font-extrabold text-slate-900 transition group-hover:text-blue-700">
                        {item.title}
                      </h3>
                    </Link>

                    {/* 2x2 핵심 스펙 그리드 */}
                    <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-50 p-2.5 text-[11px]">
                      <div className="flex items-center justify-between px-1">
                        <span className="text-slate-400">연식/전장</span>
                        <span className="font-bold text-slate-800">
                          {item.modelYear ? `${item.modelYear}년` : "-"} ·{" "}
                          {item.lengthFt ? `${item.lengthFt}ft` : "-"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between px-1">
                        <span className="text-slate-400">운항시간</span>
                        <span className="font-bold text-slate-800">
                          {typeof item.engineHours === "number"
                            ? `${item.engineHours.toLocaleString()} hr`
                            : "확인 중"}
                        </span>
                      </div>
                      <div className="col-span-2 flex items-center justify-between border-t border-slate-200/70 px-1 pt-1.5">
                        <span className="text-slate-400">엔진 스펙</span>
                        <span className="truncate font-bold text-slate-800">
                          {item.engineSpec || "상세 스펙 참조"}
                        </span>
                      </div>
                    </div>

                    {/* 서류·트레일러 상태 칩 */}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          item.hasRegistryDoc
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                            : "bg-slate-100 text-slate-400"
                        }`}
                      >
                        {item.hasRegistryDoc ? "✓ 등록필증" : "등록필증 미확인"}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          item.hasInspectionDoc
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                            : "bg-slate-100 text-slate-400"
                        }`}
                      >
                        {item.hasInspectionDoc ? "✓ 안전검사" : "검사 미확인"}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          item.hasTrailer
                            ? "bg-blue-50 text-blue-700 ring-1 ring-blue-200"
                            : "bg-slate-100 text-slate-400"
                        }`}
                      >
                        {item.hasTrailer ? "✓ 트레일러 포함" : "트레일러 별도"}
                      </span>
                    </div>
                  </div>

                  {/* 하단 가격 & 비교담기 액션 */}
                  <div className="mt-4 flex items-end justify-between border-t border-slate-100 pt-3.5">
                    <div>
                      <p className="text-[10px] font-bold text-slate-400">
                        {jp ? "일본 현지 기준가 (관세·물류 별도)" : "국내 매매 희망가"}
                      </p>
                      <p className="text-lg font-black tracking-tight text-slate-900">
                        {formatManwon(item.priceManwon)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {SHOW_COMPARE && (
                        <button
                          type="button"
                          onClick={() => toggleCompare(item.id)}
                          className={`rounded-xl border px-3 py-2 text-[11px] font-bold transition ${
                            isSelectedForCompare
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                          }`}
                        >
                          {isSelectedForCompare ? "✓ 비교 중" : "+ 비교담기"}
                        </button>
                      )}
                      <Link
                        href={`/market/${item.id}`}
                        className="rounded-xl bg-slate-900 px-3.5 py-2 text-[11px] font-extrabold text-white transition hover:bg-blue-600"
                      >
                        상세 보기
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* 3. 하단 플로팅 비교함 바 */}
      {SHOW_COMPARE && comparedItems.length > 0 && (
        <div className="fixed right-4 bottom-4 left-4 z-40 mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-700 bg-slate-900/95 px-5 py-3.5 text-white shadow-2xl backdrop-blur-xs">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-md bg-blue-600 px-2 py-0.5 text-[10px] font-extrabold">
              COMPARE ({comparedItems.length}/2)
            </span>
            <span className="font-bold">
              {comparedItems.map((c) => c.title).join("  vs  ")}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="rounded-lg border border-slate-600 px-3 py-1.5 text-[11px] font-bold text-slate-300 hover:bg-slate-800"
            >
              비우기
            </button>
            <button
              type="button"
              disabled={comparedItems.length < 2}
              onClick={() => setCompareModalOpen(true)}
              className="rounded-xl bg-blue-600 px-4 py-1.5 text-xs font-extrabold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
            >
              {comparedItems.length < 2 ? "1척 더 선택하세요" : "나란히 비교하기 →"}
            </button>
          </div>
        </div>
      )}

      {/* 4. 2척 나란히 비교 모달 */}
      {SHOW_COMPARE && compareModalOpen && comparedItems.length === 2 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setCompareModalOpen(false)}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
          />
          <div className="relative z-10 max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="rounded bg-blue-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                  SIDE-BY-SIDE COMPARISON
                </span>
                <h3 className="mt-1 text-base font-extrabold text-slate-900">
                  선박 매물 2척 핵심 조건 · 직수입 총원가 비교
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCompareModalOpen(false)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                닫기
              </button>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="w-28 p-3 font-extrabold text-slate-500">비교 항목</th>
                    {comparedItems.map((item) => (
                      <th key={item.id} className="p-3 font-extrabold text-slate-900">
                        <span
                          className={`mb-1 inline-block rounded px-2 py-0.5 text-[10px] font-bold ${
                            isJapanListing(item)
                              ? "bg-blue-100 text-blue-800"
                              : "bg-slate-200 text-slate-800"
                          }`}
                        >
                          {isJapanListing(item) ? "🇯🇵 일본 직수입" : "🇰🇷 국내 매물"}
                        </span>
                        <div className="line-clamp-2 text-sm">{item.title}</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="p-3 font-bold text-slate-500">표시 매물가</td>
                    {comparedItems.map((item) => (
                      <td key={item.id} className="p-3 font-extrabold text-slate-900">
                        {formatManwon(item.priceManwon)}
                      </td>
                    ))}
                  </tr>
                  <tr className="bg-blue-50/40">
                    <td className="p-3 font-bold text-blue-900">예상 인도 총원가</td>
                    {comparedItems.map((item) => {
                      const est = estimateImportTotalManwon(item);
                      return (
                        <td key={item.id} className="p-3 font-black text-blue-700">
                          {formatManwon(est)}
                          <span className="block text-[10px] font-medium text-slate-500">
                            {isJapanListing(item)
                              ? "관세·부가세·해상운송·KOMSA 포함 추정"
                              : "명의이전 부대비용 별도"}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-slate-500">예상 인도 기간</td>
                    {comparedItems.map((item) => (
                      <td key={item.id} className="p-3 font-bold text-slate-800">
                        {isJapanListing(item) ? "약 21 ~ 25일 (통관·검사 포함)" : "2 ~ 4영업일 (즉시 출항)"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-slate-500">연식 · 전장</td>
                    {comparedItems.map((item) => (
                      <td key={item.id} className="p-3 text-slate-800">
                        {item.modelYear || "-"}년식 · {item.lengthFt || "-"}ft
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-slate-500">엔진 · 운항시간</td>
                    {comparedItems.map((item) => (
                      <td key={item.id} className="p-3 text-slate-800">
                        {item.engineSpec || "-"} ({item.engineHours ?? "-"} hr)
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-slate-500">서류 · 트레일러</td>
                    {comparedItems.map((item) => (
                      <td key={item.id} className="p-3 text-slate-800">
                        {[
                          item.hasRegistryDoc ? "등록필증" : null,
                          item.hasInspectionDoc ? "안전검사" : null,
                          item.hasTrailer ? "트레일러" : null,
                        ]
                          .filter(Boolean)
                          .join(" · ") || "기본 서류 확인 중"}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              {comparedItems.map((item) => (
                <Link
                  key={item.id}
                  href={`/market/${item.id}`}
                  onClick={() => setCompareModalOpen(false)}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-extrabold text-white hover:bg-blue-600"
                >
                  {item.manufacturer || "선박"} 상세 보기 →
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
