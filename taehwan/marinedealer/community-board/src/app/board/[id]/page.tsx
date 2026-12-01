import { connection } from "next/server";
import { JapanImportCard } from "@/components/features/board/japan-import-calculator";
import { AuthorBadges } from "@/components/features/author-badges";
import { BoardPhotoGallery } from "@/components/features/board/board-photo-gallery";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Camera, Eye, FileText, MessageSquare } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getAdminAuthStatus } from "@/lib/admin";
import { PostOwnerActions } from "@/components/features/board/post-owner-actions";
import { CommentDeleteButton } from "@/components/features/board/comment-delete-button";
import { CommentForm } from "@/components/features/board/comment-form";
import { ViewTracker } from "@/components/features/board/view-tracker";
import { DealerBadge } from "@/components/features/board/dealer-badge";
import { ReportButton } from "@/components/features/report-button";
import { OptimisticVoteButton } from "@/components/features/board/optimistic-vote-button";
import { BestCommentsSection } from "@/components/features/board/best-comments-section";
import { CommentVoteButton } from "@/components/features/board/comment-vote-button";
import { categoryLabel, type DetailCommentItem, type MyVote } from "@/types/board";

/** 일본 원가 계산 카드는 숨김(2026-11-30 기능 줄이기). true로 바꾸면 다시 보임 */
const SHOW_JAPAN_CARD = false;

const dateFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

