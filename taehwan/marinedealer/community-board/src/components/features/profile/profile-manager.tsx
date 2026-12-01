"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import {
  Anchor,
  BadgeCheck,
  Building2,
  Camera,
  CheckCircle2,
  Clock,
  Loader2,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import {
  applyVerifiedDealer,
  updateMyProfile,
  type ActionFeedback,
} from "@/app/actions/profile";
import { uploadMarketListingImage } from "@/app/actions/market-upload";

export type UserProfileData = {
  id: string;
  nickname: string;
  activeRegion: string | null;
  phone: string | null;
  isVerifiedDealer: boolean;
  dealerStatus: string;
  companyName: string | null;
  businessRegNo: string | null;
  dealerSpecialty: string | null;
  businessLicenseUrl: string | null;
};

export function ProfileManager({ profile }: { profile: UserProfileData }) {
  const [profileState, profileAction, profilePending] = useActionState<ActionFeedback, FormData>(
    updateMyProfile,
    null,
  );
  const [dealerState, dealerAction, dealerPending] = useActionState<ActionFeedback, FormData>(
    applyVerifiedDealer,
    null,
  );

  const [licenseUrl, setLicenseUrl] = useState<string>(profile.businessLicenseUrl ?? "");
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  async function handleLicenseFile(file: File | undefined) {
    if (!file) return;
    setUploadingDoc(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await uploadMarketListingImage(fd);
    if (res.ok) {
      setLicenseUrl(res.url);
      toast.success("사업자등록증 사진이 첨부되었습니다.");
    } else {
      toast.error(res.message);
    }
    setUploadingDoc(false);
  }

  return (
    <div className="space-y-6">
      {/* 상단 내 회원 등급 · 인증 상태 요약 배너 */}
      <section className="rounded-2xl border border-navy/20 bg-navy p-6 text-white sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-white/10 text-amber-300">
              <Anchor className="size-8" aria-hidden />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold">{profile.nickname}</h1>
                {profile.isVerifiedDealer ? (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-3 py-1 text-xs font-extrabold text-navy">
                    <BadgeCheck className="size-4" aria-hidden />
                    {profile.companyName || "인증 마린딜러"}
                  </span>
                ) : (
                  <span className="rounded-lg bg-white/15 px-3 py-1 text-xs font-bold text-slate-200">
                    일반 선주 회원
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-slate-300">
                {profile.activeRegion ? `주 활동 해역: ${profile.activeRegion}` : "활동 해역을 설정해 주세요"}
                {profile.dealerSpecialty ? ` · 전문 분야: ${profile.dealerSpecialty}` : ""}
              </p>
            </div>
          </div>

          <Link
            href="/admin/dealers"
            className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 text-sm font-bold text-white hover:bg-white/20"
          >
            <ShieldCheck className="size-4 text-amber-300" aria-hidden />
            <span>운영자 딜러 심사함 열기</span>
          </Link>
        </div>
      </section>

      {/* 1. 기본 활동 프로필 설정 */}
      <section className="rounded-2xl border border-slate-300 bg-white p-6 sm:p-8">
        <div className="mb-5 flex items-center gap-2">
          <UserCheck className="size-6 text-navy" aria-hidden />
          <h2 className="text-xl font-extrabold text-navy">1. 내 활동 닉네임 및 해역 설정</h2>
        </div>

        <form action={profileAction} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="nickname" className="mb-2 block text-base font-extrabold text-navy">
                활동 닉네임 (게시판·댓글 표시 이름)
              </label>
              <input
                id="nickname"
                name="nickname"
                required
                minLength={2}
                maxLength={20}
                defaultValue={profile.nickname}
                placeholder="예: 수영만선주, 통영피싱맨"
                className="min-h-[52px] w-full rounded-xl border border-slate-300 px-4 text-base font-bold text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="activeRegion" className="mb-2 block text-base font-extrabold text-navy">
                주 활동 마리나 / 해역
              </label>
              <input
                id="activeRegion"
                name="activeRegion"
                defaultValue={profile.activeRegion ?? ""}
                placeholder="예: 부산 수영만, 경남 통영, 화성 전곡항"
                className="min-h-[52px] w-full rounded-xl border border-slate-300 px-4 text-base text-slate-900"
              />
            </div>
          </div>

          <div>
            <label htmlFor="phone" className="mb-2 block text-base font-extrabold text-navy">
              안심 연락처 (선택 · 매물 거래 및 딜러 인증 확인용)
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              defaultValue={profile.phone ?? ""}
              placeholder="예: 010-1234-5678"
              className="min-h-[52px] w-full max-w-md rounded-xl border border-slate-300 px-4 text-base text-slate-900"
            />
          </div>

          {profileState && (
            <p
              role="status"
              className={`rounded-xl px-4 py-3 text-base font-bold ${
                profileState.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
              }`}
            >
              {profileState.message}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={profilePending}
              className="inline-flex min-h-[52px] items-center justify-center rounded-xl bg-navy px-7 text-base font-extrabold text-white disabled:opacity-50"
            >
              {profilePending ? "저장 중…" : "내 기본 정보 저장하기"}
            </button>
          </div>
        </form>
      </section>

      {/* 2. 인증 마린딜러 신청 및 현황 */}
      <section className="rounded-2xl border border-slate-300 bg-white p-6 sm:p-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Building2 className="size-6 text-amber-600" aria-hidden />
            <h2 className="text-xl font-extrabold text-navy">2. 인증 마린딜러 공식 배지 신청</h2>
          </div>

          {profile.isVerifiedDealer ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-100 px-3.5 py-1.5 text-sm font-extrabold text-emerald-900">
              <CheckCircle2 className="size-4 text-emerald-700" />
              공식 인증 완료
            </span>
          ) : profile.dealerStatus === "PENDING" ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 px-3.5 py-1.5 text-sm font-extrabold text-amber-900">
              <Clock className="size-4 text-amber-700" />
              서류 심사 진행 중
            </span>
          ) : null}
        </div>

        <p className="mb-5 text-base leading-relaxed text-slate-700">
          선박 매매상사, 선외기·요트 정비소, 해외(일본) 직수입 대행 사업자 회원은 사업자 정보를 등록해
          <strong> [업체명 · 인증딜러] 공식 배지</strong>를 받으실 수 있습니다.
        </p>

        <form action={dealerAction} className="space-y-5">
          <input type="hidden" name="businessLicenseUrl" value={licenseUrl} />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="companyName" className="mb-2 block text-base font-extrabold text-navy">
                사업자 상호명 (업체명)
              </label>
              <input
                id="companyName"
                name="companyName"
                required
                defaultValue={profile.companyName ?? ""}
                placeholder="예: 부산마린브로커리지 / 한려선외기정비"
                className="min-h-[52px] w-full rounded-xl border border-slate-300 px-4 text-base font-bold text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="businessRegNo" className="mb-2 block text-base font-extrabold text-navy">
                사업자등록번호
              </label>
              <input
                id="businessRegNo"
                name="businessRegNo"
                required
                defaultValue={profile.businessRegNo ?? ""}
                placeholder="예: 123-45-67890"
                className="min-h-[52px] w-full rounded-xl border border-slate-300 px-4 text-base text-slate-900"
              />
            </div>
          </div>

          <div>
            <label htmlFor="dealerSpecialty" className="mb-2 block text-base font-extrabold text-navy">
              주요 전문 분야
            </label>
            <input
              id="dealerSpecialty"
              name="dealerSpecialty"
              required
              defaultValue={profile.dealerSpecialty ?? ""}
              placeholder="예: 일본 중고보트 직수입대행 · 야마하/얀마 선외기 정밀검수"
              className="min-h-[52px] w-full rounded-xl border border-slate-300 px-4 text-base text-slate-900"
            />
          </div>

          {/* 사업자등록증 증빙 사진 첨부 */}
          <div className="rounded-xl border border-slate-300 bg-[#FAF9F6] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-base font-extrabold text-navy">사업자등록증 사본 첨부</p>
                <p className="text-sm text-slate-600">
                  업태·종목 확인용이며 일반 회원에게는 공개되지 않습니다.
                </p>
              </div>
              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleLicenseFile(e.target.files?.[0])}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingDoc}
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-navy bg-white px-4 text-sm font-extrabold text-navy hover:bg-slate-50"
                >
                  {uploadingDoc ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      <span>업로드 중…</span>
                    </>
                  ) : (
                    <>
                      <Camera className="size-4" />
                      <span>{licenseUrl ? "등록증 사진 변경하기" : "등록증 사진 첨부하기"}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {licenseUrl && (
              <div className="mt-3 overflow-hidden rounded-lg border border-slate-300 bg-white p-2">
                <img
                  src={licenseUrl}
                  alt="첨부된 사업자등록증"
                  className="max-h-56 w-auto rounded object-contain"
                />
              </div>
            )}
          </div>

          <label className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-xl border border-slate-300 bg-amber-50/60 p-4 text-sm font-semibold text-slate-800">
            <input
              type="checkbox"
              name="pledgeAgreed"
              defaultChecked={profile.isVerifiedDealer || profile.dealerStatus === "PENDING"}
              className="mt-0.5 size-5 shrink-0 accent-navy"
            />
            <span>
              허위·미끼 매물 등록, 침수·사고 이력 은폐, 타인 매물 무단 도용 적발 시
              <strong> 즉시 인증 배지 박탈 및 영구 이용 정지</strong> 처분에 동의합니다.
            </span>
          </label>

          {dealerState && (
            <p
              role="status"
              className={`rounded-xl px-4 py-3 text-base font-bold ${
                dealerState.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
              }`}
            >
              {dealerState.message}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={dealerPending}
              className="inline-flex min-h-[52px] items-center justify-center rounded-xl bg-amber-500 px-7 text-base font-extrabold text-navy shadow-2xs hover:bg-amber-400 disabled:opacity-50"
            >
              {dealerPending
                ? "접수 중…"
                : profile.isVerifiedDealer
                  ? "인증딜러 정보 수정 신청"
                  : "인증 마린딜러 심사 신청하기"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
