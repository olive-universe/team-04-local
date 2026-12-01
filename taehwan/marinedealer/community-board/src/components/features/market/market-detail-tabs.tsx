"use client";

import { useState } from "react";
import { JapanImportCostCalculator } from "./japan-import-cost-calculator";
import { JapanInspectionReport } from "./japan-inspection-report";
import { VesselMaintenanceLog } from "./vessel-maintenance-log";

interface MarketDetailTabsProps {
  listingId: string;
  title?: string;
  priceManwon?: number;
  marinaLocation?: string;
  engineSpec?: string;
  engineHours?: number;
}

type DetailTabKey = "calculator" | "inspection" | "maintenance";

/** 직수입 원가 계산기 탭은 숨김(2026-11-30 기능 줄이기). true로 바꾸면 다시 보임 */
const SHOW_CALCULATOR_TAB = false;
/** 정비·상가 이력 장부 탭은 숨김(이 기기에만 저장되는 기능, 2026-11-30 기능 줄이기). true로 바꾸면 다시 보임 */
const SHOW_MAINTENANCE_TAB = false;

export function MarketDetailTabs({
  listingId,
  title = "",
  priceManwon = 0,
  marinaLocation = "",
  engineSpec = "",
  engineHours = 0,
}: MarketDetailTabsProps) {
  const combined = `${title} ${marinaLocation}`;
  const isJapan =
    combined.includes("[일본") ||
    combined.includes("일본") ||
    combined.includes("요코하마") ||
    combined.includes("후쿠오카");

  const [activeTab, setActiveTab] = useState<DetailTabKey>(
    isJapan && SHOW_CALCULATOR_TAB ? "calculator" : isJapan ? "inspection" : "maintenance"
  );

  const tabs: {
    key: DetailTabKey;
    label: string;
    subLabel: string;
    badge?: string;
    japanOnly?: boolean;
  }[] = [
    {
      key: "calculator",
      label: "직수입 원가 계산기",
      subLabel: priceManwon > 0 ? `기준가 ${priceManwon.toLocaleString()}만원` : "엔화·관세·물류",
      badge: "가정값 계산",
      japanOnly: true,
    },
    {
      key: "inspection",
      label: "계약 전 확인 체크리스트",
      subLabel: marinaLocation || "판매자에게 요청할 자료",
      badge: "직접 확인",
      japanOnly: true,
    },
    {
      key: "maintenance",
      label: "정비·상가 이력 장부",
      subLabel: engineHours > 0 ? `운항 ${engineHours.toLocaleString()}시간` : "누적 정비 기록",
      badge: "MARINE LOG",
    },
  ];

  const visibleTabs = tabs.filter(
    (t) =>
      (!t.japanOnly || isJapan) &&
      (t.key !== "calculator" || SHOW_CALCULATOR_TAB) &&
      (t.key !== "maintenance" || SHOW_MAINTENANCE_TAB),
  );

  // 보여 줄 탭이 없으면(국내 매물) 아무것도 그리지 않음
  if (visibleTabs.length === 0) return null;

  return (
    <section className="my-8 space-y-3">
      {/* 상단 3단 탭 네비게이션 */}
      {visibleTabs.length > 1 && (
      <div className="grid grid-cols-1 gap-2 rounded-2xl border border-slate-200/90 bg-slate-100/80 p-1.5 sm:grid-cols-3">
        {visibleTabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex flex-col items-start justify-between rounded-xl px-4 py-3 text-left transition-all ${
                isActive
                  ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200"
                  : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-xs font-extrabold tracking-tight">{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      isActive
                        ? "bg-blue-600 text-white"
                        : "bg-slate-200/80 text-slate-600"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </div>
              <span
                className={`mt-1 text-[11px] font-medium ${
                  isActive ? "text-blue-700" : "text-slate-500"
                }`}
              >
                {tab.subLabel}
              </span>
            </button>
          );
        })}
      </div>
      )}

      {/* 탭 패널 본문 */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-1 shadow-xs [&>section]:my-0 [&>section]:border-0 [&>section]:shadow-none">
        {activeTab === "calculator" && isJapan && SHOW_CALCULATOR_TAB && (
          <JapanImportCostCalculator
            title={title}
            priceManwon={priceManwon}
          />
        )}

        {activeTab === "inspection" && isJapan && (
          <JapanInspectionReport
            title={title}
            marinaLocation={marinaLocation}
            engineSpec={engineSpec}
            engineHours={engineHours}
          />
        )}

        {activeTab === "maintenance" && SHOW_MAINTENANCE_TAB && (
          <VesselMaintenanceLog
            listingId={listingId}
            initialHours={engineHours}
          />
        )}
      </div>
    </section>
  );
}
