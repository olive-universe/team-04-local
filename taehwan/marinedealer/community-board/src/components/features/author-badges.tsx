import { BadgeCheck, ShieldCheck } from "lucide-react";

export type AuthorBadgeInfo = {
  nickname: string;
  isAdmin?: boolean;
  isVerifiedDealer?: boolean;
  companyName?: string | null;
};

export function AuthorBadges({
  author,
  showDealerSpecialty,
}: {
  author: AuthorBadgeInfo;
  showDealerSpecialty?: string | null;
}) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 align-middle">
      <span className="font-bold text-slate-900">{author.nickname}</span>

      {author.isAdmin && (
        <span className="inline-flex items-center gap-0.5 rounded bg-navy px-1.5 py-0.5 text-[11px] font-extrabold text-amber-300">
          <ShieldCheck className="size-3" aria-hidden />
          관리자
        </span>
      )}

      {author.isVerifiedDealer && (
        <span className="inline-flex items-center gap-0.5 rounded bg-amber-100 border border-amber-300 px-1.5 py-0.5 text-[11px] font-extrabold text-navy">
          <BadgeCheck className="size-3 text-amber-600" aria-hidden />
          {author.companyName ? `${author.companyName} · 인증딜러` : "인증딜러"}
        </span>
      )}

      {showDealerSpecialty && author.isVerifiedDealer && (
        <span className="text-xs font-medium text-slate-500">({showDealerSpecialty})</span>
      )}
    </span>
  );
}
