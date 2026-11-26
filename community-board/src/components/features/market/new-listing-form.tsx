"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { createMarketListing } from "@/app/actions/market-create";
import { ListingPhotoUploader } from "@/components/features/market/listing-photo-uploader";
import { VESSEL_TYPES, type CreateListingState } from "@/types/market";

export function NewListingForm({ loggedIn }: { loggedIn: boolean }) {
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [state, formAction, pending] = useActionState<CreateListingState, FormData>(
    createMarketListing,
    null,
  );

  if (!loggedIn) {
    return (
      <div className="space-y-4 rounded-2xl border border-slate-300 bg-white p-8 text-center">
        <h2 className="text-xl font-extrabold text-navy">로그인 후 내 배를 안전하게 등록하세요</h2>
        <p className="text-base text-slate-700">
          허위 매물 방지를 위해 회원 본인 확인 후 실물 사진과 매물 등록이 가능합니다.
        </p>
        <Link
          href="/login"
          className="inline-flex min-h-[52px] items-center justify-center rounded-xl bg-navy px-8 text-base font-bold text-white"
        >
          로그인 / 회원가입 하러 가기
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-6 rounded-2xl border border-slate-300 bg-white p-6 sm:p-8">
      <input type="hidden" name="imageUrls" value={JSON.stringify(imageUrls)} />

      <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50/70 p-4 text-sm font-semibold text-slate-800">
        <ShieldCheck className="size-5 shrink-0 text-brass" aria-hidden />
        <span>
          선박등록원부와 선박검사증서 보유 여부를 정확히 체크해 주시면 구매자 문의율이 훨씬 높아집니다.
        </span>
      </div>

      {/* 1. 판매자 유형 */}
      <div>
        <span className="mb-2 block text-base font-extrabold text-navy">1. 등록 구분 선택</span>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex min-h-[56px] cursor-pointer items-center gap-3 rounded-xl border-2 border-slate-300 bg-ivory px-4 py-3 font-bold text-slate-900 has-[:checked]:border-navy has-[:checked]:bg-slate-100">
            <input type="radio" name="sellerType" value="private" defaultChecked className="size-5 accent-navy" />
            <div>
              <p className="text-base">개인 선주 직거래</p>
              <p className="text-xs font-normal text-slate-600">본인 소유 레저보트·요트 직접 판매</p>
            </div>
          </label>
          <label className="flex min-h-[56px] cursor-pointer items-center gap-3 rounded-xl border-2 border-slate-300 bg-ivory px-4 py-3 font-bold text-slate-900 has-[:checked]:border-navy has-[:checked]:bg-slate-100">
            <input type="radio" name="sellerType" value="dealer" className="size-5 accent-navy" />
            <div>
              <p className="text-base">인증 마린딜러 매물</p>
              <p className="text-xs font-normal text-slate-600">상사·브로커리지 점검 완료 매물</p>
            </div>
          </label>
        </div>
      </div>

      {/* 2. 실물 사진 다중 업로드 */}
      <div>
        <span className="mb-2 block text-base font-extrabold text-navy">2. 선박 실물 사진 등록</span>
        <ListingPhotoUploader urls={imageUrls} onChange={setImageUrls} />
      </div>

      {/* 3. 선종 및 제조사 */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="vesselType" className="mb-2 block text-base font-extrabold text-navy">
            3. 선박 종류
          </label>
          <select
            id="vesselType"
            name="vesselType"
            className="min-h-[52px] w-full rounded-xl border border-slate-300 bg-white px-4 text-base font-semibold text-slate-900"
          >
            {VESSEL_TYPES.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label} ({v.hint})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="manufacturer" className="mb-2 block text-base font-extrabold text-navy">
            4. 제조사 (조선소)
          </label>
          <input
            id="manufacturer"
            name="manufacturer"
            required
            placeholder="예: 야마하, 베네토, 퀘이크실버, 씨두"
            className="min-h-[52px] w-full rounded-xl border border-slate-300 px-4 text-base text-slate-900"
          />
        </div>
      </div>

      <div>
        <label htmlFor="title" className="mb-2 block text-base font-extrabold text-navy">
          5. 매물 제목 (모델명 및 핵심 특징)
        </label>
        <input
          id="title"
          name="title"
          required
          placeholder="예: 2020년식 야마하 UF-27 피싱보트 · 200마력 풀옵션"
          className="min-h-[52px] w-full rounded-xl border border-slate-300 px-4 text-base text-slate-900"
        />
      </div>

      {/* 4. 핵심 제원 4종 */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="modelYear" className="mb-2 block text-sm font-extrabold text-navy">
            진수 연식 (년)
          </label>
          <input
            id="modelYear"
            name="modelYear"
            type="number"
            min={1980}
            max={2027}
            defaultValue={2020}
            required
            className="min-h-[52px] w-full rounded-xl border border-slate-300 px-4 text-base font-bold tabular-nums"
          />
        </div>
        <div>
          <label htmlFor="lengthFt" className="mb-2 block text-sm font-extrabold text-navy">
            선체 길이 (피트 ft)
          </label>
          <input
            id="lengthFt"
            name="lengthFt"
            type="number"
            min={5}
            max={200}
            defaultValue={24}
            required
            className="min-h-[52px] w-full rounded-xl border border-slate-300 px-4 text-base font-bold tabular-nums"
          />
        </div>
        <div>
          <label htmlFor="engineHours" className="mb-2 block text-sm font-extrabold text-navy">
            엔진 가동시간 (시간)
          </label>
          <input
            id="engineHours"
            name="engineHours"
            type="number"
            min={0}
            defaultValue={250}
            required
            className="min-h-[52px] w-full rounded-xl border border-slate-300 px-4 text-base font-bold tabular-nums"
          />
        </div>
        <div>
          <label htmlFor="priceManwon" className="mb-2 block text-sm font-extrabold text-navy">
            희망 가격 (만원 단위)
          </label>
          <input
            id="priceManwon"
            name="priceManwon"
            type="number"
            min={0}
            placeholder="예: 5500 (5,500만원)"
            required
            className="min-h-[52px] w-full rounded-xl border border-slate-300 px-4 text-base font-bold tabular-nums"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="engineSpec" className="mb-2 block text-base font-extrabold text-navy">
            6. 엔진 브랜드 및 마력
          </label>
          <input
            id="engineSpec"
            name="engineSpec"
            required
            placeholder="예: 야마하 F200 선외기 (200마력)"
            className="min-h-[52px] w-full rounded-xl border border-slate-300 px-4 text-base text-slate-900"
          />
        </div>
        <div>
          <label htmlFor="marinaLocation" className="mb-2 block text-base font-extrabold text-navy">
            7. 현재 계류 마리나 / 보관 지역
          </label>
          <input
            id="marinaLocation"
            name="marinaLocation"
            required
            placeholder="예: 부산 수영만 요트경기장 / 경남 통영"
            className="min-h-[52px] w-full rounded-xl border border-slate-300 px-4 text-base text-slate-900"
          />
        </div>
      </div>

      {/* 5. 서류 및 옵션 체크 */}
      <div>
        <span className="mb-2 block text-base font-extrabold text-navy">8. 보유 서류 및 포함 품목</span>
        <div className="flex flex-wrap gap-3">
          <label className="inline-flex min-h-[48px] cursor-pointer items-center gap-2.5 rounded-xl border border-slate-300 bg-ivory px-4 py-2 text-base font-bold text-slate-800">
            <input type="checkbox" name="hasRegistryDoc" defaultChecked className="size-5 accent-navy" />
            <span>동력수상레저기구 등록원부 보유</span>
          </label>
          <label className="inline-flex min-h-[48px] cursor-pointer items-center gap-2.5 rounded-xl border border-slate-300 bg-ivory px-4 py-2 text-base font-bold text-slate-800">
            <input type="checkbox" name="hasInspectionDoc" defaultChecked className="size-5 accent-navy" />
            <span>선박검사증서 유효</span>
          </label>
          <label className="inline-flex min-h-[48px] cursor-pointer items-center gap-2.5 rounded-xl border border-slate-300 bg-ivory px-4 py-2 text-base font-bold text-slate-800">
            <input type="checkbox" name="hasTrailer" className="size-5 accent-navy" />
            <span>보트 트레일러 포함</span>
          </label>
        </div>
      </div>

      <div>
        <label htmlFor="description" className="mb-2 block text-base font-extrabold text-navy">
          9. 선체 상태 및 정비 이력 설명
        </label>
        <textarea
          id="description"
          name="description"
          required
          rows={6}
          placeholder="최근 소모품 교환 내역, 장착된 어탐기·항해장비, 선저 도장 상태 등을 자세히 적어 주세요."
          className="w-full rounded-xl border border-slate-300 p-4 text-base leading-relaxed text-slate-900"
        />
      </div>

      {state && !state.ok && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-base font-bold text-red-700">
          {state.message}
        </p>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <Link
          href="/market"
          className="inline-flex min-h-[52px] items-center justify-center rounded-xl border border-slate-300 bg-white px-6 text-base font-bold text-slate-800 hover:bg-slate-50"
        >
          취소
        </Link>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-[52px] items-center justify-center rounded-xl bg-navy px-8 text-base font-extrabold text-white disabled:opacity-50"
        >
          {pending ? "등록 중…" : "매물 등록 완료하기"}
        </button>
      </div>
    </form>
  );
}
