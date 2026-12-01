"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, FileText, Flame, MessageSquare } from "lucide-react";
import { subscribeToBoardPosts } from "@/lib/realtime/board-realtime";
import { OptimisticVoteButton } from "@/components/features/board/optimistic-vote-button";
import { DealerBadge } from "@/components/features/board/dealer-badge";
import { useFontScale } from "@/components/features/board/font-scale-provider";
import { categoryLabel, type BoardPostRow, type MyVote, type VoteCounts } from "@/types/board";

type Tab = "all" | "popular";
type SortMode = "latest" | "popular" | "views";

const timeFmt = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const dateFmt = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "2-digit",
  day: "2-digit",
});
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" });

function formatPostDate(iso: string) {
  const d = new Date(iso);
  return dayKey.format(d) === dayKey.format(new Date())
    ? `오늘 ${timeFmt.format(d)}`
    : dateFmt.format(d);
}

type Props = { initialPosts: BoardPostRow[] };

/** 인기글 탭과 인기글 배지는 숨김(2026-11-30 기능 줄이기). true로 바꾸면 다시 보임 */
const SHOW_POPULAR = false;

export function SeniorBoardList({ initialPosts }: Props) {
  const router = useRouter();
  const { isLarge } = useFontScale();
  const [posts, setPosts] = useState(initialPosts);
  const [tab, setTab] = useState<Tab>("all");
  const [sortMode, setSortMode] = useState<SortMode>("latest");

  const [prevInitial, setPrevInitial] = useState(initialPosts);
  if (prevInitial !== initialPosts) {
    setPrevInitial(initialPosts);
    setPosts(initialPosts);
  }

  const handleSettled = useCallback((postId: string, counts: VoteCounts, myVote: MyVote) => {
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, ...counts, myVote } : p)));
  }, []);

  useEffect(
    () =>
      subscribeToBoardPosts({
        onUpdate: (row) =>
          setPosts((prev) =>
            prev.map((p) =>
              p.id === row.id
                ? {
                    ...p,
                    viewCount: row.viewCount,
                    commentCount: row.commentCount,
                    upvotes: row.upvotes,
                    downvotes: row.downvotes,
                    netScore: row.netScore,
                    isPopular: row.isPopular,
                  }
                : p,
            ),
          ),
        onInsert: () => router.refresh(),
        onDelete: (id) => setPosts((prev) => prev.filter((p) => p.id !== id)),
      }),
    [router],
  );

  const visiblePosts = useMemo(() => {
    const filtered = tab === "popular" ? posts.filter((p) => p.isPopular) : posts;
    const copied = [...filtered];
    if (sortMode === "popular") {
      copied.sort((a, b) => b.netScore - a.netScore);
    } else if (sortMode === "views") {
      copied.sort((a, b) => b.viewCount - a.viewCount);
    }
    return copied;
  }, [posts, tab, sortMode]);

  return (
    <section className="w-full space-y-4">
      {/* 보기 전환 및 정렬 버튼 (48px 터치 영역) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="tablist" aria-label="게시글 보기 선택" className="flex gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "all"}
            onClick={() => setTab("all")}
            className={`min-h-[48px] rounded-lg border px-4 font-bold transition-colors ${
              isLarge ? "text-lg" : "text-base"
            } ${
              tab === "all"
                ? "border-navy bg-navy text-white"
                : "border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
            }`}
          >
            전체글 보기
          </button>
          {SHOW_POPULAR && (
            <button
              type="button"
              role="tab"
              aria-selected={tab === "popular"}
              onClick={() => setTab("popular")}
              className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-lg border px-4 font-bold transition-colors ${
                isLarge ? "text-lg" : "text-base"
              } ${
                tab === "popular"
                  ? "border-navy bg-navy text-white"
                  : "border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
              }`}
            >
              <Flame className="size-4" aria-hidden />
              <span>추천 인기글</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5" role="group" aria-label="정렬 순서">
          {(
            [
              ["latest", "최신순"],
              ["popular", "추천순"],
              ["views", "조회순"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSortMode(key)}
              aria-pressed={sortMode === key}
              className={`min-h-[44px] rounded-lg border px-3 text-sm font-bold transition-colors ${
                sortMode === key
                  ? "border-slate-800 bg-slate-800 text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 고가독성 카드형 게시글 목록 */}
      {visiblePosts.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
          <p className={`font-semibold text-slate-700 ${isLarge ? "text-xl" : "text-lg"}`}>
            {tab === "popular" ? "아직 추천 인기글이 없어요." : "아직 등록된 글이 없어요."}
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {visiblePosts.map((post) => (
            <li
              key={post.id}
              className={`rounded-xl border bg-white p-4 sm:p-5 transition-colors ${
                post.isPopular ? "border-navy/40 bg-slate-50/70" : "border-slate-200 hover:border-slate-400"
              }`}
            >
              {/* 1줄: 거래 단계 배지 + 인기글 + 사진/서류 포함 안내 */}
              <div className="mb-2.5 flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-slate-300 bg-slate-100 px-2.5 py-1 text-sm font-bold text-slate-800">
                  {categoryLabel(post.category)}
                </span>

                {SHOW_POPULAR && post.isPopular && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-navy px-2.5 py-1 text-sm font-bold text-white">
                    <Flame className="size-3.5" aria-hidden />
                    인기글
                  </span>
                )}

                {post.hasImage && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-sm font-semibold text-slate-800">
                    <Camera className="size-4 text-navy" aria-hidden />
                    사진있음
                  </span>
                )}

                {post.hasSpecSheet && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-sm font-semibold text-slate-800">
                    <FileText className="size-4 text-navy" aria-hidden />
                    서류/제원
                  </span>
                )}
              </div>

              {/* 2줄: 크고 선명한 제목 + 댓글 수 */}
              <Link href={`/board/${post.id}`} className="group block">
                <h2
                  className={`font-bold leading-snug text-navy group-hover:underline ${
                    isLarge ? "text-xl sm:text-2xl" : "text-lg sm:text-xl"
                  }`}
                >
                  {post.title}
                  {post.commentCount > 0 && (
                    <span className="ml-2 inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 align-middle text-sm font-extrabold text-navy">
                      <MessageSquare className="size-3.5" aria-hidden />
                      댓글 {post.commentCount}개
                    </span>
                  )}
                </h2>
              </Link>

              {/* 3줄: 작성자(인증딜러 구분) + 날짜 + 조회수 + 큰 추천 버튼 */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                <div
                  className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 text-slate-700 ${
                    isLarge ? "text-base" : "text-sm"
                  }`}
                >
                  <span className="font-bold text-navy">{post.authorNickname}</span>
                  <DealerBadge
                    isVerifiedDealer={post.isVerifiedDealer}
                    companyName={post.companyName}
                  />
                  <span className="text-slate-300">|</span>
                  <span className="tabular-nums">{formatPostDate(post.createdAt)}</span>
                  <span className="text-slate-300">|</span>
                  <span className="tabular-nums font-semibold">
                    조회 {post.viewCount.toLocaleString("ko-KR")}
                  </span>
                </div>

                <OptimisticVoteButton
                  postId={post.id}
                  counts={{
                    upvotes: post.upvotes,
                    downvotes: post.downvotes,
                    netScore: post.netScore,
                    isPopular: post.isPopular,
                  }}
                  myVote={post.myVote}
                  onSettled={handleSettled}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
