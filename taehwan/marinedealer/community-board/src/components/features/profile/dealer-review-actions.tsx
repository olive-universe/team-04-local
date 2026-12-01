"use client";

import { useTransition } from "react";
import { BadgeCheck, Ban, XCircle } from "lucide-react";
import { toast } from "sonner";
import { reviewDealerApplication } from "@/app/actions/profile";

type Props = {
  targetUserId: string;
  isVerifiedDealer: boolean;
};

export function DealerReviewActions({ targetUserId, isVerifiedDealer }: Props) {
  const [pending, startTransition] = useTransition();

  function handleDecision(decision: "APPROVED" | "REJECTED" | "REVOKED") {
    startTransition(async () => {
      const res = await reviewDealerApplication(targetUserId, decision);
      if (res.ok) toast.success(res.message);
      else toast.error(res.message);
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      {!isVerifiedDealer ? (
        <>
          <button
            type="button"
            disabled={pending}
            onClick={() => handleDecision("APPROVED")}
            className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl bg-navy px-4 text-sm font-extrabold text-white hover:opacity-95 disabled:opacity-50"
          >
            <BadgeCheck className="size-4 text-amber-300" />
            <span>인증딜러 승인하기</span>
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => handleDecision("REJECTED")}
            className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <XCircle className="size-4" />
            <span>서류 보완 반려</span>
          </button>
        </>
      ) : (
        <button
          type="button"
          disabled={pending}
          onClick={() => handleDecision("REVOKED")}
          className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 text-sm font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
        >
          <Ban className="size-4" />
          <span>인증 해지 (허위·휴업)</span>
        </button>
      )}
    </div>
  );
}
