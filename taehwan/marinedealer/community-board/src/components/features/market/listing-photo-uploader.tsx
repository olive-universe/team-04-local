"use client";

import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Camera, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { uploadMarketListingImage } from "@/app/actions/market-upload";
import { LISTING_MAX_IMAGES } from "@/types/market";

/** 스마트폰 고화질 사진을 브라우저에서 1600px JPEG로 자동 최적화 */
async function compressImageFile(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size < 450 * 1024) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1600;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          resolve(new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" }));
        },
        "image/jpeg",
        0.82,
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

type Props = {
  urls: string[];
  onChange: (nextUrls: string[]) => void;
};

export function ListingPhotoUploader({ urls, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  async function handleFilesSelected(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;

    const remaining = LISTING_MAX_IMAGES - urls.length;
    if (remaining <= 0) {
      toast.error(`사진은 최대 ${LISTING_MAX_IMAGES}장까지 올릴 수 있습니다.`);
      return;
    }

    const targets = Array.from(fileList).slice(0, remaining);
    setUploading(true);

    const next = [...urls];
    for (const rawFile of targets) {
      const optimized = await compressImageFile(rawFile);
      const fd = new FormData();
      fd.append("file", optimized);
      const res = await uploadMarketListingImage(fd);
      if (res.ok) {
        next.push(res.url);
      } else {
        toast.error(res.message);
        break;
      }
    }

    onChange(next);
    setUploading(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  function movePhoto(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= urls.length) return;
    const copy = [...urls];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    onChange(copy);
  }

  function removePhoto(index: number) {
    onChange(urls.filter((_, idx) => idx !== index));
  }

  return (
    <div className="space-y-4 rounded-xl border border-slate-300 bg-ivory p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-base font-extrabold text-navy">
            실물 사진 첨부 ({urls.length} / {LISTING_MAX_IMAGES}장)
          </p>
          <p className="mt-0.5 text-sm text-slate-700">
            첫 번째 사진이 매물 목록의 대표 사진으로 표시됩니다. (선체 측면, 조타석, 엔진 계기판 권장)
          </p>
        </div>

        <div>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => void handleFilesSelected(e.target.files)}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading || urls.length >= LISTING_MAX_IMAGES}
            onClick={() => inputRef.current?.click()}
            className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-navy px-5 text-base font-bold text-white shadow-2xs transition-opacity hover:opacity-95 disabled:opacity-50"
          >
            {uploading ? (
              <>
                <Loader2 className="size-5 animate-spin" aria-hidden />
                <span>사진 올리는 중…</span>
              </>
            ) : (
              <>
                <Camera className="size-5 text-amber-300" aria-hidden />
                <span>사진 선택하기 (여러 장 가능)</span>
              </>
            )}
          </button>
        </div>
      </div>

      {urls.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
          {urls.map((url, idx) => (
            <li
              key={url}
              className="overflow-hidden rounded-xl border border-slate-300 bg-white shadow-2xs"
            >
              <div className="relative aspect-[4/3] w-full bg-slate-100">
                <img
                  src={url}
                  alt={`첨부된 선박 사진 ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
                {idx === 0 && (
                  <span className="absolute left-2 top-2 rounded-md bg-navy px-2.5 py-1 text-xs font-extrabold text-white">
                    대표 사진
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-1 border-t border-slate-200 p-2">
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => movePhoto(idx, -1)}
                    disabled={idx === 0}
                    aria-label="앞으로 이동"
                    className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-800 disabled:opacity-30"
                  >
                    <ArrowLeft className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => movePhoto(idx, 1)}
                    disabled={idx === urls.length - 1}
                    aria-label="뒤로 이동"
                    className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-800 disabled:opacity-30"
                  >
                    <ArrowRight className="size-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => removePhoto(idx)}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 text-xs font-bold text-red-700 hover:bg-red-100"
                >
                  <Trash2 className="size-3.5" />
                  <span>삭제</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
