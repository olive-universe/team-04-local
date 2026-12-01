"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";

type Props = {
  title: string;
  imageUrls: string[];
  fallbackText: string;
  /** 예시 사진일 때 "작가 / Unsplash". 있으면 실제 매물 사진이 아니라는 안내를 보여 줌 */
  credit?: string;
};

export function ListingPhotoGallery({ title, imageUrls, fallbackText, credit }: Props) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);

  if (imageUrls.length === 0) {
    return (
      <div className="flex aspect-[16/9] w-full flex-col items-center justify-center rounded-2xl border border-slate-300 bg-navy p-8 text-center text-white">
        <p className="text-sm font-bold text-amber-300">MARINE DEALER SPECIFICATION</p>
        <p className="mt-2 text-2xl font-extrabold sm:text-3xl">{fallbackText}</p>
        <p className="mt-2 text-sm text-slate-300">등록된 실물 사진이 없어 제원 요약 카드로 표시됩니다.</p>
      </div>
    );
  }

  const currentUrl = imageUrls[activeIndex] ?? imageUrls[0];

  function prevPhoto() {
    setActiveIndex((prev) => (prev - 1 + imageUrls.length) % imageUrls.length);
  }

  function nextPhoto() {
    setActiveIndex((prev) => (prev + 1) % imageUrls.length);
  }

  return (
    <div className="space-y-3">
      {/* 메인 사진 뷰어 */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-300 bg-slate-900">
        <div className="aspect-[16/10] w-full">
          <img
            src={currentUrl}
            alt={`${title} 사진 ${activeIndex + 1}`}
            className="h-full w-full object-contain bg-slate-950"
          />
        </div>

        {/* 사진 순서 표시 */}
        <div className="absolute left-4 top-4 rounded-lg bg-black/75 px-3 py-1.5 text-sm font-extrabold text-white tabular-nums">
          사진 {activeIndex + 1} / {imageUrls.length}장
        </div>

        {/* 크게 확대하기 버튼 (어르신 시인성 강화) */}
        <button
          type="button"
          onClick={() => setZoomOpen(true)}
          className="absolute right-4 top-4 inline-flex min-h-[46px] items-center gap-1.5 rounded-xl bg-white/95 px-4 text-sm font-extrabold text-navy shadow-md hover:bg-white"
        >
          <Maximize2 className="size-4" aria-hidden />
          <span>크게 확대 보기</span>
        </button>

        {/* 이전 / 다음 큰 버튼 */}
        {imageUrls.length > 1 && (
          <div className="flex items-center justify-between gap-2 border-t border-slate-800 bg-navy px-4 py-2.5">
            <button
              type="button"
              onClick={prevPhoto}
              className="inline-flex min-h-[46px] items-center gap-1 rounded-xl border border-white/25 bg-white/10 px-4 text-base font-bold text-white hover:bg-white/20"
            >
              <ChevronLeft className="size-5" aria-hidden />
              <span>이전 사진</span>
            </button>

            <span className="text-sm font-semibold text-slate-300">
              사진을 누르면 전체 화면으로 확대됩니다
            </span>

            <button
              type="button"
              onClick={nextPhoto}
              className="inline-flex min-h-[46px] items-center gap-1 rounded-xl border border-white/25 bg-white/10 px-4 text-base font-bold text-white hover:bg-white/20"
            >
              <span>다음 사진</span>
              <ChevronRight className="size-5" aria-hidden />
            </button>
          </div>
        )}
      </div>

      {credit && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900">
          예시 사진입니다. 이 매물의 실제 사진이 아니며, 비슷한 종류의 배를 보여 드리기 위한 사진입니다. · 사진:{" "}
          {credit}
        </p>
      )}

      {/* 하단 썸네일 스트립 */}
      {imageUrls.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {imageUrls.map((url, idx) => (
            <button
              key={url}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-pressed={idx === activeIndex}
              className={`relative h-20 w-28 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                idx === activeIndex
                  ? "border-navy ring-2 ring-navy/30"
                  : "border-slate-300 opacity-70 hover:opacity-100"
              }`}
            >
              <img src={url} alt={`미리보기 ${idx + 1}`} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {/* 전체 화면 확대 모달 */}
      {zoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="선박 실물 사진 확대 보기"
          className="fixed inset-0 z-50 flex flex-col bg-black/95 p-4 text-white"
        >
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between pb-3">
            <span className="text-base font-bold tabular-nums">
              {title} ({activeIndex + 1} / {imageUrls.length})
            </span>
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-white px-5 text-base font-extrabold text-navy"
            >
              <X className="size-5" aria-hidden />
              <span>확대 닫기</span>
            </button>
          </div>

          <div className="relative flex flex-1 items-center justify-center overflow-hidden">
            <img
              src={currentUrl}
              alt={`확대 사진 ${activeIndex + 1}`}
              className="max-h-full max-w-full object-contain"
            />
          </div>

          {imageUrls.length > 1 && (
            <div className="mx-auto flex w-full max-w-2xl items-center justify-center gap-4 pt-3">
              <button
                type="button"
                onClick={prevPhoto}
                className="inline-flex min-h-[50px] items-center gap-1.5 rounded-xl bg-white/15 px-6 text-base font-bold text-white hover:bg-white/25"
              >
                <ChevronLeft className="size-5" />
                <span>이전 사진</span>
              </button>
              <button
                type="button"
                onClick={nextPhoto}
                className="inline-flex min-h-[50px] items-center gap-1.5 rounded-xl bg-white/15 px-6 text-base font-bold text-white hover:bg-white/25"
              >
                <span>다음 사진</span>
                <ChevronRight className="size-5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
