"use client";

import { ListingPhotoUploader } from "@/components/features/market/listing-photo-uploader";

import { useActionState } from "react";
import { useState } from "react";
import Link from "next/link";
import { createPost } from "@/app/actions/board-create";
import {
  BOARD_CATEGORIES,
  POST_CONTENT_MAX,
  POST_TITLE_MAX,
  type BoardCategoryId,
  type CreatePostState,
} from "@/types/board";

/** 일본 가격 입력칸과 원가 계산 카드는 숨김(2026-11-30 기능 줄이기). true로 바꾸면 다시 보임 */
const SHOW_JAPAN_FIELDS = false;

export function NewPostForm({ defaultCategory = "general" }: { defaultCategory?: BoardCategoryId }) {
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [state, formAction, pending] = useActionState<CreatePostState, FormData>(createPost, null);
  const failed = state && !state.ok ? state : null;

  return (
    <form action={formAction} className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <input type="hidden" name="imageUrls" value={JSON.stringify(imageUrls)} />
      <div>
        <div className="space-y-3">
        <ListingPhotoUploader urls={imageUrls} onChange={setImageUrls} />
        <label htmlFor="category" className="mb-2 block text-base font-bold text-navy">
          1. 거래 단계 선택
        </label>
        <select
          id="category"
          name="category"
          defaultValue={defaultCategory}
          className="min-h-[52px] w-full rounded-lg border border-slate-300 bg-white px-4 text-base font-medium text-slate-900"
        >
          {BOARD_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label} · {c.hint}
            </option>
          ))}
        </select>
      </div>

      <div>
        <span className="mb-2 block text-base font-bold text-navy">
          2. 글에 포함된 자료 표시 (선택 사항)
        </span>
        <div className="flex flex-wrap gap-3">
          <label className="inline-flex min-h-[48px] cursor-pointer items-center gap-2.5 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-base font-semibold text-slate-800">
            <input type="checkbox" name="hasImage" className="size-5 accent-navy" />
            <span>실물 사진 설명 포함</span>
          </label>
      </div>
          <label className="inline-flex min-h-[48px] cursor-pointer items-center gap-2.5 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-base font-semibold text-slate-800">
            <input type="checkbox" name="hasSpecSheet" className="size-5 accent-navy" />
            <span>검수·계약 서류 / 제원 포함</span>
          </label>
        </div>
      </div>

      <div>
        <label htmlFor="title" className="mb-2 block text-base font-bold text-navy">
          3. 제목
        </label>
        <input
          id="title"
          name="title"
          required
          maxLength={POST_TITLE_MAX}
          placeholder="예: 2018년식 야마하 150마력 선외기 검수 시 꼭 확인할 점"
          defaultValue={failed?.title}
          className="min-h-[52px] w-full rounded-lg border border-slate-300 px-4 text-base text-slate-900"
        />
      </div>

      <div>
        <label htmlFor="content" className="mb-2 block text-base font-bold text-navy">
          4. 내용
        </label>
        {SHOW_JAPAN_FIELDS && (
        <div className="rounded-xl border border-amber-300 bg-amber-50/60 p-4 space-y-3">
        <p className="text-sm font-extrabold text-navy">
          [선택] 일본 현지 매물 링크 · 직수입 예상가 자동 계산 첨부
        </p>
        <p className="text-xs text-slate-700">
          일본 보트 사이트(야후옥션·보트월드 등) 링크와 엔화 가격을 넣으시면 본문 상단에 원문 링크 카드와 국내 반입 예상 총액 계산표가 자동으로 붙습니다.
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-3">
            <label htmlFor="japanSourceUrl" className="mb-1 block text-xs font-bold text-slate-800">
              일본 현지 매물 URL 주소 (https://...)
            </label>
            <input
              id="japanSourceUrl"
              name="japanSourceUrl"
              type="url"
              placeholder="예: https://www.boatworld.jp/..."
              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="japanPriceManYen" className="mb-1 block text-xs font-bold text-slate-800">
              현지 판매가 (만엔 단위)
            </label>
            <input
              id="japanPriceManYen"
              name="japanPriceManYen"
              type="number"
              min={0}
              placeholder="예: 280 (280만엔)"
              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-bold"
            />
          </div>
          <div>
            <label htmlFor="vesselLengthFt" className="mb-1 block text-xs font-bold text-slate-800">
              선체 길이 (피트 · ft)
            </label>
            <input
              id="vesselLengthFt"
              name="vesselLengthFt"
              type="number"
              min={10}
              max={80}
              placeholder="예: 26"
              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-bold"
            />
          </div>
        </div>
      </div>
        )}

      <textarea
          id="content"
          name="content"
          required
          rows={12}
          maxLength={POST_CONTENT_MAX}
          placeholder="다른 회원과 딜러분들이 이해하기 쉽도록 상황을 편하게 적어 주세요."
          defaultValue={failed?.content}
          className="w-full rounded-lg border border-slate-300 p-4 text-base leading-relaxed text-slate-900"
        />
      </div>

      {failed && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-base font-semibold text-red-700">
          {failed.message}
        </p>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <Link
          href="/board"
          className="inline-flex min-h-[52px] items-center justify-center rounded-lg border border-slate-300 bg-white px-6 text-base font-bold text-slate-800 hover:bg-slate-100"
        >
          취소
        </Link>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-[52px] items-center justify-center rounded-lg bg-navy px-8 text-base font-bold text-white disabled:opacity-50"
        >
          {pending ? "저장 중…" : "글 등록하기"}
        </button>
      </div>
    </form>
  );
}