async function PostDetail({ params }: { params: PageProps<"/board/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  const { userId, isAdmin } = await getAdminAuthStatus();

  const post = await prisma.boardPost.findUnique({
    where: { id },
    select: {
      id: true,
      authorId: true,
      title: true,
      content: true,
      category: true,
      hasImage: true,
      hasSpecSheet: true,
      japanSourceUrl: true,
      japanPriceManYen: true,
      vesselLengthFt: true,
      viewCount: true,
      commentCount: true,
      upvotes: true,
      downvotes: true,
      netScore: true,
      isPopular: true,
      createdAt: true,
      votes: { where: { userId: userId ?? "" }, select: { value: true }, take: 1 },
      author: {
        select: {
          nickname: true,
            isAdmin: true,
          level: true,
          isVerifiedDealer: true,
          companyName: true,
          dealerSpecialty: true,
        },
      },
      comments: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          authorId: true,
          content: true,
          upvotes: true,
          createdAt: true,
          votes: { where: { userId: userId ?? "" }, select: { id: true }, take: 1 },
          author: {
            select: {
              nickname: true,
            isAdmin: true,
              level: true,
              isVerifiedDealer: true,
              companyName: true,
              dealerSpecialty: true,
            },
          },
        },
      },
    },
  });
  if (!post) notFound();

  const myVote = (userId ? (post.votes[0]?.value ?? 0) : 0) as MyVote;

  const commentAuthorIds = new Map(post.comments.map((c) => [c.id, c.authorId]));

  const formattedComments: DetailCommentItem[] = post.comments.map((c) => ({
    id: c.id,
    content: c.content,
    upvotes: c.upvotes,
    createdAt: dateFormat.format(c.createdAt),
    votedByMe: Boolean(userId && c.votes.length > 0),
    author: {
      nickname: c.author.nickname,
      level: c.author.level,
      isVerifiedDealer: c.author.isVerifiedDealer,
      companyName: c.author.companyName,
      dealerSpecialty: c.author.dealerSpecialty,
    },
  }));

  return (
    <>
      <ViewTracker postId={post.id} />
      <article className="rounded-xl border border-slate-200 bg-white">
        <header className="border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Link
              href={`/board?c=${post.category}`}
              className="rounded-md border border-slate-300 bg-slate-100 px-2.5 py-1 text-sm font-bold text-slate-800 hover:border-slate-500"
            >
              {categoryLabel(post.category)}
            </Link>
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

          <h1 className="text-xl font-bold leading-snug text-navy sm:text-2xl">{post.title}</h1>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-slate-700">
            <span className="font-bold text-navy"><AuthorBadges author={post.author} /></span>
            <DealerBadge
              isVerifiedDealer={post.author.isVerifiedDealer}
              companyName={post.author.companyName}
              dealerSpecialty={post.author.dealerSpecialty}
            />
            <span className="tabular-nums">{dateFormat.format(post.createdAt)}</span>
            <span className="inline-flex items-center gap-1 tabular-nums font-semibold">
              <Eye className="size-4" aria-hidden />
              조회 {post.viewCount.toLocaleString("ko-KR")}
            </span>
          </div>
        </header>

        <div className="whitespace-pre-wrap break-words px-5 py-6 text-base leading-relaxed text-slate-900 sm:px-6 sm:text-lg">
          <BoardPhotoGallery title={post.title} imageUrls={Array.isArray((post as { imageUrls?: string[] }).imageUrls) ? (post as { imageUrls?: string[] }).imageUrls! : []} />
        {SHOW_JAPAN_CARD && (
          <JapanImportCard
            sourceUrl={post.japanSourceUrl}
            priceManYen={post.japanPriceManYen}
            lengthFt={post.vesselLengthFt}
          />
        )}
        {renderTextWithLinks(post.content)}
        </div>

        {userId && (userId === post.authorId || isAdmin) && (
          <div className="border-t border-slate-100 px-5 py-3 sm:px-6">
            <PostOwnerActions
              postId={post.id}
              initialTitle={post.title}
              initialContent={post.content}
              isOwner={userId === post.authorId}
              isAdmin={isAdmin}
            />
          </div>
        )}

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-4 sm:px-6">
          <span className="text-sm font-semibold text-slate-700">
            이 글이 거래나 정비에 도움이 되셨나요?
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <ReportButton
              targetType="POST"
              targetId={post.id}
              loggedIn={Boolean(userId)}
              isOwn={userId === post.authorId}
            />
            <OptimisticVoteButton
              postId={post.id}
              counts={{
                upvotes: post.upvotes,
                downvotes: post.downvotes,
                netScore: post.netScore,
                isPopular: post.isPopular,
              }}
              myVote={myVote}
            />
          </div>
        </footer>
      </article>

      <BestCommentsSection comments={formattedComments} />

      <section className="mt-8" aria-labelledby="comments-title">
        <h2 id="comments-title" className="mb-3 flex items-center gap-1.5 text-lg font-bold text-navy">
          <MessageSquare className="size-5" aria-hidden />
          전체 답변 · 댓글 <span className="tabular-nums">{formattedComments.length}개</span>
        </h2>

        {formattedComments.length > 0 ? (
          <ul className="mb-4 space-y-3">
            {formattedComments.map((c) => (
              <li key={c.id} className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-sm text-slate-700">
                    <span className="font-bold text-navy"><AuthorBadges author={c.author} /></span>
                    <DealerBadge
                      isVerifiedDealer={c.author.isVerifiedDealer}
                      companyName={c.author.companyName}
                      dealerSpecialty={c.author.dealerSpecialty}
                    />
                    <span className="tabular-nums text-slate-500">{c.createdAt}</span>
                  </div>

                  <CommentVoteButton
                    commentId={c.id}
                    postId={post.id}
                    initialUpvotes={c.upvotes}
                    initialVoted={c.votedByMe}
                  />
                </div>
                <p className="whitespace-pre-wrap break-words text-base leading-relaxed text-slate-900">
                  {c.content}
                </p>
                <div className="mt-1 flex flex-wrap items-start gap-1">
                  <ReportButton
                    targetType="COMMENT"
                    targetId={c.id}
                    loggedIn={Boolean(userId)}
                    isOwn={userId === commentAuthorIds.get(c.id)}
                  />
                  {userId && (userId === commentAuthorIds.get(c.id) || isAdmin) && (
                    <CommentDeleteButton commentId={c.id} isOwner={userId === commentAuthorIds.get(c.id)} />
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mb-4 rounded-xl border border-slate-200 bg-white px-4 py-8 text-center text-base text-slate-600">
            아직 등록된 답변이나 댓글이 없어요. 첫 번째 의견을 남겨 주세요.
          </p>
        )}

        <CommentForm postId={post.id} loggedIn={Boolean(userId)} />
      </section>
    </>
  );
}

function renderTextWithLinks(text: string) {
  const parts = text.split(/(https?:\/\/[^\s<>"']+)/g);
  return parts.map((part, idx) =>
    /^https?:\/\//i.test(part) ? (
      <a
        key={idx}
        href={part}
        target="_blank"
        rel="noopener noreferrer"
        className="font-bold text-blue-700 underline underline-offset-4 hover:text-blue-900 break-all"
      >
        {part} ↗
      </a>
    ) : (
      part
    )
  );
}

export default function PostPage(props: PageProps<"/board/[id]">) {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-6">
      <Link
        href="/board"
        className="mb-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-base font-bold text-slate-800 hover:bg-slate-100"
      >
        <ArrowLeft className="size-4" aria-hidden />
        목록으로 돌아가기
      </Link>
      <Suspense fallback={<p className="py-12 text-center text-base text-slate-600">글을 불러오는 중…</p>}>
        <PostDetail params={props.params} />
      </Suspense>
    </main>
  );
}
