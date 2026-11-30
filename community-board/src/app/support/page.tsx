import Link from "next/link";
import type { Metadata } from "next";
import { Camera, FileCheck2, HelpCircle, PhoneCall, ShieldAlert } from "lucide-react";

export const metadata: Metadata = { title: "선박서류 · 고객안내 센터" };

export default function SupportPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 space-y-6">

      <div className="my-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-slate-900 bg-amber-50 p-5">
        <div>
          <span className="inline-block rounded-md bg-amber-400 px-2.5 py-0.5 text-xs font-extrabold text-slate-950">
            필독 체크리스트
          </span>
          <h2 className="mt-1 text-lg font-extrabold text-slate-900">
            한국 국내 선박 &amp; 일본 직수입 4단계 안전 거래 가이드
          </h2>
          <p className="mt-0.5 text-sm text-slate-700">
            선체식별번호(HIN)·등록원부 조회부터 일본 수출말소·국내 검사 절차까지 한눈에 확인하세요. 검사·등록 기관과 절차는 선종과 크기에 따라 다르므로, 마지막에는 공식 기관 안내를 꼭 확인하세요.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/guide?tab=korea"
            className="inline-flex min-h-[44px] items-center rounded-xl bg-slate-900 px-4 text-sm font-extrabold text-white hover:opacity-95"
          >
            🇰🇷 한국 거래 가이드
          </Link>
          <Link
            href="/guide?tab=japan"
            className="inline-flex min-h-[44px] items-center rounded-xl bg-amber-400 px-4 text-sm font-extrabold text-slate-950 hover:bg-amber-300"
          >
            🇯🇵 일본 직수입 가이드
          </Link>
        </div>
      </div>

      <section className="rounded-2xl border border-navy/20 bg-navy p-6 text-white sm:p-8">
        <h1 className="text-2xl font-extrabold sm:text-3xl">마린딜러 고객안내 · 선박서류 도우미</h1>
        <p className="mt-2 max-w-2xl text-base leading-relaxed text-slate-200">
          중고 보트·요트 거래가 처음이시거나 컴퓨터로 매물 사진·서류를 올리기 어려우신 분들을 위해
          필수 확인 절차와 접수 방법을 큰 안내 카드로 정리했습니다.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <article id="registry" className="space-y-3 rounded-2xl border border-slate-300 bg-white p-6">
          <div className="inline-flex size-12 items-center justify-center rounded-xl bg-navy text-white">
            <FileCheck2 className="size-6" aria-hidden />
          </div>
          <h2 className="text-xl font-extrabold text-navy">1. 동력수상레저기구 등록원부 확인</h2>
          <p className="text-base leading-relaxed text-slate-700">
            잔금 지급 전 반드시 관할 시·군·구청 또는 수상레저종합정보시스템에서
            <strong> 압류·저당권 설정 여부</strong>와 실제 소유자 일치를 확인하셔야 합니다.
          </p>
          <Link
            href="/board?c=contract"
            className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-navy px-4 text-sm font-bold text-navy hover:bg-slate-50"
          >
            명의이전 · 등록원부 질문 게시판 보기
          </Link>
        </article>

        <article id="inspection" className="space-y-3 rounded-2xl border border-slate-300 bg-white p-6">
          <div className="inline-flex size-12 items-center justify-center rounded-xl bg-navy text-white">
            <HelpCircle className="size-6" aria-hidden />
          </div>
          <h2 className="text-xl font-extrabold text-navy">2. 선박안전기술공단(KOMSA) 정기검사</h2>
          <p className="text-base leading-relaxed text-slate-700">
            선박검사증서의 <strong>유효기간 만료일</strong>과 엔진 마력 변경 승인 여부를 확인하세요.
            미검사 선박은 운항 시 과태료 대상이 될 수 있습니다.
          </p>
          <Link
            href="/board?c=inspection"
            className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-navy px-4 text-sm font-bold text-navy hover:bg-slate-50"
          >
            선체 · 선외기 검수 노하우 보기
          </Link>
        </article>

        <article id="photo-help" className="space-y-3 rounded-2xl border border-slate-300 bg-white p-6">
          <div className="inline-flex size-12 items-center justify-center rounded-xl bg-amber-600 text-white">
            <Camera className="size-6" aria-hidden />
          </div>
          <h2 className="text-xl font-extrabold text-navy">3. 어르신 매물 사진 · 제원 등록 도우미</h2>
          <p className="text-base leading-relaxed text-slate-700">
            선체 좌·우측, 조타석, 엔진 계기판(가동시간), 선외기 명판 사진을 찍어두신 뒤
            매물 등록 화면의 안내 순서대로만 입력하시면 바로 게시됩니다.
          </p>
          <Link
            href="/market/new"
            className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-navy px-4 text-sm font-bold text-white hover:opacity-95"
          >
            매물 등록 화면 바로가기
          </Link>
        </article>

        <article className="space-y-3 rounded-2xl border border-slate-300 bg-white p-6">
          <div className="inline-flex size-12 items-center justify-center rounded-xl bg-slate-800 text-white">
            <ShieldAlert className="size-6" aria-hidden />
          </div>
          <h2 className="text-xl font-extrabold text-navy">4. 허위 매물 · 의심 거래 신고 안내</h2>
          <p className="text-base leading-relaxed text-slate-700">
            시세보다 지나치게 저렴하거나 선입금·계약금만 요구하는 경우 거래를 중단하시고
            분쟁·신고 게시판에 사례를 공유해 다른 선주분들의 피해를 막아주세요.
          </p>
          <Link
            href="/board?c=dispute"
            className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-slate-300 bg-[#FAF9F6] px-4 text-sm font-bold text-slate-900 hover:bg-slate-100"
          >
            분쟁 · 의심 거래 게시판 이동
          </Link>
        </article>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-300 bg-[#FAF9F6] p-6">
        <div className="flex items-center gap-3">
          <PhoneCall className="size-7 shrink-0 text-navy" aria-hidden />
          <div>
            <h2 className="text-lg font-extrabold text-navy">인증 마린딜러 입점 및 제휴 문의</h2>
            <p className="text-sm text-slate-700">
              사업자등록증 및 마리나·정비소 확인 후 인증딜러 공식 배지를 부여해 드립니다.
            </p>
          </div>
        </div>
        <Link
          href="/profile"
          className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-navy px-6 text-base font-bold text-white"
        >
          내 정보에서 인증딜러 신청하기
        </Link>
      </section>
    </main>
  );
}
