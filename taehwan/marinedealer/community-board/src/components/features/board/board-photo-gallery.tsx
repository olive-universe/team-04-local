"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";

type Props = {
  title: string;
  imageUrls: string[];
};

export function BoardPhotoGallery({ title, imageUrls }: Props) {
  const [zoomIndex, setZoomIndex] = useState<number | null>(null);

  if (!imageUrls || imageUrls.length === 0) return null;

  const activeUrl = zoomIndex !== null ? imageUrls[zoomIndex] : null;

  return (
    <div className="my-5 space-y-3 rounded-2xl border border-slate-300 bg-[#FAF9F6] p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-extrabold text-navy">
          첨부된 실물 · 자료 사진 ({imageUrls.length}장)
        </p>
        <span className="text-xs font-semibold text-slate-600">
          사진을 누르시면 전체 화면으로 크게 확대됩니다
        </span>
      </div>

      <div className={`grid gap-3 ${imageUrls.length === 1 ? "grid-cols-1" : "sm:grid-cols-2"}`}>
        {imageUrls.map((url, idx) => (
          <button
            key={url}
            type="button"
            onClick={() => setZoomIndex(idx)}
            className="group relative overflow-hidden rounded-xl border border-slate-300 bg-slate-900 text-left"
          >
            <img
              src={url}
              alt={`${title} 첨부 사진 ${idx + 1}`}
              loading="lazy"
              className="max-h-[420px] w-full object-contain bg-slate-950 transition-transform duration-200 group-hover:scale-[1.01]"
            />
            <span className="absolute bottom-3 right-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-white/95 px-3 text-xs font-extrabold text-navy shadow">
              <Maximize2 className="size-3.5" aria-hidden />
              <span>크게 확대 ({idx + 1}/{imageUrls.length})</span>
            </span>
          </button>
        ))}
      </div>

      {zoomIndex !== null && activeUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="게시글 첨부 사진 크게 보기"
          className="fixed inset-0 z-50 flex flex-col bg-black/95 p-4 text-white"
        >
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between pb-3">
            <span className="text-base font-bold tabular-nums">
              첨부 사진 {zoomIndex + 1} / {imageUrls.length}
            </span>
            <button
              type="button"
              onClick={() => setZoomIndex(null)}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-white px-5 text-base font-extrabold text-navy"
            >
              <X className="size-5" aria-hidden />
              <span>확대 닫기</span>
            </button>
          </div>

          <div className="flex flex-1 items-center justify-center overflow-hidden">
            <img
              src={activeUrl}
              alt={`확대 사진 ${zoomIndex + 1}`}
              className="max-h-full max-w-full object-contain"
            />
          </div>

          {imageUrls.length > 1 && (
            <div className="mx-auto flex w-full max-w-2xl items-center justify-center gap-4 pt-3">
              <button
                type="button"
                onClick={() => setZoomIndex((zoomIndex - 1 + imageUrls.length) % imageUrls.length)}
                className="inline-flex min-h-[50px] items-center gap-1.5 rounded-xl bg-white/15 px-6 text-base font-bold text-white hover:bg-white/25"
              >
                <ChevronLeft className="size-5" />
                <span>이전 사진</span>
              </button>
              <button
                type="button"
                onClick={() => setZoomIndex((zoomIndex + 1) % imageUrls.length)}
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
