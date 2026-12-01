import { Suspense } from "react";
import type { Metadata } from "next";
import { Toaster } from "sonner";
import { SiteHeader } from "@/components/features/site-header";
import { SiteHeaderServer } from "@/components/features/site-header-server";
import { SiteFooter } from "@/components/features/site-footer";
import { FontScaleProvider } from "@/components/features/board/font-scale-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "마린딜러 커뮤니티", template: "%s · 마린딜러 커뮤니티" },
  description: "마린딜러 이용자가 중고 요트·보트 거래 경험과 질문을 나누는 커뮤니티",
  openGraph: { type: "website", locale: "ko_KR", siteName: "마린딜러 커뮤니티" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <FontScaleProvider>
          <Suspense fallback={<Suspense fallback={<div className="h-16 border-b border-slate-200 bg-white" />}>
        <SiteHeader user={null} />
      </Suspense>}>
            <Suspense fallback={<header className="h-16 border-b border-slate-200 bg-white" />}>
          <SiteHeaderServer />
        </Suspense>
          </Suspense>
          <Suspense fallback={null}>{children}</Suspense>
          <SiteFooter />
        </FontScaleProvider>
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
