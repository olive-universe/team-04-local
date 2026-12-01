"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { reviewReport } from "@/app/actions/report";
import type { ReportStatus } from "@/types/report";

export function ReportReviewActions({ reportId, status }: { reportId: string; status: ReportStatus }) {
  const [pending, startTransition] = useTransition();

  function handle(next: ReportStatus) {
    startTransition(async () => {
      const res = await reviewReport(reportId, next);
      if (res.ok) toast.success(res.message);
      else toast.error(res.message);
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      {status !== "REVIEWED" && (
        <button
          type="button"
          disabled={pending}
          onClick={() => handle("REVIEWED")}
          className="min-h-[40px] rounded-lg bg-navy px-4 text-sm font-bold text-white disabled:opacity-50"
        >
          확인함
        </button>
      )}
      {status !== "DISMISSED" && (
        <button
          type="button"
          disabled={pending}
          onClick={() => handle("DISMISSED")}
          className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          기각
        </button>
      )}
      {status !== "OPEN" && (
        <button
          type="button"
          disabled={pending}
          onClick={() => handle("OPEN")}
          className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          다시 열기
        </button>
      )}
    </div>
  );
}
