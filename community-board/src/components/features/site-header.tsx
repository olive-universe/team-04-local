"use client";

import { MarineActivityDrawer } from "@/components/features/market/marine-activity-drawer";
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Anchor,
  BadgeCheck,
  Compass,
  FileCheck2,
  Grid,
  LogOut,
  MessageSquareText,
  PlusCircle,
  ShieldCheck,
  User,
  UserCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { FontScaleToggleBar } from "@/components/features/board/font-scale-provider";
import { signOutUser } from "@/app/actions/logout";
import type { HeaderUserProfile } from "@/lib/current-user-profile";

const PRIMARY_NAV = [
  { href: "/board", label: "거래 · 정비 커뮤니티", icon: MessageSquareText },
  { href: "/market", label: "회원 매물장터", icon: Compass },
  { href: "/market/new", label: "내 배 팔기", icon: PlusCircle },
  { href: "/support", label: "선박서류 · 고객안내", icon: FileCheck2 },
] as const;

/** 내 거래함(활동 서랍)은 숨김: 이 기기의 브라우저에만 저장되는 기능(2026-11-30 기능 줄이기). true로 바꾸면 다시 보임 */
const SHOW_ACTIVITY_DRAWER = false;

export function SiteHeader({ user = null }: { user?: HeaderUserProfile | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      const res = await signOutUser();
      if (!res.ok) throw new Error("logout failed");
      toast.success("로그아웃되었습니다.");
      router.push("/board");
      router.refresh();
    } catch {
      toast.error("로그아웃 처리 중 오류가 발생했습니다.");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link
          prefetch={true}
          href="/board"
          className="group flex items-center gap-3"
          aria-label="마린딜러 홈"
        >
          <span
            aria-hidden
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-[#0F2338]/15 bg-white text-[#0F2338] shadow-2xs transition-colors group-hover:border-[#0F2338]/35 group-hover:bg-slate-50"
          >
            <svg
              viewBox="0 0 36 36"
              className="size-8"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <circle cx="18" cy="18" r="14.5" stroke="#0F2338" strokeWidth="2.4" />
              <path
                d="M18 1.5V5.5M18 30.5V34.5M1.5 18H5.5M30.5 18H34.5"
                stroke="#0F2338"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="18" cy="10.2" r="1.7" stroke="#0F2338" strokeWidth="1.8" />
              <path
                d="M18 12V25.2M14.2 15.6H21.8"
                stroke="#0F2338"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              <path
                d="M11.6 20.5C11.6 24.1 14.5 26.8 18 26.8C21.5 26.8 24.4 24.1 24.4 20.5"
                stroke="#0F2338"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              <path
                d="M10.2 21.6L11.6 20.1L13.1 21.6M22.9 21.6L24.4 20.1L25.8 21.6"
                stroke="#0F2338"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M25.5 9.5L19.8 17.2L16.2 19.8L10.5 26.5L16.2 18.8L19.8 16.2L25.5 9.5Z"
                fill="#0F2338"
              />
            </svg>
          </span>
          <div className="min-w-0">
            <span className="block text-xl font-black leading-none tracking-tight text-[#0F2338]">
              마린딜러
            </span>
            <p className="mt-1 truncate text-xs font-medium leading-snug text-slate-600">
              선주·인증딜러 매물 및 정비 광장
            </p>
          </div>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <FontScaleToggleBar />

          {user ? (
            <>
              <Link
                prefetch={true}
                href="/profile"
                title="클릭하시면 닉네임 변경 및 인증딜러 신청 페이지로 이동합니다"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-navy/25 bg-[#FAF9F6] px-3.5 text-sm font-extrabold text-navy hover:border-navy hover:bg-slate-50"
              >
                <User className="size-4 shrink-0 text-navy" aria-hidden />
                <span>{user.nickname}님</span>

                {user.isAdmin && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-navy px-2 py-0.5 text-xs font-extrabold text-amber-300">
                    <ShieldCheck className="size-3.5" aria-hidden />
                    관리자
                  </span>
                )}

                {user.isVerifiedDealer && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-400 px-2 py-0.5 text-xs font-extrabold text-navy">
                    <BadgeCheck className="size-3.5" aria-hidden />
                    {user.companyName || "인증딜러"}
                  </span>
                )}
              </Link>

              <button
                type="button"
                disabled={loggingOut}
                onClick={() => void handleLogout()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                <LogOut className="size-4" aria-hidden />
                <span>{loggingOut ? "로그아웃 중…" : "로그아웃"}</span>
              </button>
            </>
          ) : (
            <Link
              prefetch={true}
              href="/login"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-bold text-slate-800 hover:bg-slate-100"
            >
              <UserCheck className="size-4 text-navy" aria-hidden />
              <span>로그인</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-navy px-4 text-sm font-bold text-white hover:opacity-95"
          >
            {menuOpen ? <X className="size-4" aria-hidden /> : <Grid className="size-4" aria-hidden />}
            <span>{menuOpen ? "메뉴 닫기" : "전체메뉴"}</span>
          </button>
        </div>
      </div>

      <nav aria-label="주요 서비스 메뉴" className="border-t border-slate-200 bg-[#FAF9F6]">
        <div className="mx-auto flex w-full max-w-5xl gap-2 overflow-x-auto px-4 py-2.5">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/market/new"
                ? pathname === "/market/new"
                : pathname === item.href || (item.href !== "/market" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-xl border px-4 text-base font-extrabold transition-colors ${
                  isActive
                    ? "border-navy bg-navy text-white shadow-2xs"
                    : "border-slate-300 bg-white text-slate-900 hover:border-navy hover:bg-slate-50"
                }`}
              >
                <Icon className="size-4 shrink-0" aria-hidden />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
        {SHOW_ACTIVITY_DRAWER && <MarineActivityDrawer />}
      </nav>

      {menuOpen && (
        <div className="border-t border-slate-300 bg-white shadow-xl">
          <div className="mx-auto grid w-full max-w-5xl gap-5 px-4 py-6 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4">
              <h2 className="mb-3 flex items-center gap-1.5 text-base font-extrabold text-navy">
                <MessageSquareText className="size-4 text-amber-600" aria-hidden />
                거래 · 정비 커뮤니티
              </h2>
              <ul className="space-y-2 text-base font-semibold text-slate-800">
                <li><Link prefetch={true} href="/board" onClick={() => setMenuOpen(false)} className="block py-1 hover:text-navy hover:underline">전체 게시판 · 베스트 답변</Link></li>
                <li><Link prefetch={true} href="/board?c=prepurchase" onClick={() => setMenuOpen(false)} className="block py-1 hover:text-navy hover:underline">매수 전 확인 · 시세 문의</Link></li>
                <li><Link prefetch={true} href="/board?c=japan_import" onClick={() => setMenuOpen(false)} className="block py-1 font-extrabold text-amber-700 hover:underline">일본 직수입 분석 · 엔화 계산기</Link></li>
                <li><Link prefetch={true} href="/board?c=inspection" onClick={() => setMenuOpen(false)} className="block py-1 hover:text-navy hover:underline">선체 · 선외기 검수 노하우</Link></li>
                <li><Link prefetch={true} href="/board?c=contract" onClick={() => setMenuOpen(false)} className="block py-1 hover:text-navy hover:underline">계약 · 명의이전 절차</Link></li>
                <li><Link prefetch={true} href="/board?c=dispute" onClick={() => setMenuOpen(false)} className="block py-1 hover:text-navy hover:underline">분쟁 · 의심 거래 주의</Link></li>
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4">
              <h2 className="mb-3 flex items-center gap-1.5 text-base font-extrabold text-navy">
                <Anchor className="size-4 text-amber-600" aria-hidden />
                회원 매물장터
              </h2>
              <ul className="space-y-2 text-base font-semibold text-slate-800">
                <li><Link prefetch={true} href="/market" onClick={() => setMenuOpen(false)} className="block py-1 hover:text-navy hover:underline">전체 등록 매물 보기</Link></li>
                <li><Link prefetch={true} href="/market?type=yacht" onClick={() => setMenuOpen(false)} className="block py-1 hover:text-navy hover:underline">크루저 · 요트 매물</Link></li>
                <li><Link prefetch={true} href="/market?type=fishing" onClick={() => setMenuOpen(false)} className="block py-1 hover:text-navy hover:underline">낚시 · 피싱보트 매물</Link></li>
                <li><Link prefetch={true} href="/market?type=jetski" onClick={() => setMenuOpen(false)} className="block py-1 hover:text-navy hover:underline">제트스키 · PWC 매물</Link></li>
                <li><Link prefetch={true} href="/market/new" onClick={() => setMenuOpen(false)} className="block py-1 font-extrabold text-amber-700 hover:underline">+ 내 배 팔기 / 매물 등록</Link></li>
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4">
              <h2 className="mb-3 flex items-center gap-1.5 text-base font-extrabold text-navy">
                <FileCheck2 className="size-4 text-amber-600" aria-hidden />
                회원 · 인증딜러 · 고객안내
              </h2>
              <ul className="space-y-2 text-base font-semibold text-slate-800">
                <li><Link prefetch={true} href="/profile" onClick={() => setMenuOpen(false)} className="block py-1 font-extrabold text-navy hover:underline">내 닉네임 · 인증딜러 신청</Link></li>
                {user?.isAdmin && (
                  <li><Link prefetch={true} href="/admin/dealers" onClick={() => setMenuOpen(false)} className="block py-1 font-extrabold text-amber-700 hover:underline">운영자 인증딜러 심사함</Link></li>
                )}
                <li><Link prefetch={true} href="/support#registry" onClick={() => setMenuOpen(false)} className="block py-1 hover:text-navy hover:underline">동력수상레저기구 등록원부 안내</Link></li>
                <li><Link prefetch={true} href="/support#inspection" onClick={() => setMenuOpen(false)} className="block py-1 hover:text-navy hover:underline">선박안전기술공단(KOMSA) 검사 안내</Link></li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
