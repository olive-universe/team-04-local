"use client";

import { useEffect } from "react";
import Link from "next/link";

/** 화면을 그리다 오류가 났을 때 보이는 화면 (2026-11-30 · 완성도 3단계). 오류 내용은 화면에 보이지 않는다. */
export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-24 text-center">
      <h1 className="text-3xl font-black tracking-tight text-navy sm:text-4xl">잠시 문제가 생겼어요.</h1>
      <p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-slate-600">
        다시 시도해도 같다면 잠시 뒤에 다시 들어와 주세요.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex min-h-[48px] items-center justify-center rounded-lg bg-navy px-5 text-base font-bold text-white hover:opacity-95"
        >
          다시 시도
        </button>
        <Link
          href="/"
          className="inline-flex min-h-[48px] items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-base font-bold text-slate-800 hover:border-slate-500"
        >
          홈으로
        </Link>
      </div>
    </main>
  );
}
