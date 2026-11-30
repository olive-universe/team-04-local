"use client";

import { useEffect, useMemo, useState } from "react";

interface JapanImportCostCalculatorProps {
  title?: string;
  region?: string;
  mooringPort?: string;
  priceKrw?: number;
  priceManwon?: number;
}

interface SavedQuoteRequest {
  id: string;
  vesselTitle: string;
  jpyMan: number;
  fxRate100: number;
  useFtaZeroTariff: boolean;
  totalKrw: number;
  buyerName: string;
  inquiryMessage: string;
  targetPort: string;
  needInspection: boolean;
  createdAt: string;
}

const STORAGE_KEY = "marine_jp_import_quotes_v2";

function extractInitialJpyMan(title: string, fallbackKrw: number): number {
  const match = title.match(/(\d+(?:\.\d+)?)\s*만\s*엔/);
  if (match) return Number(match[1]);
  return Math.max(50, Math.round((fallbackKrw * 0.72) / 92000));
}

export function JapanImportCostCalculator({
  title = "",
  region = "",
  mooringPort = "",
  priceKrw,
  priceManwon,
}: JapanImportCostCalculatorProps) {
  const combinedLocation = `${title} ${region} ${mooringPort}`;
  const isJapan =
    combinedLocation.includes("[일본 현지 구매]") ||
    combinedLocation.includes("[일본배 매물]") ||
    combinedLocation.includes("일본") ||
    combinedLocation.includes("요코하마") ||
    combinedLocation.includes("후쿠오카");

  const resolvedKrw = priceKrw ?? (priceManwon ? priceManwon * 10000 : 38500000);

  const [jpyMan, setJpyMan] = useState<number>(() => extractInitialJpyMan(title, resolvedKrw));
  const [fxRate100, setFxRate100] = useState<number>(925);
  const [shippingManKrw, setShippingManKrw] = useState<number>(480);
  const [useFtaZeroTariff, setUseFtaZeroTariff] = useState<boolean>(true);
  const [komsaAndAgencyManKrw, setKomsaAndAgencyManKrw] = useState<number>(220);

  // 플랫폼 내 텍스트 문의 모달 및 저장 내역 상태 (전화/외부연락처 차단)
  const [isQuoteOpen, setIsQuoteOpen] = useState<boolean>(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [buyerName, setBuyerName] = useState<string>("");
  const [inquiryMessage, setInquiryMessage] = useState<string>("");
  const [targetPort, setTargetPort] = useState<string>("부산항 인도 희망");
  const [needInspection, setNeedInspection] = useState<boolean>(true);
  const [quoteSubmitted, setQuoteSubmitted] = useState<boolean>(false);
  const [savedQuotes, setSavedQuotes] = useState<SavedQuoteRequest[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedQuotes(parsed);
      }
    } catch {
      // ignore storage read errors
    }
  }, []);

  const breakdown = useMemo(() => {
    const vesselKrw = Math.round(jpyMan * 10000 * (fxRate100 / 100));
    const shippingKrw = shippingManKrw * 10000;
    const customsBase = vesselKrw + shippingKrw;
    const tariffKrw = useFtaZeroTariff ? 0 : Math.round(customsBase * 0.08);
    const vatKrw = Math.round((customsBase + tariffKrw) * 0.1);
    const agencyKrw = komsaAndAgencyManKrw * 10000;
    const totalKrw = vesselKrw + shippingKrw + tariffKrw + vatKrw + agencyKrw;
    return { vesselKrw, shippingKrw, tariffKrw, vatKrw, agencyKrw, totalKrw };
  }, [jpyMan, fxRate100, shippingManKrw, useFtaZeroTariff, komsaAndAgencyManKrw]);

  if (!isJapan) return null;

  const fmtMan = (krw: number) => `${Math.round(krw / 10000).toLocaleString("ko-KR")}만 원`;

  const handleQuoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyerName.trim() || !inquiryMessage.trim()) return;

    const newItem: SavedQuoteRequest = {
      id: `Q-${Date.now().toString().slice(-6)}`,
      vesselTitle: title || "일본 현지 계류 선박",
      jpyMan,
      fxRate100,
      useFtaZeroTariff,
      totalKrw: breakdown.totalKrw,
      buyerName: buyerName.trim(),
      inquiryMessage: inquiryMessage.trim(),
      targetPort,
      needInspection,
      createdAt: new Date().toLocaleString("ko-KR", {
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    const next = [newItem, ...savedQuotes];
    setSavedQuotes(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage write errors
    }
    setQuoteSubmitted(true);
  };

  const importSteps = [
    { step: "1단계", label: "현지 상태 확인·계약", desc: "선체·엔진 상태 확인과 계약 조건 확인" },
    { step: "2단계", label: "일본 수출말소", desc: "수출말소와 수출 서류 준비 확인" },
    { step: "3단계", label: "해상운송·입항", desc: "선적과 운송 후 국내 항구 입항" },
    { step: "4단계", label: "세관 수입통관", desc: "관세·부가세 납부와 수입신고 서류 확인" },
    { step: "5단계", label: "국내 검사·등록", desc: "국내 안전검사와 등록, 번호판 (기관은 선종별 확인)" },
  ];

  return (
    <section className="my-6 rounded-2xl border-2 border-blue-300 bg-blue-50/70 p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-blue-200 pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-block rounded-full bg-blue-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
              일본 직수입 시뮬레이터
            </span>
            {savedQuotes.length > 0 && (
              <button
                type="button"
                onClick={() => setIsHistoryOpen((prev) => !prev)}
                className="rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
              >
                내 문의 내역 ({savedQuotes.length}건)
              </button>
            )}
          </div>
          <h3 className="mt-1.5 text-base font-bold text-slate-900">
            일본 현지 직수입 총 예상 인수비용 계산기
          </h3>
        </div>
        <div className="text-right">
          <p className="text-[11px] text-slate-500">국내 인도 기준 총 예상비용</p>
          <p className="text-xl font-extrabold text-blue-700">{fmtMan(breakdown.totalKrw)}</p>
        </div>
      </div>

      {/* 접수된 내 문의 내역 드로어 */}
      {isHistoryOpen && savedQuotes.length > 0 && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-white p-3.5 text-xs">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-bold text-emerald-800">최근 접수한 플랫폼 내 직수입 문의 내역</span>
            <button
              type="button"
              onClick={() => setIsHistoryOpen(false)}
              className="text-slate-400 hover:text-slate-700"
            >
              닫기 ✕
            </button>
          </div>
          <div className="space-y-2">
            {savedQuotes.map((q) => (
              <div
                key={q.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2"
              >
                <div>
                  <span className="mr-1.5 rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
                    {q.id}
                  </span>
                  <span className="font-semibold text-slate-900">{q.vesselTitle}</span>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    출품가 {q.jpyMan}만 엔 · {q.useFtaZeroTariff ? "가정 관세 0%" : "가정 관세 8%"} · {q.targetPort} · 작성자 {q.buyerName} ({q.createdAt})
                  </p>
                  <p className="mt-1 rounded bg-white px-2 py-1 text-[11px] text-slate-700">
                    문의내용: {q.inquiryMessage}
                  </p>
                </div>
                <div className="text-right">
                  <span className="inline-block rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                    메시지 답변 대기
                  </span>
                  <p className="mt-0.5 font-bold text-slate-900">{fmtMan(q.totalKrw)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
          <span className="block font-semibold text-slate-600">현지 출품가 (만 엔)</span>
          <input
            type="number"
            min={10}
            step={10}
            value={jpyMan}
            onChange={(e) => setJpyMan(Math.max(0, Number(e.target.value)))}
            className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-sm font-bold text-slate-900"
          />
        </label>

        <label className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
          <span className="block font-semibold text-slate-600">적용 환율 (100엔당 원)</span>
          <input
            type="number"
            min={700}
            max={1300}
            step={5}
            value={fxRate100}
            onChange={(e) => setFxRate100(Math.max(500, Number(e.target.value)))}
            className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-sm font-bold text-slate-900"
          />
        </label>

        <label className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
          <span className="block font-semibold text-slate-600">해상운송·말소실비 (만 원)</span>
          <input
            type="number"
            min={100}
            step={20}
            value={shippingManKrw}
            onChange={(e) => setShippingManKrw(Math.max(0, Number(e.target.value)))}
            className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-sm font-bold text-slate-900"
          />
        </label>

        <label className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
          <span className="block font-semibold text-slate-600">검사·통관 비용 가정 (만 원)</span>
          <input
            type="number"
            min={50}
            step={10}
            value={komsaAndAgencyManKrw}
            onChange={(e) => setKomsaAndAgencyManKrw(Math.max(0, Number(e.target.value)))}
            className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-sm font-bold text-slate-900"
          />
        </label>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-slate-700">관세 기준:</span>
          <button
            type="button"
            onClick={() => setUseFtaZeroTariff(true)}
            className={`rounded-lg border px-2.5 py-1 font-semibold transition ${
              useFtaZeroTariff
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-slate-200 bg-white text-slate-700"
            }`}
          >
            가정: 관세 0% (협정 적용 시)
          </button>
          <button
            type="button"
            onClick={() => setUseFtaZeroTariff(false)}
            className={`rounded-lg border px-2.5 py-1 font-semibold transition ${
              !useFtaZeroTariff
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 bg-white text-slate-700"
            }`}
          >
            가정: 관세 8% (일반)
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setQuoteSubmitted(false);
            setIsQuoteOpen(true);
          }}
          className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700"
        >
          이 조건으로 플랫폼 문의하기 →
        </button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-white p-3.5 text-xs sm:grid-cols-5">
        <div>
          <span className="text-slate-500">선박가(원화환산)</span>
          <p className="mt-0.5 font-bold text-slate-900">{fmtMan(breakdown.vesselKrw)}</p>
        </div>
        <div>
          <span className="text-slate-500">해상운송·말소</span>
          <p className="mt-0.5 font-bold text-slate-900">{fmtMan(breakdown.shippingKrw)}</p>
        </div>
        <div>
          <span className="text-slate-500">관세 (가정 {useFtaZeroTariff ? "0%" : "8%"})</span>
          <p className="mt-0.5 font-bold text-slate-900">{fmtMan(breakdown.tariffKrw)}</p>
        </div>
        <div>
          <span className="text-slate-500">수입 부가세 (가정 10%)</span>
          <p className="mt-0.5 font-bold text-slate-900">{fmtMan(breakdown.vatKrw)}</p>
        </div>
        <div>
          <span className="text-slate-500">검사·통관·등록</span>
          <p className="mt-0.5 font-bold text-slate-900">{fmtMan(breakdown.agencyKrw)}</p>
        </div>
      </div>

      <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-[11px] font-semibold leading-relaxed text-amber-900">
        이 계산은 입력한 환율·관세율·비용을 <strong>가정</strong>해 만든 예시이며 실제 세금과 비용, 걸리는 기간과
        다릅니다. 세율과 통관·검사 비용은 관세청 등 공식 안내나 관세사에게 직접 확인하세요.
      </p>

      {/* 직수입 5단계 진행 로드맵 */}
      <div className="mt-4 rounded-xl border border-blue-200/80 bg-white/90 p-3.5">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-bold text-slate-800">일본 직수입 진행 절차 (예시 · 기간은 상황에 따라 크게 다름)</span>
          <span className="text-[11px] font-semibold text-blue-700">HIN 타각 · 수출말소증명 필수</span>
        </div>
        <div className="grid gap-2 sm:grid-cols-5">
          {importSteps.map((s) => (
            <div key={s.step} className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-[11px]">
              <span className="inline-block rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-800">
                {s.step}
              </span>
              <p className="mt-1 font-bold text-slate-900">{s.label}</p>
              <p className="mt-0.5 leading-snug text-slate-500">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>

      <p className="mt-2.5 text-[11px] leading-relaxed text-slate-500">
        * 안전한 거래 보호를 위해 전화·외부 메신저 직거래 연결은 지원하지 않으며, 모든 상담과 견적 회신은 플랫폼 내 문의하기 기능을 통해서만 진행됩니다.
      </p>

      {/* 플랫폼 내 텍스트 전용 문의 모달 (전화·외부 연락처 입력 불가) */}
      {isQuoteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="rounded bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                  플랫폼 내 메시지 문의 전용
                </span>
                <h4 className="mt-1 text-base font-bold text-slate-900">
                  {title || "일본 현지 계류 선박"}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setIsQuoteOpen(false)}
                className="rounded-lg px-2 py-1 text-sm font-bold text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
              <div className="flex justify-between">
                <span>시뮬레이션 출품가:</span>
                <span className="font-bold">{jpyMan.toLocaleString()}만 엔 (100엔={fxRate100}원)</span>
              </div>
              <div className="mt-1 flex justify-between">
                <span>적용 관세율:</span>
                <span className="font-bold">{useFtaZeroTariff ? "가정 0% (협정 적용 시)" : "가정 8% (일반)"}</span>
              </div>
              <div className="mt-1 flex justify-between border-t border-slate-200 pt-1.5 text-blue-700">
                <span className="font-bold">총 예상 인수비용:</span>
                <span className="text-sm font-extrabold">{fmtMan(breakdown.totalKrw)}</span>
              </div>
            </div>

            {quoteSubmitted ? (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center">
                <p className="text-sm font-bold text-emerald-800">
                  플랫폼 내 문의가 정상 접수되었습니다.
                </p>
                <p className="mt-1 text-xs text-emerald-700">
                  전화 통화 없이 플랫폼 내 메시지함 및 「내 문의 내역」을 통해 담당 딜러의 견적 답변을 확인하실 수 있습니다.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIsQuoteOpen(false);
                    setIsHistoryOpen(true);
                  }}
                  className="mt-3 w-full rounded-xl bg-emerald-700 py-2 text-xs font-bold text-white"
                >
                  접수된 문의 내역 확인하기
                </button>
              </div>
            ) : (
              <form onSubmit={handleQuoteSubmit} className="mt-4 space-y-3 text-xs">
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                  플랫폼 메시지 문의 및 개인 연락처 기재는 제한됩니다. 궁금하신 사항을 아래 문의란에 남겨주세요.
                </div>

                <div>
                  <label className="block font-semibold text-slate-700">작성자 닉네임 / 성함 *</label>
                  <input
                    type="text"
                    required
                    placeholder="예: 마린러버"
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700">국내 희망 인도항</label>
                  <select
                    value={targetPort}
                    onChange={(e) => setTargetPort(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="부산항 인도 희망">부산항 인도 희망 (최단 항로)</option>
                    <option value="통영·마산항 인도 희망">통영·마산항 인도 희망</option>
                    <option value="인천·평택항 인도 희망">인천·평택항 인도 희망</option>
                    <option value="육상 트레일러 전국 탁송 포함">육상 트레일러 전국 탁송 포함</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700">문의 내용 *</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="선체 상태, 엔진 정비 이력, 원산지증명서 발급 여부 등 문의하실 내용을 입력하세요. (전화번호 기재 불가)"
                    value={inquiryMessage}
                    onChange={(e) => setInquiryMessage(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <label className="flex items-center gap-2 rounded-lg border border-slate-200 p-2.5">
                  <input
                    type="checkbox"
                    checked={needInspection}
                    onChange={(e) => setNeedInspection(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  <span className="text-slate-700">
                    일본 현지 마리나 방문 시운전·선체 실사(영상 리포트) 동시 문의
                  </span>
                </label>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsQuoteOpen(false)}
                    className="w-1/3 rounded-xl border border-slate-300 py-2.5 font-bold text-slate-700"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    className="w-2/3 rounded-xl bg-blue-600 py-2.5 font-bold text-white hover:bg-blue-700"
                  >
                    문의 남기기
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
