"use client";

import { useState, useTransition } from "react";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { submitReport } from "@/app/actions/report";
import { REPORT_DETAIL_MAX, REPORT_REASONS, type ReportReason, type ReportTargetType } from "@/types/report";

type Props = {
  targetType: ReportTargetType;
  targetId: string;
  loggedIn: boolean;
  /** 본인 글이면 버튼을 숨김 */
  isOwn?: boolean;
  className?: string;
};

/** 글·댓글·매물 신고 버튼. 누르면 사유 선택 창이 열리고, 접수만 하고 사실 판단은 하지 않음 */
export function ReportButton({ targetType, targetId, loggedIn, isOwn = false, className }: Props) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | "">("");
  const [detail, setDetail] = useState("");
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  if (isOwn) return null;

  function handleOpen() {
    if (!loggedIn) {
      toast.error("로그인하면 신고할 수 있어요.");
      return;
    }
    setOpen((v) => !v);
  }

  function handleSubmit() {
    if (!reason) {
      toast.error("신고 사유를 골라 주세요.");
      return;
    }
    startTransition(async () => {
      const res = await submitReport(targetType, targetId, reason, detail);
      if (res.ok) {
        toast.success(res.message);
        setDone(true);
        setOpen(false);
      } else {
        toast.error(res.message);
      }
    });
  }

  return (
    <div className={className}>
      <button
        type="button"
        onClick={handleOpen}
        disabled={done}
        aria-expanded={open}
        className="inline-flex min-h-[36px] items-center gap-1 rounded-md px-2 text-sm font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:cursor-default disabled:text-slate-400 disabled:hover:bg-transparent"
      >
        <Flag className="size-4" aria-hidden />
        {done ? "신고 접수됨" : "신고"}
      </button>

      {open && (
        <div className="mt-2 w-full max-w-md space-y-2 rounded-xl border border-slate-300 bg-white p-4 text-sm shadow-sm">
          <p className="font-bold text-navy">신고 사유를 골라 주세요</p>
          <p className="text-slate-600">
            신고는 운영자에게 확인을 요청하는 것이며, 사실 여부를 플랫폼이 확정하지 않습니다.
          </p>
          <fieldset className="space-y-1">
            {REPORT_REASONS.map((r) => (
              <label key={r.value} className="flex min-h-[36px] cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name={`report-reason-${targetType}-${targetId}`}
                  value={r.value}
                  checked={reason === r.value}
                  onChange={() => setReason(r.value)}
                />
                <span>{r.label}</span>
              </label>
            ))}
          </fieldset>
          <textarea
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            maxLength={REPORT_DETAIL_MAX}
            rows={3}
            placeholder="자세한 내용 (선택, 300자 이내)"
            className="w-full rounded-md border border-slate-300 px-3 py-2"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="min-h-[40px] rounded-md border border-slate-300 px-4 font-semibold text-slate-700 hover:bg-slate-50"
            >
              취소
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={pending}
              className="min-h-[40px] rounded-md bg-navy px-4 font-bold text-white disabled:opacity-50"
            >
              {pending ? "접수 중…" : "신고 접수"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
