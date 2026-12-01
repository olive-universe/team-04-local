"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";

type DrawerTab = "quotes" | "inquiries" | "dealer";

interface SavedQuoteSummary {
  id: string;
  listingId?: string;
  title: string;
  totalLabel: string;
  detailLabel: string;
  dateLabel: string;
  storageKey: string;
  itemIndex?: number;
}

interface InquiryThreadSummary {
  listingId: string;
  lastMessage: string;
  lastSender: string;
  timestamp: string;
  messageCount: number;
}

interface DealerStatusSummary {
  id: string;
  companyName: string;
  regionOrSpec: string;
  status: string;
  submittedAt: string;
}

export function MarineActivityDrawer() {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<DrawerTab>("inquiries");
  const [quotes, setQuotes] = useState<SavedQuoteSummary[]>([]);
  const [threads, setThreads] = useState<InquiryThreadSummary[]>([]);
  const [dealerApps, setDealerApps] = useState<DealerStatusSummary[]>([]);

  const loadActivities = useCallback(() => {
    if (typeof window === "undefined") return;

    const foundQuotes: SavedQuoteSummary[] = [];
    const foundThreads: InquiryThreadSummary[] = [];
    const foundDealers: DealerStatusSummary[] = [];

    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key) continue;
        const raw = localStorage.getItem(key);
        if (!raw) continue;

        // 1) 안전 문의 스레드 수집 (marine_inquiry_thread_*)
        if (key.startsWith("marine_inquiry_thread_")) {
          const listingId = key.replace("marine_inquiry_thread_", "");
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const buyerMessages = parsed.filter((m: any) => m?.sender === "buyer");
            // 사용자가 실제 문의를 1건 이상 보낸 스레드만 거래함에 표시
            if (buyerMessages.length > 0) {
              const last = parsed[parsed.length - 1];
              foundThreads.push({
                listingId,
                lastMessage: String(last?.text ?? ""),
                lastSender: String(last?.senderLabel ?? "내 문의"),
                timestamp: String(last?.timestamp ?? ""),
                messageCount: buyerMessages.length,
              });
            }
          }
          continue;
        }

        // 2) 저장된 직수입 원가 견적 수집
        if (
          key.includes("import_cost") ||
          key.includes("japan_quote") ||
          key.includes("saved_quote") ||
          key.includes("marine_quote")
        ) {
          const parsed = JSON.parse(raw);
          const list = Array.isArray(parsed) ? parsed : [parsed];
          list.forEach((entry: any, idx: number) => {
            if (!entry || typeof entry !== "object") return;
            const totalVal =
              entry.totalManwon ??
              entry.finalManwon ??
              entry.estimatedTotalManwon ??
              (entry.totalKrw ? Math.round(Number(entry.totalKrw) / 10000) : null);

            foundQuotes.push({
              id: String(entry.id ?? `${key}-${idx}`),
              listingId: entry.listingId ? String(entry.listingId) : undefined,
              title: String(entry.title ?? entry.vesselTitle ?? "일본 직수입 원가 견적"),
              totalLabel: totalVal ? `총 ${Number(totalVal).toLocaleString()}만원` : "견적 저장됨",
              detailLabel: [
                entry.exchangeRate ? `환율 ${entry.exchangeRate}원` : null,
                entry.tariffLabel ?? (entry.ftaApplied ? "가정 관세 0%" : null),
              ]
                .filter(Boolean)
                .join(" · ") || "관세·물류·KOMSA 포함",
              dateLabel: String(entry.savedAt ?? entry.createdAt ?? "최근 저장"),
              storageKey: key,
              itemIndex: Array.isArray(parsed) ? idx : undefined,
            });
          });
          continue;
        }

        // 3) 인증 마린딜러 입점 신청 현황 수집
        if (
          key.includes("dealer_onboarding") ||
          key.includes("dealer_application") ||
          key.includes("marine_dealer")
        ) {
          const parsed = JSON.parse(raw);
          const list = Array.isArray(parsed) ? parsed : [parsed];
          list.forEach((entry: any, idx: number) => {
            if (!entry || typeof entry !== "object") return;
            const name = entry.companyName ?? entry.businessName ?? entry.name;
            if (!name) return;
            foundDealers.push({
              id: String(entry.id ?? `dealer-${idx}`),
              companyName: String(name),
              regionOrSpec: String(
                entry.portLocation ?? entry.region ?? entry.specialty ?? "일본 직수입·통관 전문"
              ),
              status: String(entry.status ?? "서류 접수 완료 · 담당자 심사 중"),
              submittedAt: String(entry.submittedAt ?? entry.createdAt ?? "접수 완료"),
            });
          });
        }
      }
    } catch {
      // ignore malformed storage entries
    }

    setQuotes(foundQuotes);
    setThreads(foundThreads);
    setDealerApps(foundDealers);
  }, []);

  useEffect(() => {
    loadActivities();
    const handleSync = () => loadActivities();
    window.addEventListener("storage", handleSync);
    window.addEventListener("marine-activity-updated", handleSync);
    return () => {
      window.removeEventListener("storage", handleSync);
      window.removeEventListener("marine-activity-updated", handleSync);
    };
  }, [loadActivities]);

  useEffect(() => {
    if (!open) return;
    loadActivities();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, loadActivities]);

  const removeQuote = (q: SavedQuoteSummary) => {
    try {
      if (q.itemIndex === undefined) {
        localStorage.removeItem(q.storageKey);
      } else {
        const raw = localStorage.getItem(q.storageKey);
        if (raw) {
          const arr = JSON.parse(raw);
          if (Array.isArray(arr)) {
            arr.splice(q.itemIndex, 1);
            localStorage.setItem(q.storageKey, JSON.stringify(arr));
          }
        }
      }
      loadActivities();
    } catch {
      // ignore
    }
  };

  const totalBadgeCount = quotes.length + threads.length + dealerApps.length;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
      >
        <span>내 거래함</span>
        <span
          className={`inline-flex min-w-[18px] items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
            totalBadgeCount > 0
              ? "bg-blue-600 text-white"
              : "bg-slate-200 text-slate-600"
          }`}
        >
          {totalBadgeCount}
        </span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* 어두운 배경 오버레이 */}
          <div
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px] transition-opacity"
          />

          {/* 우측 슬라이드 드로어 패널 */}
          <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl">
            {/* 헤더 */}
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                    MY MARINE DESK
                  </span>
                  <h2 className="text-base font-extrabold text-slate-900">통합 내 거래함</h2>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  저장한 직수입 견적, 안전 문의 스레드, 딜러 입점 현황을 한곳에서 관리합니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="닫기"
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                닫기
              </button>
            </div>

            {/* 3단 카테고리 탭 */}
            <div className="grid grid-cols-3 gap-1 border-b border-slate-100 bg-slate-50/80 p-2">
              <button
                type="button"
                onClick={() => setActiveTab("inquiries")}
                className={`rounded-lg py-2 text-xs font-bold transition ${
                  activeTab === "inquiries"
                    ? "bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                안전 문의 ({threads.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("quotes")}
                className={`rounded-lg py-2 text-xs font-bold transition ${
                  activeTab === "quotes"
                    ? "bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                원가 견적 ({quotes.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("dealer")}
                className={`rounded-lg py-2 text-xs font-bold transition ${
                  activeTab === "dealer"
                    ? "bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                딜러 입점 ({dealerApps.length})
              </button>
            </div>

            {/* 탭 본문 리스트 */}
            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {activeTab === "inquiries" && (
                <>
                  {threads.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
                      <p className="text-xs font-bold text-slate-700">
                        아직 진행 중인 1:1 안전 문의가 없습니다.
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        매물 상세 페이지 하단에서 현지 시운전 영상이나 통관 조건을 문의해 보세요.
                      </p>
                      <Link
                        href="/market"
                        onClick={() => setOpen(false)}
                        className="mt-4 inline-block rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                      >
                        직수입 매물 둘러보기
                      </Link>
                    </div>
                  ) : (
                    threads.map((t) => (
                      <div
                        key={t.listingId}
                        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs transition hover:border-blue-300"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                            안전 메시지 {t.messageCount}건 발송됨
                          </span>
                          <span className="text-[11px] text-slate-400">{t.timestamp}</span>
                        </div>
                        <p className="mt-2 text-xs font-extrabold text-slate-900">
                          매물 ID: {t.listingId}
                        </p>
                        <p className="mt-1 line-clamp-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
                          “{t.lastMessage}”
                        </p>
                        <div className="mt-3 flex justify-end">
                          <Link
                            href={`/market/${t.listingId}`}
                            onClick={() => setOpen(false)}
                            className="text-xs font-bold text-blue-600 hover:underline"
                          >
                            대화 스레드 이어보기 →
                          </Link>
                        </div>
                      </div>
                    ))
                  )}
                </>
              )}

              {activeTab === "quotes" && (
                <>
                  {quotes.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
                      <p className="text-xs font-bold text-slate-700">
                        저장된 직수입 원가 시뮬레이션 견적이 없습니다.
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        일본 매물 상세 페이지의 원가 계산기에서 조건을 설정하고 저장해 보세요.
                      </p>
                      <Link
                        href="/market"
                        onClick={() => setOpen(false)}
                        className="mt-4 inline-block rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                      >
                        원가 시뮬레이션 하러 가기
                      </Link>
                    </div>
                  ) : (
                    quotes.map((q) => (
                      <div
                        key={q.id}
                        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-extrabold text-slate-900">{q.title}</p>
                            <p className="mt-1 text-sm font-black text-blue-700">{q.totalLabel}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeQuote(q)}
                            className="text-[11px] font-medium text-slate-400 hover:text-rose-600"
                          >
                            삭제
                          </button>
                        </div>
                        <p className="mt-1.5 text-[11px] text-slate-500">{q.detailLabel}</p>
                        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px]">
                          <span className="text-slate-400">{q.dateLabel}</span>
                          {q.listingId && (
                            <Link
                              href={`/market/${q.listingId}`}
                              onClick={() => setOpen(false)}
                              className="font-bold text-blue-600 hover:underline"
                            >
                              매물 다시 보기 →
                            </Link>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </>
              )}

              {activeTab === "dealer" && (
                <>
                  {dealerApps.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
                      <p className="text-xs font-bold text-slate-700">
                        접수된 인증 마린딜러 입점 신청이 없습니다.
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        일본 수출말소·통관 대행 또는 국내 마리나 정비 파트너라면 입점을 신청하세요.
                      </p>
                      <Link
                        href="/market"
                        onClick={() => setOpen(false)}
                        className="mt-4 inline-block rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                      >
                        마켓에서 딜러 입점 신청하기
                      </Link>
                    </div>
                  ) : (
                    dealerApps.map((d) => (
                      <div
                        key={d.id}
                        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 ring-1 ring-amber-200">
                            {d.status}
                          </span>
                          <span className="text-[11px] text-slate-400">{d.submittedAt}</span>
                        </div>
                        <p className="mt-2 text-sm font-extrabold text-slate-900">{d.companyName}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{d.regionOrSpec}</p>
                      </div>
                    ))
                  )}
                </>
              )}
            </div>

            {/* 하단 안전 안내 */}
            <div className="border-t border-slate-100 bg-slate-50 px-5 py-3 text-[11px] text-slate-500">
              이 목록은 이 기기의 브라우저에만 저장되며 다른 기기와 동기화되지 않습니다. 마린딜러는 결제 대행이나 대금 예치를 제공하지 않습니다.
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
