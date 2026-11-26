"use client";
import { AuthorBadges } from "@/components/features/author-badges";

import { ThumbsUp } from "lucide-react";
import { BEST_COMMENT_LIMIT, BEST_COMMENT_MIN_VOTES, type DetailCommentItem } from "@/types/board";
import { DealerBadge } from "./dealer-badge";
import { useFontScale } from "./font-scale-provider";

export function BestCommentsSection({ comments }: { comments: DetailCommentItem[] }) {
  const { isLarge } = useFontScale();

  const bestComments = comments
    .filter((c) => c.upvotes >= BEST_COMMENT_MIN_VOTES)
    .sort((a, b) => b.upvotes - a.upvotes)
    .slice(0, BEST_COMMENT_LIMIT);

  if (bestComments.length === 0) return null;

  return (
    <section
      aria-label="베스트 답변"
      className="my-6 rounded-xl border-2 border-navy bg-slate-50 p-4 sm:p-5"
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="rounded-md bg-navy px-2.5 py-1 text-sm font-bold text-white">
          베스트 답변
        </span>
        <h2 className={`font-bold text-navy ${isLarge ? "text-xl" : "text-base"}`}>
          회원과 딜러분들이 가장 많이 추천한 핵심 답변입니다
        </h2>
      </div>

      <ul className="space-y-3">
        {bestComments.map((c) => (
          <li key={c.id} className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`font-bold text-navy ${isLarge ? "text-lg" : "text-base"}`}>
                  <AuthorBadges author={c.author} />
                </span>
                <DealerBadge
                  isVerifiedDealer={c.author.isVerifiedDealer}
                  companyName={c.author.companyName}
                  dealerSpecialty={c.author.dealerSpecialty}
                />
              </div>
              <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-sm font-bold text-navy">
                <ThumbsUp className="size-4" aria-hidden />
                도움됨 {c.upvotes}명
              </span>
            </div>
            <p
              className={`whitespace-pre-wrap break-words leading-relaxed text-slate-900 ${
                isLarge ? "text-xl" : "text-base"
              }`}
            >
              {c.content}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
