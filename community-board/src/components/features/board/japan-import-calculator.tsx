"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, Calculator, ExternalLink, ShieldAlert } from "lucide-react";

interface JapanImportCardProps {
  sourceUrl?: string | null;
  priceManYen?: number | null;
  lengthFt?: number | null;
}

export function JapanImportCard({
  sourceUrl,
  priceManYen,
  lengthFt,
}: JapanImportCardProps) {
  const [manYen, setManYen] = useState<number>(priceManYen ?? 300);
  const [ft, setFt] = useState<number>(lengthFt ?? 26);
  const [fxRate, setFxRate] = useState<number>(920);

  let hostname = "일본 현지 출처";
  if (sourceUrl) {
    try {
      hostname = new URL(sourceUrl).hostname.replace(/^www\./, "");
    } catch {
      hostname = "일본 현지 출처";
    }
  }

  const boatPriceKrw = Math.round(((manYen * 10000) / 100) * fxRate);
  const shippingKrw = Math.round((280 + Math.max(0, ft - 20) * 18) * 10000);
  const cifKrw = boatPriceKrw + shippingKrw;
  const dutyKrw = Math.round(cifKrw * 0.08);
  const vatKrw = Math.round((cifKrw + dutyKrw) * 0.1);
  const inspectionAndAgencyKrw = 2500000;
  const totalEstimatedKrw =
    cifKrw + dutyKrw + vatKrw + inspectionAndAgencyKrw;

  const formatManWon = (krw: number) =>
    `${Math.round(krw / 10000).toLocaleString("ko-KR")}만 원`;

  return (
    <section className="my-6 space-y-5 rounded-2xl border-2 border-slate-200 bg-slate-50 p-5 text-slate-900">
      {/* 상단 헤더 및 일본배 매물 표시 */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-amber-300">
            <Calculator className="size-5" aria-hidden />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-amber-400 px-2.5 py-0.5 text-xs font-extrabold text-slate-950">
                일본배 매물
              </span>
              <h2 className="text-base font-extrabold text-slate-900">
                국내 반입 총비용 예상 계산기
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              엔화 출품가·전장(ft)·환율을 조절해 관부가세 및 KOMSA 신규검사비 포함 예상가를 확인하세요.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/guide?tab=japan"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-sm font-extrabold text-white shadow-2xs hover:opacity-95"
          >
            <BookOpen className="size-4 text-amber-300" aria-hidden />
            <span>일본배 직수입 거래 가이드</span>
          </Link>

          {sourceUrl && (
            <a
              href={sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              <span>현지 원문 참고 ({hostname})</span>
              <ExternalLink className="size-3.5" aria-hidden />
            </a>
          )}
        </div>
      </div>

      {/* 입력 조절 영역 */}
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block rounded-xl border border-slate-200 bg-white p-3">
          <span className="block text-xs font-bold text-slate-600">
            일본 현지 출품가 (만 엔)
          </span>
          <input
            type="number"
            min={10}
            step={10}
            value={manYen}
            onChange={(e) => setManYen(Math.max(0, Number(e.target.value)))}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base font-extrabold text-slate-900"
          />
        </label>

        <label className="block rounded-xl border border-slate-200 bg-white p-3">
          <span className="block text-xs font-bold text-slate-600">
            선박 전장 길이 (ft)
          </span>
          <input
            type="number"
            min={12}
            max={80}
            step={1}
            value={ft}
            onChange={(e) => setFt(Math.max(10, Number(e.target.value)))}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base font-extrabold text-slate-900"
          />
        </label>

        <label className="block rounded-xl border border-slate-200 bg-white p-3">
          <span className="block text-xs font-bold text-slate-600">
            적용 환율 (100엔당 원화)
          </span>
          <input
            type="number"
            min={700}
            max={1300}
            step={5}
            value={fxRate}
            onChange={(e) => setFxRate(Math.max(100, Number(e.target.value)))}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base font-extrabold text-slate-900"
          />
        </label>
      </div>

      {/* 비용 산출 내역 */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid gap-2 text-sm sm:grid-cols-2">
          <div className="flex justify-between border-b border-slate-100 py-1.5">
            <span className="text-slate-600">선박 현지 매입가 ({manYen}만 엔)</span>
            <span className="font-bold">{formatManWon(boatPriceKrw)}</span>
          </div>
          <div className="flex justify-between border-b border-slate-100 py-1.5">
            <span className="text-slate-600">해상운송 · 현지 선적비 ({ft}ft 기준)</span>
            <span className="font-bold">{formatManWon(shippingKrw)}</span>
          </div>
          <div className="flex justify-between border-b border-slate-100 py-1.5">
            <span className="text-slate-600">관세 + 부가세 (가정 세율)</span>
            <span className="font-bold">{formatManWon(dutyKrw + vatKrw)}</span>
          </div>
          <div className="flex justify-between border-b border-slate-100 py-1.5">
            <span className="text-slate-600">검사 · 통관 비용 (가정)</span>
            <span className="font-bold">
              {formatManWon(inspectionAndAgencyKrw)}
            </span>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 rounded-xl bg-slate-900 px-4 py-3 text-white">
          <span className="text-sm font-bold text-slate-200">
            국내 인도 예상 총비용 (제세공과금 포함)
          </span>
          <span className="text-xl font-extrabold text-amber-300">
            약 {formatManWon(totalEstimatedKrw)}
          </span>
        </div>
      </div>

      {/* 보배드림식 중개 책임 고지 박스 */}
      <div className="rounded-xl border border-slate-300 bg-white p-4 text-xs leading-relaxed text-slate-600">
        <div className="mb-1.5 flex items-center gap-1.5 font-extrabold text-slate-800">
          <ShieldAlert className="size-4 text-amber-600" aria-hidden />
          <span>거래 유의사항 및 중개 책임 고지</span>
        </div>
        <ul className="list-disc space-y-1 pl-4">
          <li>
            이 계산은 가정값으로 만든 예시이며 실제 세금·비용과 다릅니다. 세율과 비용은 관세청 등 공식 안내나 관세사에게 확인하세요. 본 플랫폼은 매물 등록 시스템만을 제공하며, 판매자가 직접 등록한 내용에 대한 모든 책임은 판매자에게 있습니다.
          </li>
          <li>
            선박 구매 및 수입 의뢰 시 선박검사증서, 수출말소증명서, 실제 선체·엔진 상태, 선체식별번호(HIN) 조회로 직접 정보를 확인하세요.
          </li>
          <li>
            본 플랫폼은 통신판매중개자로 통신판매 당사자가 아니며, 상품·거래정보, 거래에 대하여 책임을 지지 않습니다.
          </li>
        </ul>
      </div>
    </section>
  );
}

export default JapanImportCard;
