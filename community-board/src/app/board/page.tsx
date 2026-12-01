import { connection } from "next/server";
import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { PenSquare } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUserId } from "@/lib/auth";
import { signOut } from "@/app/actions/auth";
import { SeniorBoardList } from "@/components/features/board/senior-board-list";
import {
  BOARD_CATEGORIES,
  isBoardCategory,
  type BoardCategoryId,
  type BoardPostRow,
  type MyVote,
} from "@/types/board";

export const metadata: Metadata = { title: "게시판" };

const PAGE_SIZE = 50;

async function BoardData({ category }: { category: BoardCategoryId | null }) {
  await connection();
  const userId = await getCurrentUserId();

  const posts = await prisma.boardPost.findMany({
    where: category ? { category } : {},
    orderBy: { createdAt: "desc" },
    take: PAGE_SIZE,
    select: {
      id: true,
      title: true,
      viewCount: true,
      commentCount: true,
      upvotes: true,
      downvotes: true,
      netScore: true,
      isPopular: true,
      category: true,
      hasImage: true,
      hasSpecSheet: true,
      createdAt: true,
      author: {
        select: {
          nickname: true,
            isAdmin: true,
          level: true,
          isVerifiedDealer: true,
          companyName: true,
        },
      },
      votes: { where: { userId: userId ?? "" }, select: { value: true }, take: 1 },
    },
  });

  const rows: BoardPostRow[] = posts.map((p) => ({
    id: p.id,
    title: p.title,
    authorNickname: p.author.nickname,
    authorLevel: p.author.level,
    isVerifiedDealer: p.author.isVerifiedDealer,
    companyName: p.author.companyName,
    viewCount: p.viewCount,
    commentCount: p.commentCount,
    upvotes: p.upvotes,
    downvotes: p.downvotes,
    netScore: p.netScore,
    isPopular: p.isPopular,
    category: p.category,
    hasImage: p.hasImage,
    hasSpecSheet: p.hasSpecSheet,
    createdAt: p.createdAt.toISOString(),
    myVote: (userId ? (p.votes[0]?.value ?? 0) : 0) as MyVote,
  }));

  return <SeniorBoardList initialPosts={rows} />;
}

async function AuthButton() {
  await connection();
  const userId = await getCurrentUserId();
  if (!userId) {
    return (
      <Link
        href="/login"
        className="inline-flex min-h-[48px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-base font-bold text-slate-800 hover:bg-slate-100"
      >
        로그인
      </Link>
    );
  }
  return (
    <form action={signOut}>
      <button
        type="submit"
        className="inline-flex min-h-[48px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-base font-bold text-slate-800 hover:bg-slate-100"
      >
        로그아웃
      </button>
    </form>
  );
}

function CategoryChips({ active }: { active: BoardCategoryId | null }) {
  const chip =
    "inline-flex min-h-[48px] items-center justify-center rounded-lg border px-4 text-base font-bold transition-colors";
  const on = "border-navy bg-navy text-white";
  const off = "border-slate-300 bg-white text-slate-800 hover:border-slate-500 hover:bg-slate-50";
  return (
    <nav aria-label="거래 단계별 보기" className="mb-4 flex flex-wrap gap-2">
      <Link href="/board" aria-current={active === null ? "page" : undefined} className={`${chip} ${active === null ? on : off}`}>
        전체 분야
      </Link>
      {BOARD_CATEGORIES.map((c) => (
        <Link
          key={c.id}
          href={`/board?c=${c.id}`}
          title={c.hint}
          aria-current={active === c.id ? "page" : undefined}
          className={`${chip} ${active === c.id ? on : off}`}
        >
          {c.label}
        </Link>
      ))}
    </nav>
  );
}

async function BoardContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const { c } = await searchParams;
  const raw = Array.isArray(c) ? c[0] : c;
  const category = isBoardCategory(raw) ? raw : null;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-navy sm:text-3xl">거래 경험 · 질문 게시판</h1>
          <p className="mt-1 text-base text-slate-600">
            중고 요트·보트 거래 경험과 정비 질문을 거래 단계별로 편하게 나눠 보세요.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href={category ? `/board/new?c=${category}` : "/board/new"}
            className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-lg bg-navy px-5 text-base font-bold text-white hover:opacity-95"
          >
            <PenSquare className="size-4" aria-hidden />
            <span>새 글 쓰기</span>
          </Link>
          <AuthButton />
        </div>
      </div>

      <CategoryChips active={category} />

      <ul className="mb-5 list-disc space-y-1 rounded-xl border border-slate-200 bg-white px-8 py-3.5 text-sm leading-relaxed text-slate-700">
        <li>이 게시판의 글은 이용자 개인의 경험·의견이며, 마린딜러가 확인하거나 검토한 내용이 아닙니다.</li>
        <li>사기가 의심되어도 &quot;사기&quot;로 단정하지 말고 &quot;의심 거래&quot;로 적어 주세요.</li>
        <li>신고는 피해를 본 분이 공식 기관에 직접 해야 합니다. 마린딜러는 수사기관이 아닙니다.</li>
      </ul>

      <Suspense fallback={<p className="py-12 text-center text-base text-slate-600">글 목록을 불러오는 중…</p>}>
        <BoardData category={category} />
      </Suspense>
    </>
  );
}

export default function BoardPage(props: PageProps<"/board">) {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6">
      <Suspense fallback={<p className="py-12 text-center text-base text-slate-600">불러오는 중…</p>}>
        <BoardContent searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
