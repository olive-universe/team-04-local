import { BadgeCheck } from "lucide-react";

interface DealerBadgeProps {
  isVerifiedDealer?: boolean;
  companyName?: string | null;
  dealerSpecialty?: string | null;
}

export function DealerBadge({
  isVerifiedDealer,
  companyName,
  dealerSpecialty,
}: DealerBadgeProps) {
  if (!isVerifiedDealer) return null;

  return (
    <span
      title={dealerSpecialty ? `전문 분야: ${dealerSpecialty}` : "인증 마린딜러"}
      className="inline-flex items-center gap-1 rounded-md border border-navy/20 bg-slate-100 px-2 py-0.5 text-xs font-bold text-navy"
    >
      <BadgeCheck className="size-3.5 shrink-0 text-navy" aria-hidden />
      <span>
        {companyName ? `${companyName} · 인증딜러` : "인증딜러"}
        {dealerSpecialty ? ` (${dealerSpecialty})` : ""}
      </span>
    </span>
  );
}
