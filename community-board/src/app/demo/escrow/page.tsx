import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { EscrowDemo } from "@/components/features/demo/escrow-demo";

export const metadata: Metadata = { title: "에스크로 4단계 설계안 시연 (가상)" };

export default function EscrowDemoPage() {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-5 px-4 py-6">
      <Link
        href="/market"
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-base font-bold text-slate-800 hover:bg-slate-50"
      >
        <ArrowLeft className="size-4" aria-hidden />
        매물장터로 돌아가기
      </Link>

      <header className="space-y-1">
        <h1 className="text-2xl font-extrabold text-navy">마일스톤 에스크로 4단계 설계안 시연</h1>
        <p className="text-base text-slate-700">
          돈을 한 번에 넘기지 않고 단계마다 조건을 확인하며 넘기는 방식의 설계안입니다. 단계를 눌러 보며 어떻게 흘러가는지
          확인해 보세요.
        </p>
      </header>

      <EscrowDemo />
    </main>
  );
}
