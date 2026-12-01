import { connection } from "next/server";
import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, Flag } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getAdminAuthStatus } from "@/lib/admin";
import { ReportReviewActions } from "@/components/features/report-review-actions";
import { isReportStatus, reportReasonLabel, type ReportStatus } from "@/types/report";

export const metadata: Metadata = { title: "신고 접수함" };

const STATUS_LABEL: Record<ReportStatus, string> = {
  OPEN: "접수됨",
  REVIEWED: "확인함",
  DISMISSED: "기각",
};

const TARGET_LABEL: Record<string, string> = {
  POST: "게시글",
  COMMENT: "댓글",
  LISTING: "매물",
};

const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

async function ReportList() {
  await connection();
  const { isAdmin } = await getAdminAuthStatus();

  if (!isAdmin) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
        <p className="text-lg font-extrabold text-rose-800">관리자 전용 페이지입니다.</p>
      </div>
    );
  }

  const reports = await prisma.report.findMany({
    orderBy: [{ createdAt: "desc" }],
    take: 200,
    include: { reporter: { select: { nickname: true } } },
  });

  if (reports.length === 0) {
    return (
      <p className="rounded-2xl border border-slate-300 bg-white p-10 text-center text-base text-slate-700">
        접수된 신고가 없습니다.
      </p>
    );
  }

  // 댓글 신고는 글 id가 있어야 링크를 만들 수 있음
  const commentIds = reports.filter((r) => r.targetType === "COMMENT").map((r) => r.targetId);
  const comments = commentIds.length
    ? await prisma.comment.findMany({ where: { id: { in: commentIds } }, select: { id: true, postId: true } })
    : [];
  const commentPost = new Map(comments.map((c) => [c.id, c.postId]));

  function targetHref(type: string, id: string): string | null {
    if (type === "POST") return `/board/${id}`;
    if (type === "LISTING") return `/market/${id}`;
    if (type === "COMMENT") {
      const postId = commentPost.get(id);
      return postId ? `/board/${postId}` : null;
    }
    return null;
  }

  return (
    <ul className="space-y-3">
      {reports.map((r) => {
        const href = targetHref(r.targetType, r.targetId);
        const status: ReportStatus = isReportStatus(r.status) ? r.status : "OPEN";
        return (
          <li key={r.id} className="space-y-3 rounded-2xl border border-slate-300 bg-white p-5">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="rounded-md bg-slate-100 px-2.5 py-1 font-bold text-slate-800">
                {TARGET_LABEL[r.targetType] ?? r.targetType}
              </span>
              <span
                className={`rounded-md px-2.5 py-1 font-extrabold ${
                  status === "OPEN" ? "bg-amber-100 text-amber-900" : "bg-slate-100 text-slate-600"
                }`}
              >
                {STATUS_LABEL[status]}
              </span>
              <span className="tabular-nums text-slate-500">{dateFormat.format(r.createdAt)}</span>
            </div>
            <p className="text-base font-bold text-navy">{reportReasonLabel(r.reason)}</p>
            {r.detail && <p className="whitespace-pre-wrap break-words text-sm text-slate-800">{r.detail}</p>}
            <p className="text-sm text-slate-600">
              신고자: {r.reporter.nickname} ·{" "}
              {href ? (
                <Link href={href} className="font-bold text-blue-700 underline underline-offset-2">
                  대상 보기
                </Link>
              ) : (
                <span>대상이 삭제되었거나 찾을 수 없음</span>
              )}
            </p>
            <ReportReviewActions reportId={r.id} status={status} />
          </li>
        );
      })}
    </ul>
  );
}

export default function AdminReportsPage() {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-5 px-4 py-6">
      <Link
        href="/admin/dealers"
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-base font-bold text-slate-800 hover:bg-slate-50"
      >
        <ArrowLeft className="size-4" aria-hidden />
        딜러 심사함으로
      </Link>

      <section className="rounded-2xl border border-navy/20 bg-navy p-6 text-white">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold">
          <Flag className="size-6" aria-hidden />
          신고 접수함
        </h1>
        <p className="mt-1 text-sm text-slate-200">
          이용자 신고는 확인 요청일 뿐이며, 사실 여부를 플랫폼이 확정하지 않습니다. 이 화면에서는 처리 상태만 표시하고
          글을 삭제하거나 숨기지 않습니다.
        </p>
      </section>

      <Suspense fallback={<p className="py-12 text-center text-base text-slate-600">신고 목록 불러오는 중…</p>}>
        <ReportList />
      </Suspense>
    </main>
  );
}
