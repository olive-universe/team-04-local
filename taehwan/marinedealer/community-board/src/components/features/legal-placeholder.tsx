import Link from "next/link";

/**
 * 이용약관·개인정보 처리 안내의 자리표시 화면 (2026-11-30 · 완성도 3단계).
 * 법무 확인 전이라 약관·처리 방침 문장을 지어내지 않는다. 글이 준비되면 이 부품 대신 실제 문서를 넣는다.
 */
export function LegalPlaceholder({ title }: { title: string }) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-black tracking-tight text-navy sm:text-4xl">{title}</h1>
      <p className="mt-4 text-base leading-relaxed text-slate-700">
        이 문서는 준비 중입니다. 법무 확인 전이라 내용을 적지 않았습니다.{" "}
        <span className="text-slate-500">[확인 필요: 법무 확인]</span>
      </p>
      <div className="mt-6 rounded-lg border border-slate-200 bg-white p-5 text-sm leading-relaxed text-slate-600">
        <p>지금 이 사이트는 시연용이며, 화면의 샘플 매물·금액·사진은 가상이거나 예시입니다.</p>
        <p className="mt-2">
          궁금한 점은 <Link href="/support" className="font-semibold text-[#0066cc] hover:underline">선박서류 · 고객안내</Link>를
          먼저 확인해 주세요.
        </p>
      </div>
      <Link
        href="/"
        className="mt-8 inline-flex min-h-[44px] items-center text-sm font-semibold text-[#0066cc] hover:underline"
      >
        홈으로 돌아가기
      </Link>
    </main>
  );
}
