"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createColumnHelper,
  createSortedRowModel,
  rowSortingFeature,
  sortFns,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, Flame, MessageSquare } from "lucide-react";
import { subscribeToBoardPosts } from "@/lib/realtime/board-realtime";
import { OptimisticVoteButton } from "@/components/features/board/optimistic-vote-button";
import { categoryLabel, type BoardPostRow, type MyVote, type VoteCounts } from "@/types/board";

// features·helper는 렌더마다 새로 만들지 않게 모듈 밖에 둠 (TanStack Table v9 권장)
const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns,
});
const helper = createColumnHelper<typeof features, BoardPostRow>();

type Tab = "all" | "popular";

const TABS: ReadonlyArray<readonly [Tab, string]> = [
  ["all", "전체글"],
  ["popular", "인기글"],
];

const timeFmt = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const dateFmt = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "2-digit", day: "2-digit" });
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" });

/** 오늘 글은 시:분, 그 전은 월.일 */
function formatPostDate(iso: string) {
  const d = new Date(iso);
  return dayKey.format(d) === dayKey.format(new Date()) ? timeFmt.format(d) : dateFmt.format(d);
}

type Props = { initialPosts: BoardPostRow[] };

export function CoinpanBoardTable({ initialPosts }: Props) {
  const router = useRouter();
  const [posts, setPosts] = useState(initialPosts);
  const [tab, setTab] = useState<Tab>("all");

  // 서버가 새 목록을 주면(router.refresh 등) 그걸로 바꿈 (렌더 중에 비교해서 바꾸는 React 권장 방식)
  const [prevInitial, setPrevInitial] = useState(initialPosts);
  if (prevInitial !== initialPosts) {
    setPrevInitial(initialPosts);
    setPosts(initialPosts);
  }

  const handleSettled = useCallback((postId: string, counts: VoteCounts, myVote: MyVote) => {
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, ...counts, myVote } : p)));
  }, []);

  // 실시간: 다른 사람이 누른 추천·조회수·댓글 수를 바로 반영 (내 투표 표시는 그대로 둠)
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
        // 새 글은 글쓴이 닉네임이 필요해서 서버에서 목록을 다시 받음
        onInsert: () => router.refresh(),
        onDelete: (id) => setPosts((prev) => prev.filter((p) => p.id !== id)),
      }),
    [router],
  );

  const data = useMemo(() => (tab === "popular" ? posts.filter((p) => p.isPopular) : posts), [posts, tab]);

  const columns = useMemo(
    () =>
      helper.columns([
        helper.accessor("title", {
          header: "제목",
          enableSorting: false,
          cell: (info) => {
            const post = info.row.original;
            return (
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="shrink-0 rounded-md border border-slate-200 px-1 text-[11px] text-slate-600">
                  {categoryLabel(post.category)}
                </span>
                {post.isPopular && (
                  <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-slate-100 px-1 text-[11px] font-semibold text-navy">
                    <Flame className="size-3" aria-hidden />
                    인기
                  </span>
                )}
                <Link href={`/board/${post.id}`} className="truncate hover:underline">
                  {post.title}
                </Link>
                {post.commentCount > 0 && (
                  <span className="inline-flex shrink-0 items-center gap-0.5 text-xs tabular-nums text-slate-500">
                    <MessageSquare className="size-3" aria-hidden />
                    {post.commentCount}
                  </span>
                )}
              </span>
            );
          },
        }),
        helper.accessor("authorNickname", {
          header: "글쓴이",
          enableSorting: false,
          cell: (info) => (
            <span className="block truncate">
              <span className="mr-1 text-[11px] text-slate-400">Lv.{info.row.original.authorLevel}</span>
              {info.getValue()}
            </span>
          ),
        }),
        helper.accessor("createdAt", {
          header: "날짜",
          cell: (info) => <span className="tabular-nums text-slate-500">{formatPostDate(info.getValue())}</span>,
        }),
        helper.accessor("viewCount", {
          header: "조회",
          cell: (info) => (
            <span className="tabular-nums text-slate-500">{info.getValue().toLocaleString("ko-KR")}</span>
          ),
        }),
        helper.accessor("netScore", {
          header: "추천",
          cell: (info) => {
            const p = info.row.original;
            return (
              <OptimisticVoteButton
                postId={p.id}
                counts={{ upvotes: p.upvotes, downvotes: p.downvotes, netScore: p.netScore, isPopular: p.isPopular }}
                myVote={p.myVote}
                onSettled={handleSettled}
              />
            );
          },
        }),
      ]),
    [handleSettled],
  );

  const table = useTable({ features, columns, data, getRowId: (row) => row.id });

  return (
    <section className="w-full">
      <div role="tablist" aria-label="게시판 보기" className="mb-2 flex gap-1 text-sm">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            role="tab"
            type="button"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`rounded-md px-3 py-1 ${
              tab === key ? "bg-navy text-white" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto border-y border-slate-300">
        <table className="w-full min-w-[640px] table-fixed text-[13px]">
          <colgroup>
            <col />
            <col className="w-32" />
            <col className="w-16" />
            <col className="w-16" />
            <col className="w-28" />
          </colgroup>
          <thead className="bg-slate-50 text-xs text-slate-600">
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sorted = header.column.getIsSorted();
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined}
                      className="px-2 py-1.5 text-left font-medium last:text-right"
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-0.5 hover:text-navy"
                        >
                          <table.FlexRender header={header} />
                          {sorted === "asc" ? (
                            <ArrowUp className="size-3" aria-hidden />
                          ) : sorted === "desc" ? (
                            <ArrowDown className="size-3" aria-hidden />
                          ) : (
                            <ArrowUpDown className="size-3 opacity-40" aria-hidden />
                          )}
                        </button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className={`border-t border-slate-200 hover:bg-slate-50 ${
                  row.original.isPopular ? "bg-slate-50" : ""
                }`}
              >
                {row.getAllCells().map((cell) => (
                  <td key={cell.id} className="px-2 py-1 align-middle last:text-right">
                    <table.FlexRender cell={cell} />
                  </td>
                ))}
              </tr>
            ))}
            {data.length === 0 && (
              <tr>
                <td colSpan={5} className="px-2 py-10 text-center text-slate-500">
                  {tab === "popular" ? "아직 인기글이 없어요." : "아직 글이 없어요."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
