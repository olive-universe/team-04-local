"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Inbox, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { replyToInquiry } from "@/app/actions/market-manage";
import { inspectAndMaskContact } from "@/lib/contact-guard";

export type SellerInquiryItem = {
  id: string;
  senderName: string;
  senderPhoneMasked: string;
  inquiryType: string;
  message: string;
  createdAtLabel: string;
  reply: string | null;
  repliedAtLabel: string | null;
};

function ReplyForm({ inquiryId }: { inquiryId: string }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [pending, startTransition] = useTransition();
  const blocked = text ? inspectAndMaskContact(text) : null;

  function handleSend() {
    startTransition(async () => {
      const res = await replyToInquiry(inquiryId, text);
      if (res.ok) {
        toast.success(res.message);
        setText("");
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  }

  return (
    <div className="mt-2 space-y-2">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={2}
        maxLength={2000}
        placeholder="플랫폼 안에서 답변을 남겨 주세요 (연락처·외부 링크는 입력할 수 없습니다)"
        className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-900"
      />
      {blocked?.blocked && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
          {blocked.reason}
        </p>
      )}
      <div className="flex justify-end">
        <button
          type="button"
          disabled={pending || text.trim().length < 2 || Boolean(blocked?.blocked)}
          onClick={handleSend}
          className="min-h-[44px] rounded-lg bg-navy px-5 text-sm font-bold text-white disabled:opacity-50"
        >
          {pending ? "보내는 중…" : "답변 보내기"}
        </button>
      </div>
    </div>
  );
}

/** 매물 등록자·관리자에게만 보이는 받은 문의함. 답변은 플랫폼 안에서만 함 */
export function SellerInquiryInbox({ inquiries }: { inquiries: SellerInquiryItem[] }) {
  return (
    <section className="my-8 space-y-3 rounded-2xl border-2 border-navy/30 bg-[#FAF9F6] p-5 sm:p-6">
      <div>
        <span className="inline-flex items-center gap-1 rounded-md bg-navy px-2.5 py-1 text-xs font-extrabold text-amber-300">
          <ShieldCheck className="size-3.5" aria-hidden />
          판매자 · 운영자 전용
        </span>
        <h2 className="mt-1.5 flex items-center gap-2 text-lg font-extrabold text-navy">
          <Inbox className="size-5 text-amber-600" aria-hidden />
          받은 문의 ({inquiries.length}건)
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          직거래 사고를 막기 위해 연락처는 주고받지 않고, 답변은 이 화면에서 남깁니다. 구매자는 매물 화면의 내 문의
          내역에서 답변을 확인합니다.
        </p>
      </div>

      {inquiries.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white px-4 py-6 text-sm text-slate-600">
          아직 받은 문의가 없습니다.
        </p>
      ) : (
        <ul className="space-y-3">
          {inquiries.map((q) => (
            <li key={q.id} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-extrabold text-amber-900">
                    {q.inquiryType}
                  </span>
                  <span className="font-extrabold text-navy">{q.senderName}</span>
                  <span className="text-xs text-slate-500">연락처 {q.senderPhoneMasked}</span>
                </div>
                <span className="text-xs text-slate-500">{q.createdAtLabel}</span>
              </div>
              <p className="mt-2 whitespace-pre-line text-base text-slate-800">{q.message}</p>

              {q.reply ? (
                <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                  <p className="text-xs font-bold text-emerald-800">내 답변 · {q.repliedAtLabel}</p>
                  <p className="mt-1 whitespace-pre-line text-sm text-slate-800">{q.reply}</p>
                </div>
              ) : (
                <ReplyForm inquiryId={q.id} />
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
