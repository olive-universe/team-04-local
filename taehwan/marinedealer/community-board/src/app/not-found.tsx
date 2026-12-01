import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "페이지를 찾을 수 없어요" };

/** 없는 주소로 들어왔을 때 보이는 화면 (2026-11-30 · 완성도 3단계) */
export default function NotFound() {
  const btn =
    "inline-flex min-h-[48px] items-center justify-center rounded-lg px-5 text-base font-bold transition-colors";
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-24 text-center">
      <h1 className="text-3xl font-black tracking-tight text-navy sm:text-4xl">찾는 페이지가 없어요.</h1>
      <p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-slate-600">
        주소가 바뀌었거나 없어진 페이지일 수 있어요. 아래에서 다시 찾아보세요.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className={`${btn} bg-navy text-white hover:opacity-95`}>
          홈으로
        </Link>
        <Link href="/board" className={`${btn} border border-slate-300 bg-white text-slate-800 hover:border-slate-500`}>
          게시판
        </Link>
        <Link href="/guide" className={`${btn} border border-slate-300 bg-white text-slate-800 hover:border-slate-500`}>
          거래 전 확인 가이드
        </Link>
      </div>
    </main>
  );
}
